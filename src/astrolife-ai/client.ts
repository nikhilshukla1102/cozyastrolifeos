import {createClient} from '@supabase/supabase-js';

// Public browser credentials only. All ledger writes go through the function.
const url = 'https://luylwgsxbuwnxophsiwm.supabase.co';
const key = 'sb_publishable__4iuMWZTySIi2zRme7OhDA_ZMOPQRSH';
export const supabase = createClient(url,key,{auth:{detectSessionInUrl:false}});
export const BUSY='AstroLife AI is busy. Please try again later.';
export interface Turn {
  id:string; thread:string; created_at:string; question:string; answer:string;
  reading_date:string; topic:string; style:string; feedback:number;
  prompt_tokens:number|null; completion_tokens:number|null; neurons:number;
}
interface UsageDay {
  day:string; model:string; attempts:number; answers:number; people:number; input:number;
  output:number; failures:number; neurons:number; unmetered:number;
}
export interface Snapshot {
  turns:Turn[]; day:string; used:number; remaining:number; limit:number;
  todayTokens:number; report:UsageDay[]|null; budget:number|null; reserved:number|null;
}

export async function chat(user:string,profile:string,op:string,values:object={}):Promise<Snapshot>{
  const {data:{session}}=await supabase.auth.getSession();
  if(!session||session.user.id!==user) throw Error(BUSY);
  const r=await fetch(url+'/functions/v1/astrolife-chat',{
    method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},
    body:JSON.stringify({...values,profile,op}),signal:AbortSignal.timeout(65000),
  });
  const result=await r.json();
  if(!r.ok){
    const errors:Record<string,string>={
      daily:'Your daily questions are used. They reset at midnight UTC.',
      cooldown:'Please wait 15 seconds between questions and let the current reply finish.',
      size:'Please shorten your question or ask about a single period.',
      invalid:'Please check the question and reading date.',
    };
    throw Error(errors[result.error]||BUSY);
  }
  return result;
}

// Profile IDs may contain timestamps. Keep the mapping on the device.
export function profileKey(id:string) {
  const key='astro-ai-scope-'+id;
  const value=localStorage.getItem(key) || crypto.randomUUID();
  localStorage.setItem(key,value);
  return value;
}
