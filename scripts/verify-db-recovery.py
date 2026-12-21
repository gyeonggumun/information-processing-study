"""PostgreSQL 17 recovery drill. No connection to an existing server is accepted."""
import os
from pathlib import Path
import re
import subprocess
import tempfile
from time import monotonic

from db_backup import ROOT, TABLES, export_data

MIGRATIONS = ROOT / 'supabase/migrations'


def migration(prefix):
    path, = MIGRATIONS.glob(f'{prefix}_*.sql')
    return path.read_text(encoding='utf-8')


def schema():
    # Use the app's real table definitions, without running Vault, HTTP or cron migrations.
    definitions = ["""
        create schema auth;
        create schema private;
        create table auth.users (id uuid primary key, email text unique, email_confirmed_at timestamptz);
        create table auth.identities (user_id uuid references auth.users(id) on delete cascade, provider text);
        create function auth.uid() returns uuid language sql as
          $$select current_setting('drill.user_id')::uuid$$;
        create table private.account_login_sessions (session_id uuid);
        create table public.unrelated (note text);
    """]
    for prefix, table in [
        ('20260923021001', 'public.practice_attempts'), ('20260928013417', 'public.study_favorites'),
        ('20261007022748', 'public.profiles'), ('20261014022828', 'public.exam_summary_preferences'),
        ('20261015045626', 'public.support_inquiries'), ('20261015013823', 'private.account_app_roles'),
        ('20261008004418', 'private.account_activity'),
    ]:
        definitions.append(re.search(r'create table ' + re.escape(table) + r' \(.*?\n\);',
                                     migration(prefix), re.S).group())
    for prefix, start in [
        ('20261001063626', 'alter table public.practice_attempts'),
        ('20261005095231', 'alter table public.study_favorites'),
        ('20261007022748', 'create unique index profiles_nickname_unique'),
        ('20261007063428', 'alter table public.profiles'),
    ]:
        sql = migration(prefix)
        definitions.append(sql[sql.index(start):].split(';', 1)[0] + ';')
    role = migration('20261015013823').split('create or replace function private.current_app_role()', 1)[1]
    role = 'create or replace function private.current_app_role()' + role.split('$$;', 1)[0] + '$$;'
    definitions.append(re.sub(r"'[^']+@[^']+'", "'owner@example.invalid'", role))
    return '\n'.join(definitions)


SEED = """
insert into auth.users
select ('00000000-0000-0000-0000-00000000000'||n)::uuid, email, now()
from (values (1,'owner@example.invalid'),(2,'pro@example.invalid'),(3,'user@example.invalid')) u(n,email);
insert into auth.identities select id, 'google' from auth.users;
insert into private.account_activity(user_id,last_active_at) select id,now()-interval '2 days' from auth.users;
insert into private.account_app_roles(user_id,app_role,updated_by) values
 ('00000000-0000-0000-0000-000000000002','pro','00000000-0000-0000-0000-000000000001');
insert into public.profiles(user_id,nickname) select id,'복구연습'||right(id::text,1) from auth.users;
update public.profiles set deletion_requested_at=now(),deletion_scheduled_for=now()+interval '7 days'
where nickname='복구연습3';
insert into public.practice_attempts(user_id,practice_type,question_id,is_correct)
select user_id, 'exam','exam-synthetic',false from public.profiles;
insert into public.practice_attempts(user_id,practice_type,question_id,is_correct)
select user_id,'SQL','sql-synthetic',true from public.profiles where nickname='복구연습2';
insert into public.study_favorites(user_id,subject_id,material_id,sort_order)
select user_id,'database',material,position from public.profiles
cross join (values ('join',1),('view',0)) f(material,position);
insert into public.exam_summary_preferences(user_id,card_order,hidden_card_ids)
select user_id,array['join','view'],array['other'] from public.profiles where nickname='복구연습2';
insert into public.support_inquiries(user_id,request_id,category,title,body,status,reply,replied_by,replied_at)
select user_id,gen_random_uuid(),'content','연습 문의',E'합성 데이터입니다.\n복구가 되나요?','answered',
       '합성 답변입니다.','00000000-0000-0000-0000-000000000001',now()
from public.profiles where nickname='복구연습3';
insert into private.account_login_sessions values(gen_random_uuid());
insert into public.unrelated values('exclude');
"""


