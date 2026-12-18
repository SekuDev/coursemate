-- CourseMate Nursing. Run once on an empty, dedicated Supabase project.
-- The browser has no direct access to any of the tables below.
begin;
create schema cm_private;
revoke all on schema cm_private from public, anon, authenticated;
grant usage on schema cm_private to authenticated;
create table cm_private.owners (
 user_id uuid primary key references auth.users(id) on delete cascade, added_at timestamptz not null default now()
);
-- A database administrator can reserve one owner address as a digest.
-- The reservation is consumed once and permanently bound to the confirmed UUID.
create table cm_private.owner_invite (
 singleton boolean primary key default true check(singleton), email_digest bytea not null check(length(email_digest)=32)
);
alter table cm_private.owner_invite enable row level security;
create table cm_private.settings (
 singleton boolean primary key default true check(singleton), enabled boolean not null default false,
 method text not null default '', instructions text not null default '', revision integer not null default 1,
 check (char_length(method)<=60 and char_length(instructions)<=600),
 check (not enabled or (length(btrim(method))>0 and length(btrim(instructions))>0))
);
insert into cm_private.settings default values;
create table cm_private.members (
 user_id uuid primary key references auth.users(id) on delete cascade,
 paid_until timestamptz, gift_until timestamptz
);
create table cm_private.payments (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 reference text not null unique check(reference ~ '^[A-Z0-9]{6,64}$'),
 method text not null, revision integer not null, pesos integer not null default 100 check(pesos=100),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), reviewed_at timestamptz, paid_until timestamptz, message text check(length(message)<=160)
);
create unique index cm_one_pending on cm_private.payments(user_id) where status='pending';
create index cm_inbox on cm_private.payments(status,created_at desc);
create index cm_history on cm_private.payments(user_id,created_at desc);
create table cm_private.audit (
 id bigint generated always as identity primary key, actor uuid not null, subject_id uuid,
 event text not null, tx uuid, occurred_at timestamptz not null default now(), days integer
);
create index cm_history_time on cm_private.audit(occurred_at desc,id desc);
create table cm_private.snapshots (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(), envelope jsonb not null check(pg_column_size(envelope)<=2000000)
);
create index cm_user_backups on cm_private.snapshots(user_id,created_at desc);
alter table cm_private.owners enable row level security;
alter table cm_private.members enable row level security;
alter table cm_private.settings enable row level security;
alter table cm_private.payments enable row level security;
alter table cm_private.audit enable row level security;
alter table cm_private.snapshots enable row level security;
revoke all on all tables in schema cm_private from public,anon,authenticated;
revoke all on all sequences in schema cm_private from public,anon,authenticated;

