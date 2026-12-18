-- Transactional acceptance test for a fresh CourseMate project. All rows roll back.
begin;
do $test$
declare
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
 sa uuid:=gen_random_uuid(); sb uuid:=gen_random_uuid(); sc uuid:=gen_random_uuid();
 tid uuid; result jsonb; opts jsonb; bid uuid; until_date timestamptz;
begin
 if exists(select 1 from auth.users) then raise exception 'Run only in an empty test project';end if;
 if has_function_privilege('anon','public.coursemate(text,jsonb)','execute') or not has_function_privilege('authenticated','public.coursemate(text,jsonb)','execute') or has_table_privilege('authenticated','cm_private.payments','select') then raise exception 'Role access check failed';end if;
 insert into auth.users(id,email,email_confirmed_at,created_at) values(a,'owner@example.invalid',now(),now()),(b,'learner@example.invalid',now(),now()),(c,'other@example.invalid',now(),now());
 insert into auth.sessions(id,user_id,created_at) values(sa,a,now()),(sb,b,now()),(sc,c,now());
 update auth.users set confirmation_sent_at=now()-interval '1 hour' where id in (a,b,c);
 update auth.users set email_confirmed_at=null where id=a;
 insert into cm_private.owner_invite(email_digest) values(sha256(convert_to('owner@example.invalid','UTF8')))
  on conflict(singleton) do update set email_digest=excluded.email_digest;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',sa,'role','authenticated')::text,true);
 begin perform public.coursemate('status'); raise exception 'Unverified signup allowed'; exception when insufficient_privilege then null; end;
 update auth.users set email_confirmed_at=now() where id=a;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'session_id',sb,'role','authenticated')::text,true);
 if (public.coursemate('status')->>'admin')::boolean then raise exception 'Wrong account acquired owner';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',sa,'role','authenticated')::text,true);
 set local role authenticated;
 if not (public.coursemate('status')->>'admin')::boolean then raise exception 'Owner activation failed';end if;
 opts:=public.coursemate('overview')->'settings';
 if (opts->>'enabled')::boolean then raise exception 'Expected disabled';end if;
 perform public.coursemate('configure',jsonb_build_object('method','Test','instructions','Simulated only','enabled',true,'revision',opts->'revision'));
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'session_id',sb,'role','authenticated')::text,true);
 begin perform public.coursemate('directory');raise exception 'Student directory visible';exception when insufficient_privilege then null;end;
 begin perform public.coursemate('review','{}');raise exception 'Student review visible';exception when insufficient_privilege then null;end;
 opts:=public.coursemate('status')->'options';
 perform public.coursemate('submit',jsonb_build_object('reference','cm-000001','revision',opts->'revision'));
 begin perform public.coursemate('submit',jsonb_build_object('reference','CM000002','revision',opts->'revision'));raise exception 'Duplicate pending';exception when invalid_parameter_value then null;end;
 tid:=(public.coursemate('status')->'history'->0->>'id')::uuid;
 for i in 1..3 loop perform public.coursemate('backup','{"box":{"v":1,"data":"xxxxxxxxxxxxxxxxxxxxxxxxx"}}');end loop;
 begin perform public.coursemate('backup','{"box":{"v":1,"data":"xxxxxxxxxxxxxxxxxxxxxxxxx"}}');raise exception 'Free quota failed';exception when invalid_parameter_value then null;end;
 bid:=(public.coursemate('snapshots')->0->>'id')::uuid;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'session_id',sc,'role','authenticated')::text,true);
 begin perform public.coursemate('restore',jsonb_build_object('id',bid));raise exception 'Cross-account access';exception when invalid_parameter_value then null;end;
 begin perform public.coursemate('submit',jsonb_build_object('reference','CM000001','revision',opts->'revision'));raise exception 'Duplicate reference';exception when invalid_parameter_value then null;end;
 if jsonb_array_length(public.coursemate('status')->'history')<>0 then raise exception 'Payment leak';end if;
 perform public.coursemate('submit',jsonb_build_object('reference','CM000003','revision',opts->'revision'));
 perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'session_id',sa,'role','authenticated')::text,true);
 result:=public.coursemate('inbox','{"filter":"pending"}');
 if jsonb_array_length(result)<>2 then raise exception 'Pending review missing';end if;
 perform public.coursemate('review',jsonb_build_object('id',tid,'decision','approved','confirm','VERIFIED'));
 begin perform public.coursemate('review',jsonb_build_object('id',tid,'decision','approved','confirm','VERIFIED'));raise exception 'Double approval';exception when invalid_parameter_value then null;end;
 result:=public.coursemate('inbox','{"filter":"pending"}');
 perform public.coursemate('review',jsonb_build_object('id',result->0->>'id','decision','rejected','confirm','REJECT'));
 perform public.coursemate('gift',jsonb_build_object('id',c,'days',7));
 if jsonb_array_length(public.coursemate('directory','{"filter":"gift"}'))<>1 then raise exception 'Gift failed';end if;
 perform public.coursemate('revoke',jsonb_build_object('id',c));
 if jsonb_array_length(public.coursemate('audit'))<>5 or (public.coursemate('overview')->>'total')::int<>100 then raise exception 'Audit or totals failed';end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',b,'session_id',sb,'role','authenticated')::text,true);
 result:=public.coursemate('status');
 until_date:=(result->>'paid_until')::timestamptz;
 if (result->>'limit')::int<>30 or until_date is distinct from (now()+interval '30 days') then raise exception 'Paid access failed';end if;
 perform public.coursemate('backup','{"box":{"v":1,"data":"xxxxxxxxxxxxxxxxxxxxxxxxx"}}');
 perform public.coursemate('delete_backup',jsonb_build_object('id',bid));
 reset role;
 update cm_private.members set paid_until=now()-interval '1 day' where user_id=b;
 if (public.coursemate('status')->>'plus')::bool then raise exception 'Expiry failure';end if;
 delete from auth.sessions where id=sb;
 begin perform public.coursemate('status');raise exception 'Stale session';exception when insufficient_privilege then null;end;
end
$test$;
select 'Membership, permissions, limits, review, gifts, audit, expiry and session checks passed' as tests;
rollback;