def check_account_lifecycle(sql):
    # Load the application RPCs only in the disposable restored DB, without cron or HTTP.
    def run(query):
        return sql('recovered', query)

    scheduled = migration('20261007063428')
    inactivity = migration('20261008004418')
    for name in ('restore_account_deletion', 'touch_account_activity',
                 'claim_due_account_deletions', 'release_account_deletion_claim'):
        for namespace in ('private', 'public'):
            start = f'create or replace function {namespace}.{name}('
            source = inactivity if start in inactivity else scheduled
            run(source[source.index(start):].split('$$;', 1)[0] + '$$;')

    user = '00000000-0000-0000-0000-000000000003'
    pro = '00000000-0000-0000-0000-000000000002'
    claim = 'select user_id from public.claim_due_account_deletions();'

    def login(account):
        return run(f"set drill.user_id='{account}'; select public.restore_account_deletion();")

    def touch(account):
        return run(f"set drill.user_id='{account}'; select public.touch_account_activity();")

    # A pending withdrawal takes priority even over an old activity timestamp.
    run(f"""update private.account_activity set last_active_at=now()-interval '91 days'
            where user_id='{user}';
            update public.profiles set deletion_requested_at=now()-interval '6 days 23 hours',
                deletion_scheduled_for=now()+interval '1 hour' where user_id='{user}';""")
    assert run(claim) == '' and touch(user) == 'f', '유예 중 삭제되거나 단순 활동으로 탈퇴 취소'
    assert login(user) == 'restored' and login(user) == 'none', '유예 중 재접속 복구 실패'
    assert run(f"""select deletion_requested_at is null and deletion_scheduled_for is null
                   and last_active_at > now()-interval '1 minute'
                   from public.profiles join private.account_activity using(user_id)
                   where user_id='{user}';""") == 't', '탈퇴 취소 후 활동 시각 또는 예약 정보 오류'
    assert touch(user) == 't' and run(claim) == '', '복구 계정이 삭제 대상으로 선택됨'
    print('PASS: withdrawal grace period, login restoration and activity refresh')

    run(f"""update public.profiles set deletion_requested_at=now()-interval '7 days',
                deletion_scheduled_for=now() where user_id='{user}';""")
    assert login(user) == 'expired' and touch(user) == 'f', '7일 만료 계정 재활성화'
    assert run(claim) == user and run(claim) == '', '탈퇴 만료 대상 누락 또는 중복 처리'
    run(f"select public.release_account_deletion_claim('{user}');")
    assert run(claim) == user, '삭제 실패 후 재시도 불가'
    run(f"""update private.account_activity set deletion_processing_at=now()-interval '31 minutes'
            where user_id='{user}';""")
    assert run(claim) == user, '중단된 삭제 작업 재시도 불가'
    # Simulate Auth removing the claimed synthetic account. Never connect to Supabase Auth.
    assert run(f"delete from auth.users where id='{user}' returning id;") == user
    assert run('select count(*) from public.support_inquiries; select count(*) from public.practice_attempts; select count(*) from public.study_favorites;') == '0\n3\n4'
    print('PASS: expired withdrawal, duplicate prevention, retry and account cascade')

    run(f"""update private.account_activity set last_active_at=now()-interval '89 days 23 hours'
            where user_id='{pro}';""")
    assert run(claim) == '' and login(pro) == 'none', '90일 전 정상 계정 차단'
    run(f"""update private.account_activity set last_active_at=now()-interval '90 days'
            where user_id='{pro}';""")
    assert touch(pro) == 'f' and login(pro) == 'inactive-expired', '90일 미접속 계정 재활성화'
    assert run(claim) == pro and run(claim) == '', '미접속 삭제 대상 누락 또는 중복 처리'
    assert run(f"delete from auth.users where id='{pro}' returning id;") == pro
    assert run('select count(*) from private.account_app_roles; select count(*) from public.exam_summary_preferences;') == '0\n0'
    assert run("""select count(*) from auth.users join auth.identities on id=user_id
                  join private.account_activity using(user_id) join public.profiles using(user_id)
                  join public.practice_attempts using(user_id) join public.study_favorites using(user_id)
                  where email='owner@example.invalid';""") == '2', '다른 계정의 데이터 손실'
    print('PASS: 90-day inactivity cutoff, Pro cleanup and active account preservation')


def check_member_flow(sql):
    # Separate DB in the same disposable cluster. No managed Auth, Vault, HTTP or cron.
    sql('postgres', 'create database members;')
    sql('members', """
        create role anon;
        create role authenticated;
        create role authenticator;
        create role service_role;
        create schema auth;
        grant usage on schema auth to authenticated;
        create table auth.users (id uuid primary key, email text unique, aud text, role text,
          created_at timestamptz, updated_at timestamptz, email_confirmed_at timestamptz,
          raw_user_meta_data jsonb);
        create table auth.identities (user_id uuid references auth.users(id), provider text);
        create table auth.sessions (id uuid primary key, user_id uuid references auth.users(id),
          created_at timestamptz, updated_at timestamptz, not_after timestamptz);
        create function auth.jwt() returns jsonb language sql stable as
          $$select current_setting('request.jwt.claims',true)::jsonb$$;
        create function auth.uid() returns uuid language sql stable as
          $$select (auth.jwt()->>'sub')::uuid$$;
    """)
    for path in sorted(MIGRATIONS.glob('*.sql')):
        if path.name.startswith('20261007052918_'):  # unrelated vault_notes trigger
            continue
        source = path.read_text(encoding='utf-8')
        if path.name.startswith('20261007063428_'):
            source = source[source.index('alter table public.profiles'):
                            source.index('create or replace function private.get_account_deletion_cron_secret')]
        sql('members', source)
    for name in ('verify-single-session.sql', 'verify-member-flow.sql'):
        result = sql('members', (ROOT / 'scripts' / name).read_text(encoding='utf-8'))
        assert result.splitlines()[-1].startswith('PASS:'), name
        print(result.splitlines()[-1])


