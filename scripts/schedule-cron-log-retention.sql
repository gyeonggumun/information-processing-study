-- 운영자가 직접 실행한다. 등록과 동시에 같은 조건으로 한 번 정리한다.
-- pg_cron 기준 GMT 18:17 = 한국 시간 다음 날 03:17
do $setup$
declare
  task_name constant text := 'prune-study-cron-success-logs';
  prune_sql constant text := $prune$
    delete from cron.job_run_details as d
    using cron.job as j
    where d.jobid = j.jobid
      and j.jobname in ('process-account-deletions', 'prune-study-cron-success-logs')
      and j.database = current_database() and d.database = current_database()
      and j.username = current_user and d.username = current_user
      and d.status = 'succeeded'
      and d.end_time < now() - interval '30 days'
  $prune$;
  removed bigint;
begin
  if current_setting('cron.timezone', true) is distinct from 'GMT' then
    raise exception 'pg_cron 시간대를 먼저 확인하세요.';
  end if;
  if not exists (
    select 1 from cron.job
    where jobname = 'process-account-deletions'
      and database = current_database() and username = current_user
  ) then
    raise exception '계정 정리 작업과 실행 계정을 확인하세요.';
  end if;
  if exists (
    select 1 from cron.job
    where jobname = task_name and (database <> current_database()
      or username <> current_user
      or replace(command, chr(13), '') is distinct from replace(prune_sql, chr(13), ''))
  ) then
    raise exception '같은 이름으로 다른 작업이 등록되어 있습니다.';
  end if;

  perform cron.schedule(task_name, '17 18 * * *', prune_sql);
  if not exists (
    select 1 from cron.job where jobname = task_name and active
      and database = current_database() and username = current_user
      and schedule = '17 18 * * *' and command = prune_sql
  ) then
    raise exception '자동 정리 작업을 등록하지 못했습니다.';
  end if;
  execute prune_sql;
  get diagnostics removed = row_count;
  raise notice '정리한 성공 기록 수 %', removed;
end
$setup$;
