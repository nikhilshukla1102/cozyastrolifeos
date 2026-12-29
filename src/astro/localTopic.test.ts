import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classifyQuestion,installedModel} from './localTopic';
import {requestFor,span} from './readingRequest';

test('optional topic matcher rejects generated content, uses no downloads and preserves user dates',async()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'LanguageModel');
  let status='downloadable',answer='career',opened=0,closed=0;
  const model={
    availability:async()=>status,
    create:async()=>{opened++;return {prompt:async()=>answer,destroy(){closed++}}}
  };
  Object.defineProperty(globalThis,'LanguageModel',{value:model,configurable:true});
  try{
    const signal=new AbortController().signal;
    assert.equal(await installedModel(),false);
    assert.equal(await classifyQuestion('my next assignment?',[],signal),undefined);
    assert.equal(opened,0);
    status='available';
    const q='Better prospects in 2041?';
    const id=await classifyQuestion(q,[],signal);
    const req=requestFor(q,span('2026-03-04'),'2026-03-04',undefined,id);
    assert.deepEqual(req.topics,['career']);
    assert.equal(req.windows[0].start,'2041-01-01');
    answer='career · Mars enters H4 on 27 May';
    assert.equal(await classifyQuestion(q,[],signal),undefined);
    assert.equal(opened,closed);
  } finally {
    if(original)Object.defineProperty(globalThis,'LanguageModel',original);
    else Reflect.deleteProperty(globalThis,'LanguageModel');
  }
});