def drill(folder, env):
    def sql(db, query):
        return subprocess.check_output(
            ['psql', '-XqAtw', '-v', 'ON_ERROR_STOP=1', '-d', db],
            input=query, text=True, env=env, encoding='utf-8',
        ).strip()

    def snapshot(db):
        return {t: sql(db, f'select to_jsonb(r) from {t} r order by to_jsonb(r)::text;') for t in TABLES}

    for name in ('source', 'recovered'):
        sql('postgres', f'create database {name};')
        sql(name, schema())
    sql('source', SEED)
    before = snapshot('source')
    assert all(before.values()), '빈 테스트 테이블'
    key = folder / 'test.agekey'
    subprocess.run(['age-keygen', '-o', key], env=env, check=True, stderr=subprocess.DEVNULL)
    recipient = subprocess.check_output(['age-keygen', '-y', key], env=env, text=True).strip()
    started = monotonic()
    archive = export_data(folder, recipient, {**env, 'PGDATABASE': 'source'})
    assert archive.read_bytes().startswith(b'age-encryption.org/v1')
    backup_seconds = monotonic() - started
    started = monotonic()
    with subprocess.Popen(['age', '--decrypt', '-i', key, archive], stdout=subprocess.PIPE, env=env) as plain:
        subprocess.run(['pg_restore', '--no-password', '--exit-on-error', '--single-transaction',
                        '--no-owner', '--no-acl', '--data-only', '--dbname=recovered'],
                       stdin=plain.stdout, env=env, check=True)
        assert plain.wait() == 0
    assert snapshot('recovered') == before, '복원된 데이터가 원본과 다릅니다.'
    assert sql('recovered', 'select count(*) from private.account_login_sessions; select count(*) from public.unrelated;') == '0\n0'
    for n, role in enumerate(['admin', 'pro', 'user'], 1):
        assert sql('recovered', f"set drill.user_id='00000000-0000-0000-0000-00000000000{n}'; select private.current_app_role();") == role
    restored_seconds = monotonic() - started
    print(f'PASS: {len(TABLES)} tables, roles, sessions excluded. Backup {backup_seconds:.3f}s, restore + checks {restored_seconds:.3f}s, {archive.stat().st_size} bytes')
    check_account_lifecycle(sql)
    assert snapshot('source') == before
    try:
        export_data(folder, recipient, {**env, 'PGDATABASE': 'missing_database'})
    except RuntimeError:
        assert list(folder.glob('*.dump.*')) == [archive]
    else:
        raise AssertionError('잘못된 DB의 백업이 성공으로 처리됨')
    invalid = folder / 'incomplete.age'
    invalid.write_bytes(archive.read_bytes()[:-32])
    assert subprocess.run(['age', '--decrypt', '-i', key, invalid], env=env,
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode != 0
    print('PASS: synthetic account deletion cascade, source isolation, failed dump cleanup, incomplete archive rejection')
    check_member_flow(sql)


if __name__ == '__main__':
    if not __debug__ or os.name != 'posix' or os.getuid() == 0:
        raise SystemExit('최적화 옵션 없이 일반 Linux 사용자로 실행하세요.')
    with tempfile.TemporaryDirectory(prefix='study-drill-', dir='/tmp') as temp:
        base = Path(temp)
        env = {'PATH': os.environ['PATH'], 'HOME': temp, 'PGHOST': temp, 'PGUSER': 'postgres', 'LC_ALL': 'C.UTF-8'}
        assert subprocess.check_output(['pg_dump', '--version'], text=True, env=env).startswith('pg_dump (PostgreSQL) 17.')
        data = base / 'pgdata'
        subprocess.run(['initdb', '-D', data, '-U', 'postgres', '-E', 'UTF8', '--locale=C', '--auth=trust'],
                       env=env, stdout=subprocess.DEVNULL, check=True)
        subprocess.run(['pg_ctl', '-D', data, '-l', base / 'server.log', '-o',
                        f"-k {temp} -c listen_addresses=''", '-w', 'start'], env=env, check=True)
        try:
            drill(base, env)
        finally:
            subprocess.run(['pg_ctl', '-D', data, '-m', 'fast', '-w', 'stop'], env=env, check=True)
