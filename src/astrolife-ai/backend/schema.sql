-- One-time setup for the AstroLife Supabase project. Only the Edge Function
-- service role can use this RPC. Never grant the browser access to the ledger.
create schema astro_ai;
revoke all on schema astro_ai from public, anon, authenticated;
grant usage on schema astro_ai to service_role;

create table astro_ai.settings (
  singleton boolean primary key default true check (singleton),
  worker_key text not null default encode(extensions.gen_random_bytes(32),'hex'),
  daily_limit int not null default 5 check (daily_limit between 0 and 20),
  budget int not null default 8000 check (budget between 0 and 8000),
  owner_id uuid references auth.users on delete set null
);
insert into astro_ai.settings default values;
create table astro_ai.usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  created_at timestamptz not null default now(),
  day date not null default (now() at time zone 'utc')::date,
  status text not null default 'pending' check (status in ('pending','ok','failed')),
  model text not null,
  prompt_tokens integer check(prompt_tokens >= 0),
  completion_tokens integer check(completion_tokens >= 0),
  -- Failed and unmetered requests keep their full reservation.
  neurons int not null check (neurons > 0)
);
create index usage_by_day on astro_ai.usage(day,user_id);
create index usage_by_account on astro_ai.usage(user_id,created_at desc);
create table astro_ai.turns (
  id uuid primary key references astro_ai.usage on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  profile uuid not null,
  thread uuid not null,
  created_at timestamptz not null default now(),
  question text not null check (length(question) between 1 and 600),
  answer text not null check (length(answer) between 1 and 5000),
  reading_date date not null,
  feedback smallint not null default 0 check (feedback between -1 and 1),
  style text not null check(style in ('concise','detailed')),
  topic text not null check(length(topic)<=48)
);
create index turns_by_profile on astro_ai.turns(user_id,profile,created_at desc);
alter table astro_ai.settings enable row level security;
alter table astro_ai.usage enable row level security;
alter table astro_ai.turns enable row level security;
revoke all on all tables in schema astro_ai from public, anon, authenticated;
grant select on astro_ai.settings to service_role;
grant select,insert,update,delete on astro_ai.usage,astro_ai.turns to service_role;

create function public.astrolife_dispatch(actor uuid, op text, payload jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  cfg astro_ai.settings;
  today date := (now() at time zone 'utc')::date;
  profile_id uuid := (payload->>'profile')::uuid;
  thread_id uuid := (payload->>'thread')::uuid;
  request_id uuid := (payload->>'id')::uuid;
  used int;
  total int;
  recent jsonb;
  report jsonb;
  preference text;
  is_owner boolean;
  input_count int;
  output_count int;
  reserve constant int := 145;
begin
  if actor is null then raise exception 'missing account'; end if;
  if op='reserve' then
    -- Serialize the check AND insertion across all sessions and all profiles.
    perform pg_advisory_xact_lock(133732061);
    delete from astro_ai.turns where created_at < now()-interval '30 days';
    delete from astro_ai.usage where day < today-90;
  end if;
  select * into strict cfg from astro_ai.settings;
  is_owner := coalesce(actor=cfg.owner_id,false);
  select count(*) filter(where user_id=actor),coalesce(sum(neurons),0)
    into used,total from astro_ai.usage where day=today;

  if op='reserve' then
    if used>=cfg.daily_limit then return '{"error":"daily"}'; end if;
    if total+reserve>cfg.budget then return '{"error":"budget"}'; end if;
    if exists(select 1 from astro_ai.usage where user_id=actor and
        (created_at>now()-interval '15 seconds' or
         (status='pending' and created_at>now()-interval '90 seconds'))) then
      return '{"error":"cooldown"}';
    end if;
    if profile_id is null or thread_id is null then raise exception 'missing scope'; end if;
    insert into astro_ai.usage(user_id,model,neurons)
      values(actor,payload->>'model',reserve) returning id into request_id;
    -- One follow-up only. A downvoted answer is excluded from context.
    select jsonb_build_object('question',left(question,180),'answer',left(answer,300),'date',reading_date)
      into recent from astro_ai.turns where user_id=actor and profile=profile_id
      and thread=thread_id and feedback>=0 order by created_at desc limit 1;
    -- Use only this account's feedback on this profile to learn response length.
    select case when sum(feedback * case when style='detailed' then 1 else -1 end)>0
                then 'detailed' else 'concise' end into preference
      from astro_ai.turns where user_id=actor and profile=profile_id;
    return jsonb_build_object('id',request_id,'secret',cfg.worker_key,'recent',recent,'style',preference);

  elsif op='finish' then
    input_count := (payload->>'input')::int;
    output_count := (payload->>'output')::int;
    update astro_ai.usage set
      status=case when payload->>'answer' is null then 'failed' else 'ok' end,
      prompt_tokens=input_count,completion_tokens=output_count,
      neurons=case when input_count>0 and output_count>0 then
        ceil((input_count::numeric*9091+output_count::numeric*27273)/1000000)
        else neurons end
      where id=request_id and user_id=actor and status='pending';
    if not found then raise exception 'reservation not found'; end if;
    if payload->>'answer' is not null then
      insert into astro_ai.turns(id,user_id,profile,thread,question,answer,reading_date,style,topic)
        values(request_id,actor,profile_id,thread_id,payload->>'question',payload->>'answer',
               (payload->>'date')::date,payload->>'style',payload->>'topic');
    end if;
    return '{"ok":true}';
  elsif op='rate' then
    update astro_ai.turns set feedback=(payload->>'feedback')::smallint
      where id=request_id and user_id=actor and profile=profile_id;
    if not found then raise exception 'no such turn'; end if;
  elsif op='forget' then
    delete from astro_ai.turns where user_id=actor and profile=profile_id and thread=thread_id;
  elsif op<>'load' then raise exception 'unknown operation';
  end if;

  if is_owner then
    select coalesce(jsonb_agg(d order by d.day desc),'[]') into report from (
      select day,model,count(*) attempts,count(distinct user_id) people,
        count(*) filter(where status='ok') answers,
        count(*) filter(where status='failed') failures,
        count(*) filter(where prompt_tokens is null) unmetered,
        coalesce(sum(prompt_tokens),0) as input,coalesce(sum(completion_tokens),0) as output,
        sum(neurons) as neurons
      from astro_ai.usage where day>=today-29 group by day,model
    ) d;
  end if;
  select coalesce(jsonb_agg(t order by t.created_at),'[]') into recent from (
    select t.id,t.thread,t.question,t.answer,t.feedback,t.created_at,t.reading_date,t.style,t.topic,
      u.prompt_tokens,u.completion_tokens,u.neurons
    from astro_ai.turns t join astro_ai.usage u on t.id=u.id
    where t.user_id=actor and t.profile=profile_id and t.created_at>=now()-interval '30 days'
    order by t.created_at desc limit 150
  ) t;
  return jsonb_build_object('turns',recent,'day',today,'used',used,'limit',cfg.daily_limit,
    'remaining',greatest(0,cfg.daily_limit-used),'report',report,
    'budget',case when is_owner then cfg.budget end,'reserved',case when is_owner then total end,
    'todayTokens',(select coalesce(sum(prompt_tokens+completion_tokens),0)
                   from astro_ai.usage where day=today and user_id=actor));
end $$;
revoke all on function public.astrolife_dispatch(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.astrolife_dispatch(uuid,text,jsonb) to service_role;
