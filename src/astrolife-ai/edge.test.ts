import test from 'node:test';
import assert from 'node:assert/strict';

test('Edge Function checks identity before reserving and only accepts server-side model usage',async t=>{
  const actor=crypto.randomUUID();
  const profile=crypto.randomUUID();
  const thread=crypto.randomUUID();
  let handle!:(req:Request)=>Promise<Response>;
  const deno={
    env:{get:(key:string)=>key==='SUPABASE_URL'?'https://db.invalid':'test-service-key'},
    serve:(fn:typeof handle)=>{handle=fn},
  };
  Object.assign(globalThis,{Deno:deno});
  t.after(()=>{Reflect.deleteProperty(globalThis,'Deno')});
  await import('./backend/index');
  const calls:string[]=[];
  let verified=false,anonymous=false,blocked=false,offline=false;
  t.mock.method(globalThis,'fetch',async (url:string,opts:RequestInit)=>{
    if(url.endsWith('/auth/v1/user')){
      calls.push('auth');
      return Response.json({id:actor,is_anonymous:anonymous,email_confirmed_at:verified?'2026-12-30':null});
    }
    const body=JSON.parse(String(opts.body));
    if(url.endsWith('/answer')){
      calls.push('model');
      assert.equal(new Headers(opts.headers).get('authorization'),'Bearer mock-key');
      assert.equal(body.style,'detailed');
      assert.equal(body.lastTurn.answer,'prior');
      assert.ok(!JSON.stringify(body).includes(actor));
      assert.ok(!JSON.stringify(body).includes('test-service-key'));
      if(offline)return new Response(null,{status:503});
      return Response.json({answer:'Reading',input:1888,output:128});
    }
    assert.equal(body.actor,actor);
    assert.equal(body.payload.profile,profile);
    calls.push(body.op);
    if(body.op==='reserve'){
      assert.equal(body.payload.model,'@cf/google/gemma-4-26b-a4b-it');
      return Response.json(blocked?{error:'budget'}:{
        secret:'mock-key',id:'ticket',style:'detailed',recent:{answer:'prior'},
      });
    }
    if(body.op==='finish'){
      assert.equal(body.payload.id,'ticket');
      assert.equal(body.payload.input,offline?undefined:1888);
      assert.equal(body.payload.answer,offline?null:'Reading');
    }
    return Response.json({turns:[]});
  });
  const send=(op='ask',auth=true)=>{
    calls.length=0;
    const body=JSON.stringify({op,profile,thread,language:'en',question:'How about career?',
      chart:{version:1,date:'2026-12-30',topic:'career',natal:[],snapshots:[]},
      model:'other',actor:'not-me',input:1,answer:'made up'});
    return handle(new Request('https://test.invalid',{method:'POST',body,
      headers:{'content-length':String(Buffer.byteLength(body)),...(auth?{authorization:'Bearer test'}:{})}}));
  };
  assert.equal((await send('ask',false)).status,503);
  assert.deepEqual(calls,[]);
  assert.equal((await send()).status,503);
  assert.deepEqual(calls,['auth']);
  verified=true;anonymous=true;
  assert.equal((await send()).status,503);
  assert.deepEqual(calls,['auth']);
  anonymous=false;
  assert.equal((await send('finish')).status,503);
  assert.deepEqual(calls,['auth']);
  blocked=true;
  assert.equal((await send()).status,429);
  assert.deepEqual(calls,['auth','reserve']);
  blocked=false;
  assert.deepEqual(await (await send()).json(),{turns:[]});
  assert.deepEqual(calls,['auth','reserve','model','finish','load']);
  offline=true;
  assert.equal((await send()).status,503);
  assert.deepEqual(calls,['auth','reserve','model','finish']);
});
