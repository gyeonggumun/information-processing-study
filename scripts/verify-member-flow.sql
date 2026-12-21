-- Only for the disposable members DB built by verify-db-recovery.py.
begin;
do $$ begin
  if current_database() <> 'members' or exists (select 1 from auth.users) then
    raise exception 'Expected empty member drill DB';
  end if;
end $$;

insert into auth.users(id,email,email_confirmed_at,created_at)
select gen_random_uuid(), name || '@example.invalid', now(), now()
from (values ('first'), ('second')) as accounts(name);
insert into auth.identities select id, 'google' from auth.users;

-- Stand in for Auth only. All application operations below run with the actual member role.
create function pg_temp.sign_in(name text) returns void language plpgsql as $$
declare
  account uuid;
  session uuid := gen_random_uuid();
begin
  select id into strict account from auth.users where email = name || '@example.invalid';
  insert into auth.sessions(id,user_id,created_at) values(session,account,clock_timestamp());
  perform set_config('request.jwt.claims', json_build_object(
    'sub',account,'role','authenticated','session_id',session)::text,true);
end $$;

create function pg_temp.check_member() returns void language plpgsql as $$
begin
  if current_user <> 'authenticated' or public.check_single_session() is not true then
    raise exception 'Expected a current authenticated session';
  end if;
  perform public.enforce_single_session_request();
  if public.get_my_app_role() is distinct from 'user' or public.can_manage_users() is not false then
    raise exception 'Unexpected member rights';
  end if;
end $$;

select pg_temp.sign_in('first');
set local role authenticated;
select pg_temp.check_member();
do $$ begin
  if public.get_my_nickname() is not null or public.check_nickname_availability('회원A') is not true then
    raise exception 'First signup was not empty';
  end if;
  perform public.save_nickname('회원A');
  insert into public.study_favorites(user_id,subject_id,material_id)
    values (auth.uid(),'database','join'), (auth.uid(),'database','view');
  perform public.reorder_study_favorites(array['view','join']);
  insert into public.practice_attempts(user_id,practice_type,question_id,is_correct)
    values (auth.uid(),'exam','exam-drill',false), (auth.uid(),'SQL','sql-drill',true);
  perform public.create_support_inquiry(gen_random_uuid(),'general','첫 문의','가상 계정 기록 분리 확인입니다.');
end $$;
reset role;

-- End A's session. Read as B without adding user_id filters, so RLS must isolate rows.
delete from auth.sessions where user_id=auth.uid();
select pg_temp.sign_in('second');
set local role authenticated;
select pg_temp.check_member();
do $$ begin
  if public.get_my_nickname() is not null or exists (select from public.study_favorites)
     or exists (select from public.practice_attempts) or exists (select from public.support_inquiries)
     or public.list_support_inquiries()->'items' is distinct from '[]'::jsonb then
    raise exception 'Second member saw first member data';
  end if;
  if public.check_nickname_availability(' 회원a ') is not false then
    raise exception 'Duplicate nickname marked available';
  end if;
  begin
    perform public.save_nickname('회원a');
    raise exception 'Duplicate nickname saved';
  exception when unique_violation then null;
  end;
  perform public.save_nickname('회원B');
  insert into public.study_favorites(user_id,subject_id,material_id) values(auth.uid(),'database','join');
  insert into public.practice_attempts(user_id,practice_type,question_id,is_correct)
    values (auth.uid(),'exam','exam-drill',true);
  perform public.create_support_inquiry(gen_random_uuid(),'general','둘째 문의','두 번째 계정의 독립된 문의입니다.');
  if (select count(*) from public.practice_attempts) <> 1
     or (select count(*) from public.study_favorites) <> 1
     or public.list_support_inquiries() #>> '{items,0,title}' is distinct from '둘째 문의' then
    raise exception 'Second member records missing';
  end if;
  delete from public.study_favorites;
end $$;
reset role;

select pg_temp.sign_in('first');
set local role authenticated;
select pg_temp.check_member();
do $$ begin
  if public.get_my_nickname() is distinct from '회원A'
     or (select array_agg(material_id order by sort_order) from public.study_favorites)
        is distinct from array['view','join']
     or (select count(*) from public.practice_attempts) <> 2
     or (select count(*) from public.practice_attempts where is_correct and practice_type='SQL') <> 1
     or (select count(*) from public.practice_attempts where not is_correct and practice_type='exam') <> 1
     or (select count(*) from public.support_inquiries) <> 1
     or public.list_support_inquiries() #>> '{items,0,title}' is distinct from '첫 문의' then
    raise exception 'First member records incorrect after sign-in';
  end if;
end $$;
rollback;
select 'PASS: two members, nickname uniqueness, ordered favorites, attempt stats, inquiries, logout and return under RLS';
