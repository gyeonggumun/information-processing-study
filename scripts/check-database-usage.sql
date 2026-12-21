-- Supabase SQL Editor에서 실행한다. 회원 데이터, 작업 명령, HTTP 본문은 조회하지 않는다.
with job_history as (
  select j.active, j.schedule,
         max(d.end_time) filter (where d.status = 'succeeded') as last_success,
         count(*) filter (where d.status = 'succeeded'
                          and d.end_time >= now() - interval '24 hours') as succeeded_24h,
         count(*) filter (where d.status = 'failed'
                          and d.end_time >= now() - interval '24 hours') as failed_24h,
         count(*) filter (where d.status = 'succeeded'
                          and d.end_time < now() - interval '30 days') as succeeded_over_30d
  from cron.job j
  left join cron.job_run_details d on d.jobid = j.jobid
  where j.jobname = 'process-account-deletions' and j.database = current_database()
  group by j.jobid, j.active, j.schedule
), retention as (
  select j.active, j.schedule,
         max(d.end_time) filter (where d.status = 'succeeded') as last_success,
         max(d.end_time) filter (where d.status = 'failed') as last_failure
  from cron.job j
  left join cron.job_run_details d on d.jobid = j.jobid
  where j.jobname = 'prune-study-cron-success-logs' and j.database = current_database()
  group by j.jobid, j.active, j.schedule
), http as (
  -- pg_net에 남은 프로젝트 전체 응답이다. 예약 작업과 1:1로 대응하지 않는다.
  select count(*) as responses_6h,
         count(*) filter (where status_code is null or status_code not between 200 and 299
                          or timed_out or error_msg is not null) as http_errors_6h
  from net._http_response
  where created >= now() - interval '6 hours'
)
select now() as checked_at,
       pg_size_pretty(pg_database_size(current_database())) as database_size,
       pg_size_pretty(pg_total_relation_size('cron.job_run_details')) as cron_history_size,
       case when j.active is null then 'missing'
            when not j.active then 'disabled'
            when j.last_success is null or j.last_success < now() - interval '15 minutes' then 'stale'
            else 'recent' end as job_state,
       j.schedule, j.last_success, j.succeeded_24h, j.failed_24h, j.succeeded_over_30d,
       r.active as retention_active, r.schedule as retention_schedule,
       r.last_success as retention_last_success, r.last_failure as retention_last_failure,
       http.responses_6h, http.http_errors_6h
from http left join job_history j on true left join retention r on true;