-- The private definer is the only path to the membership ledger. The invoker
-- wrapper below exposes only an authenticated RPC, never the tables or roles.
create or replace function cm_private.request(p_action text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $cm$
declare
 uid uuid:=auth.uid(); is_owner boolean; is_plus boolean; cap int;
 m cm_private.members%rowtype; cfg cm_private.settings%rowtype; r cm_private.payments%rowtype;
 ref text; target uuid; expires timestamptz; n integer; answer jsonb; state text;
 page_start integer; term text;
begin
 if uid is null or not exists(
  select 1 from auth.users u join auth.sessions s on s.user_id=u.id
  where u.id=uid and u.email_confirmed_at is not null and u.deleted_at is null and coalesce(u.banned_until,'-infinity')<=now()
   and s.id=(auth.jwt()->>'session_id')::uuid and (s.not_after is null or s.not_after>now())
 ) then raise exception using errcode='42501',message='Sign in with a confirmed email.';end if;
 if p_action is null or jsonb_typeof(p_input) is distinct from 'object' or octet_length(p_input::text)>2000000
 then raise exception using errcode='22023',message='Invalid request.'; end if;
 if p_action='status' and not exists(select 1 from cm_private.owners) then
   with claimed as (
     delete from cm_private.owner_invite o using auth.users u
     where u.id=uid and u.email_confirmed_at is not null and u.confirmation_sent_at is not null
       and u.email_confirmed_at>=u.confirmation_sent_at and u.is_anonymous is not true
       and o.email_digest=sha256(convert_to(lower(btrim(u.email)),'UTF8'))
     returning u.id
   )
   insert into cm_private.owners(user_id) select id from claimed on conflict do nothing;
 end if;
 select exists(select 1 from cm_private.owners where user_id=uid) into is_owner;
 select * into m from cm_private.members where user_id=uid;
 is_plus:=is_owner or coalesce(m.paid_until>now(),false) or coalesce(m.gift_until>now(),false);
 cap:=case when is_plus then 30 else 3 end;
 if p_action='status' then
  select * into cfg from cm_private.settings;
  return jsonb_build_object('admin',is_owner,'plus',is_plus,'paid_until',m.paid_until,'gift_until',m.gift_until,
   'limit',cap,'count',(select count(*) from cm_private.snapshots where user_id=uid),
   'options',case when cfg.enabled or is_owner then to_jsonb(cfg) else '{"enabled":false}'::jsonb end,
   'history',coalesce((select jsonb_agg(t order by t.created_at desc) from (select id,reference,method,pesos,status,created_at,reviewed_at,paid_until,message from cm_private.payments where user_id=uid order by created_at desc limit 30)t),'[]'::jsonb));
 elsif p_action='submit' then
  perform pg_advisory_xact_lock(hashtextextended(uid::text,92));
  select * into cfg from cm_private.settings for share;
  if not cfg.enabled or cfg.revision is distinct from (p_input->>'revision')::integer then
    raise exception using errcode='22023',message='Payments are paused or instructions changed. Refresh first.';end if;
  ref:=upper(regexp_replace(btrim(coalesce(p_input->>'reference','')),'[[:space:]-]','','g'));
  if ref !~ '^[A-Z0-9]{6,64}$' then raise exception using errcode='22023',message='Check the reference number.';end if;
  if (select count(*) from cm_private.payments where user_id=uid and created_at>now()-interval '24 hours')>=4 then
    raise exception using errcode='22023',message='Daily submission limit reached.'; end if;
  begin
    insert into cm_private.payments(user_id,reference,method,revision) values(uid,ref,cfg.method,cfg.revision);
  exception when unique_violation then raise exception using errcode='22023',message='Reference already used or a request is still pending.'; end;
  return '{"ok":true}'::jsonb;
 elsif p_action='snapshots' then
  return coalesce((select jsonb_agg(jsonb_build_object('id',id,'created_at',created_at) order by created_at desc) from cm_private.snapshots where user_id=uid),'[]'::jsonb);
 elsif p_action='backup' then
  perform pg_advisory_xact_lock(hashtextextended(uid::text,93));
  if (select count(*) from cm_private.snapshots where user_id=uid)>=cap then
    raise exception using errcode='22023',message='Backup limit reached. Remove an older backup first.';end if;
  if jsonb_typeof(p_input->'box') is distinct from 'object' or coalesce(p_input->'box'->>'v','')<>'1'
    or length(coalesce(p_input->'box'->>'data',''))<20 then raise exception using errcode='22023',message='Invalid backup.';end if;
  insert into cm_private.snapshots(user_id,envelope) values(uid,p_input->'box');
  return '{"ok":true}'::jsonb;
 elsif p_action='restore' then
  select envelope into answer from cm_private.snapshots where user_id=uid and id=(p_input->>'id')::uuid;
  if answer is null then raise exception using errcode='22023',message='Backup not found.';end if;
  return answer;
 elsif p_action='delete_backup' then
  delete from cm_private.snapshots where user_id=uid and id=(p_input->>'id')::uuid;
  if not found then raise exception using errcode='22023',message='Backup not found.';end if;
  return '{"ok":true}'::jsonb;
 end if;
 if not is_owner then raise exception using errcode='42501',message='Owner access required.';end if;
 page_start:=least(1000000,greatest(0,coalesce((p_input->>'offset')::integer,0)));
 state:=coalesce(p_input->>'filter','all');
 term:=left(lower(btrim(coalesce(p_input->>'term',''))),254);
 case p_action
 when 'overview' then
  select * into cfg from cm_private.settings;
  return jsonb_build_object('settings',to_jsonb(cfg),'accounts',(select count(*) from auth.users where deleted_at is null),
   'active',(select count(*) from auth.users where last_sign_in_at>now()-interval '7 days' and deleted_at is null),
   'paid',(select count(*) from cm_private.members where paid_until>now()),
   'gifts',(select count(*) from cm_private.members where gift_until>now()),
   'pending',(select count(*) from cm_private.payments where status='pending'),
   'old',(select count(*) from cm_private.payments where status='pending' and created_at<now()-interval '24 hours'),
   'total',(select coalesce(sum(pesos),0) from cm_private.payments where status='approved'),
   'month',(select coalesce(sum(pesos),0) from cm_private.payments where status='approved' and reviewed_at>now()-interval '30 days'));
 when 'configure' then
  update cm_private.settings set method=btrim(coalesce(p_input->>'method','')),instructions=btrim(coalesce(p_input->>'instructions','')),
    enabled=coalesce((p_input->>'enabled')::boolean,false),revision=revision+1 where revision=(p_input->>'revision')::integer;
  if not found then raise exception using errcode='22023',message='Settings changed. Refresh first.';end if;
  insert into cm_private.audit(actor,event) values(uid,'Payment settings changed');
 when 'inbox' then
  if state not in ('pending','approved','rejected') then raise exception using errcode='22023',message='Invalid filter.';end if;
  return coalesce((select jsonb_agg(t) from (select p.*,u.email from cm_private.payments p join auth.users u on u.id=p.user_id
    where p.status=state and (term='' or strpos(lower(u.email),term)>0 or strpos(lower(p.reference),term)>0)
    order by p.created_at desc,p.id limit 21 offset page_start)t),'[]'::jsonb);
 when 'review' then
  state:=p_input->>'decision';
  if state is null or state not in ('approved','rejected') or (p_input->>'confirm') is distinct from
   (case when state='approved' then 'VERIFIED' else 'REJECT' end) then
    raise exception using errcode='22023',message='Confirm the chosen action.';end if;
  select * into r from cm_private.payments where id=(p_input->>'id')::uuid for update;
  if not found or r.status<>'pending' then raise exception using errcode='22023',message='Request is no longer pending.';end if;
  if uid=r.user_id then raise exception using errcode='42501',message='Self-review is disabled.';end if;
  if state='approved' then
    insert into cm_private.members as mm(user_id,paid_until) values(r.user_id,now()+interval '30 days')
    on conflict(user_id) do update set paid_until=greatest(now(),mm.paid_until)+interval '30 days', gift_until=case when mm.gift_until>now() then mm.gift_until+interval '30 days' else mm.gift_until end
    returning paid_until into expires;
  end if;
  update cm_private.payments set reviewed_at=now(),status=state,paid_until=expires,message=nullif(left(btrim(p_input->>'message'),160),'')
    where id=r.id;
  insert into cm_private.audit(actor,subject_id,event,tx) values(uid,r.user_id,'Payment '||state,r.id);
 when 'directory' then
  return coalesce((select jsonb_agg(t) from (select u.id,u.email,u.email_confirmed_at is not null as confirmed,u.created_at,u.last_sign_in_at,
    mm.paid_until,mm.gift_until,o.user_id is not null as owner,(select count(*) from cm_private.payments p where p.user_id=u.id and p.status='rejected') as rejected
    from auth.users u left join cm_private.members mm on mm.user_id=u.id left join cm_private.owners o on o.user_id=u.id
    where u.deleted_at is null and (term='' or strpos(lower(u.email),term)>0 or u.id::text=term)
    and (state='all' or (state='paid' and mm.paid_until>now()) or (state='gift' and mm.gift_until>now())
     or (state='free' and o.user_id is null and coalesce(greatest(mm.paid_until,mm.gift_until),'-infinity')<=now())
     or (state='unconfirmed' and u.email_confirmed_at is null) or (state='review' and (select count(*) from cm_private.payments p where p.user_id=u.id and p.status='rejected')>=2))
    order by u.created_at desc,u.id limit 21 offset page_start)t),'[]'::jsonb);
 when 'gift','revoke' then
  target:=(p_input->>'id')::uuid;
  if not exists(select 1 from auth.users where id=target and email_confirmed_at is not null and deleted_at is null) or exists(select 1 from cm_private.owners where user_id=target) then
    raise exception using errcode='22023',message='Select a confirmed student account.';end if;
  if p_action='gift' then
    n:=(p_input->>'days')::int;
    if n is null or n not in (7,30,90,365) then raise exception using errcode='22023',message='Choose a gift duration.';end if;
    insert into cm_private.members as mm(user_id,gift_until) values(target,now()+make_interval(days=>n))
     on conflict(user_id) do update set gift_until=greatest(now(),mm.gift_until,mm.paid_until)+make_interval(days=>n);
  else
    update cm_private.members set gift_until=null where user_id=target and gift_until>now();
    if not found then raise exception using errcode='22023',message='No active gift.';end if;
  end if;
  insert into cm_private.audit(actor,subject_id,event,days) values(uid,target,case when p_action='gift' then 'Gift added' else 'Gift revoked' end,n);
 when 'audit' then
  return coalesce((select jsonb_agg(t) from (select a.event,a.occurred_at,a.days,u.email,a.tx from cm_private.audit a
    left join auth.users u on u.id=a.subject_id order by a.occurred_at desc,a.id desc limit 21 offset page_start)t),'[]'::jsonb);
 else raise exception using errcode='22023',message='Unknown action.';
 end case;
 return '{"ok":true}'::jsonb;
end;
$cm$;
revoke all on function cm_private.request(text,jsonb) from public,anon,authenticated;
grant execute on function cm_private.request(text,jsonb) to authenticated;
create or replace function public.coursemate(p_action text,p_input jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select cm_private.request(p_action,p_input);
$$;
revoke all on function public.coursemate(text,jsonb) from public,anon,authenticated;
grant execute on function public.coursemate(text,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;

