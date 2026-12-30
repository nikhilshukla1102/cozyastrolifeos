// Supabase Edge Function. Verifies access tokens against this project's Auth
// server, including when gateway JWT verification does not support new keys.
declare const Deno: {
  env: { get(name:string): string | undefined };
  serve(handler:(request:Request)=>Promise<Response>): void;
};
const url = Deno.env.get('SUPABASE_URL')!;
const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const worker = 'https://astrolife-ai.cozyastrolifeos.workers.dev/answer';
const model = '@cf/google/gemma-4-26b-a4b-it';
const cors = {
  'access-control-allow-origin':'*',
  'access-control-allow-headers':'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods':'POST, OPTIONS',
  'cache-control':'private, no-store',
};
const respond = (body:unknown,status=200)=>Response.json(body,{status,headers:cors});
const busy = ()=>respond({error:'busy'},503);
const uuid = (value:unknown)=>typeof value==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value);
const length = (value:unknown)=>new TextEncoder().encode(JSON.stringify(value)).length;

async function dispatch(actor:string,op:string,payload:object) {
  const r = await fetch(url+'/rest/v1/rpc/astrolife_dispatch',{
    method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'content-type':'application/json'},
    body:JSON.stringify({actor,op,payload}),signal:AbortSignal.timeout(8000),
  });
  if(!r.ok) throw Error('database');
  return r.json();
}

Deno.serve(async request=>{
  if(request.method==='OPTIONS') return new Response(null,{headers:cors});
  const auth = request.headers.get('authorization');
  if(request.method!=='POST' || !auth?.startsWith('Bearer ')) return busy();
  try {
    const check=await fetch(url+'/auth/v1/user',{
      headers:{authorization:auth,apikey:service},signal:AbortSignal.timeout(6000),
    });
    if(!check.ok) return busy();
    const user=await check.json();
    if(!uuid(user.id)||user.is_anonymous||!user.email_confirmed_at) return busy();
    const actor=user.id;
    const size=Number(request.headers.get('content-length'));
    if(!size || size>15000) return respond({error:'size'},413);
    const data=await request.json();
    const {op,profile,thread,id,feedback}=data;
    if(!uuid(profile)) return busy();
    // Explicit operation allow-list. Never forward arbitrary client RPC arguments.
    if(op==='load') return respond(await dispatch(actor,'load',{profile}));
    if(op==='rate' && uuid(id) && [-1,0,1].includes(feedback))
      return respond(await dispatch(actor,'rate',{profile,id,feedback}));
    if(!uuid(thread)) return busy();
    if(op==='forget') return respond(await dispatch(actor,'forget',{profile,thread}));
    if(op!=='ask') return busy();

    const {chart,language}=data;
    const question=typeof data.question==='string'?data.question.trim():'';
    if(!question||question.length>600||!['en','hi','gu'].includes(language)
       || chart?.version!==1 || !Array.isArray(chart.natal) || !Array.isArray(chart.snapshots)
       || !/^\d{4}-\d{2}-\d{2}$/.test(chart.date) || !Number.isFinite(Date.parse(chart.date))
       || typeof chart.topic!=='string' || chart.topic.length>48) return respond({error:'invalid'},400);
    const prompt={chart,language,question};
    if(length(prompt)>9750) return respond({error:'size'},413);
    const ticket=await dispatch(actor,'reserve',{profile,thread,model});
    if(ticket.error) return respond({error:ticket.error},429);
    const style=['concise','detailed'].includes(data.style)?data.style:ticket.style;
    let result:{answer?:string;input?:number;output?:number}={};
    try {
      const lastTurn=length(ticket.recent)<950?ticket.recent:null;
      const r=await fetch(worker,{
        method:'POST',redirect:'error',headers:{authorization:'Bearer '+ticket.secret,'content-type':'application/json'},
        body:JSON.stringify({...prompt,style,lastTurn}),signal:AbortSignal.timeout(47000),
      });
      if(r.ok) result=await r.json();
      else console.warn('Worker status',r.status);
    } catch { console.warn('Model unavailable'); }
    await dispatch(actor,'finish',{profile,thread,id:ticket.id,question,style,
      topic:chart.topic,date:chart.date,answer:result.answer||null,input:result.input,output:result.output});
    if(!result.answer) return busy();
    return respond(await dispatch(actor,'load',{profile}));
  } catch {
    console.warn('Chat operation unavailable');
    return busy();
  }
});
