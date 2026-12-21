# 일반 사용자 공개 운영 절차

## 공개 준비 검증 결과

- Vercel 운영 사이트의 `/privacy`, `/terms`에 정식 정책을 게시했고 비로그인 상태에서 두 주소를 열었다.
- 운영 Google OAuth는 외부 사용자 유형의 프로덕션 단계다. Google 브랜딩에 운영 홈, 개인정보처리방침, 이용약관 주소를 등록했다. 요청 범위는 `openid`, 이메일, 기본 프로필이다.
- 운영 홈의 Google 사이트 확인 태그를 배포하고 Search Console에서 `https://information-processing-study.vercel.app/` URL 접두어 소유권을 확인했다. Supabase의 Site URL과 운영 리디렉션 주소도 해당 운영 홈으로 등록돼 있다.
- 공개 전환 후 기존 Google 계정으로 운영 로그인과 홈 복귀를 확인했다. 처음 가입하는 일반 계정의 닉네임 설정, 기록 저장·재조회, 계정 간 격리 검증은 별도로 남아 있다.
- 로컬 브라우저에서 모의 일반 계정 2개로 닉네임 중복 확인과 등록, 로그아웃 후 재조회, 풀이 통계와 즐겨찾기 복원을 확인했다. 닉네임 조회 실패 시 재시도할 수 있고, 즐겨찾기 순서 저장 실패 후 계정을 전환해도 이전 계정의 재조회 결과가 표시되지 않았다. 운영 DB에서는 닉네임 조회·중복 확인·저장과 즐겨찾기 순서 변경 함수의 로그인 회원 및 비회원 실행 권한만 확인했다.
- 운영 DB에서 주요 테이블의 RLS 및 본인 기록 정책, 계정 삭제 잡의 활성 상태와 최근 스케줄러 성공을 확인했다. 실제 계정 삭제는 테스트 환경에서 별도로 확인한다.
- 복원 자료에 연결한 11개 원문 게시글의 저작자 표시를 확인했다. 원문 이미지 34개는 새 배포에서 제외하고 수치와 연결 관계를 표·코드·도식으로 재구성했다. 과거 Git 기록과 기존 배포본에는 원본이 남을 수 있다.
- 운영 Supabase는 Free 플랜이며 Dashboard에 예약 백업이 제공되지 않는다. 보호된 저장 위치와 격리된 복구 환경을 준비한 뒤 실제 백업과 복구를 확인한다.

## 1. 개인정보처리방침과 이용약관

- Preview에서 `/privacy`, `/terms`를 열고 홈 푸터와 로그인 화면에서 이동할 수 있는지 확인한다.
- 시행일은 2026년 12월 18일이다. 개인정보 보호책임자는 문경구이며, 문의에는 사이트에 공개된 기존 이메일을 사용한다. 주 데이터베이스 리전은 서울이며, 외부 서비스의 접속 로그와 지원 데이터 처리 위치는 각 제공사의 계약과 운영 설정에서 별도로 확인한다.
- 이메일 문의에 답변하면 완료일을 기록한다. 완료일부터 90일이 지난 문의와 답변을 문의용 메일함에서 삭제한다. 사이트에 접수한 회원 문의는 계정 기록과 함께 관리한다.
- 탈퇴 후 7일 유예와 90일 미접속 기준을 UI와 정책에서 일치시킨다. 삭제 작업과 복구는 전용 테스트 계정으로 확인한다.

## 2. 신규 가입부터 기록 복원까지

1. Google Auth Platform의 Audience·Branding에서 실제 공개 상태와 요청 권한을 확인한다. 정식 정책을 게시한 뒤 홈·정책 주소를 등록한다.
2. Supabase Auth의 Site URL과 Redirect URLs를 확인한다. 운영용 Google 콜백, 운영 화면으로 돌아오는 주소, 테스트용 주소를 각 환경의 설정과 맞춘다.
3. 운영 배포에서 별도의 일반 Google 계정으로 가입한다. 닉네임 설정 후 홈으로 돌아오면 학습 카드 하나에 즐겨찾기를 추가하고 문제를 제출한다.
4. 로그아웃 후 같은 계정으로 다시 들어가 풀이 기록, 통계, 즐겨찾기를 확인한다. PC Chrome과 모바일 Safari에서 가입 흐름을 확인한다.
5. 두 번째 일반 계정에서는 첫 계정의 기록·문의가 보이지 않는지 확인한다. User·Pro·Admin으로 각 등급의 메뉴와 화면 직접 접속을 확인한다.

## 3. 문항과 등급 운영

- 일반 기출 유형, 실기 복원, 실기 유사의 안내와 채점 방식을 구분한다. [회차별 복원 출처와 검수](./실기-회차별-문제-출처와-검수.md)에 원문과 이용 조건을 관리한다.
- 표·이미지에 별도 저작자가 있으면 그 자료의 재배포 조건을 따로 확인한다. 출처나 이용 조건을 확인하기 어려운 자료는 공개 전 교체 대상으로 기록한다.
- 현재 정적 복원·유사 데이터는 공개 저장소와 공개 배포 자산으로 제공된다. 콘텐츠 자체에 Pro 접근 제한을 적용하는 경우, 과거 공개본에 이미 공유된 범위를 확인하고 새 비공개 자료부터 서버에서 이용 등급을 검증해 제공한다. 서드파티 자료의 이용 조건도 적용한다.

## 4. 배포와 장애 대응

### 배포 확인

1. `npm run build`는 권한, 동시 로그인, 미사용 세션, 풀이 기록, 문의, PDF 및 SQL 자료 검사를 먼저 실행한다. 운영 빌드는 Supabase 주소가 HTTPS인지, 공개 키가 비어 있거나 `sb_secret_`으로 시작하지 않는지도 확인한다. 실제 로그인과 키 유효성은 별도로 확인한다.
2. `codex/**`와 `main` 푸시 시 [배포 화면 점검](https://github.com/gyeonggumun/information-processing-study/actions/workflows/check-deployment.yml)이 테스트 설정으로 빌드한다. Chrome에서 홈·로그인·로그인 도움말·개인정보처리방침·이용약관을 열고 비로그인 상태로 학습·기출·C·복원·관리 주소에 접근하면 로그인 화면으로 이동하는지 검사한다. 스크립트 차단과 복구 시험은 로컬 빌드에서만 수행한다.
3. `main` 푸시에서는 운영 홈의 `app-revision`과 Git 커밋이 일치할 때까지 최대 약 4분 기다린 후 10개 경로를 운영 도메인에서 다시 확인한다. Vercel의 Git 연동이 배포를 담당하며 Actions 실패만으로 자동 롤백되지는 않는다. 인증·제출·회원 데이터 쓰기는 수행하지 않는다.
4. 현재 서비스만 재검사하려면 Actions에서 **Run workflow → main**을 선택한다. 로컬에서는 Chrome이 설치된 환경에서 `npm run verify:production`을 실행한다. 수동 검사는 롤백 상태에서도 동작하도록 최신 커밋 일치를 요구하지 않는다. 예약 감시와 외부 알림 발송은 설정하지 않았다.

### 장애 판단과 복구

| 증상 | 먼저 확인할 곳 | 대응 |
| --- | --- | --- |
| 빌드 중단 | [Vercel 배포 목록](https://vercel.com/gyeonggumuns-projects/information-processing-study/deployments)의 해당 커밋 빌드 로그 | 실패한 검사나 환경 설정을 수정하고 다시 배포한다. 기존 운영 화면이 정상인지 수동 확인한다. |
| 커밋 확인 시간 초과 | 배포 상태, 운영 도메인 연결, `VERCEL_GIT_COMMIT_SHA` 제공 여부 | 이전 배포 유지·빌드 지연·롤백 상태를 구분하고 대상 배포가 준비된 뒤 재검사한다. |
| 공개 화면 오류 또는 로그인 보호 실패 | 실패 경로, 운영 주소의 재현 여부와 직전 정상 배포 | 새 배포에서 발생한 장애라면 아래 롤백 절차를 따른다. |
| 화면은 정상이나 로그인·기록 저장 실패 | Google 로그인 설정, Supabase Auth·DB 로그 | 실제 계정으로 재현 범위를 확인한다. 프런트엔드 롤백은 DB 변경을 되돌리지 않는다. |

**운영 롤백 절차**

1. 발생 시각, 영향 경로, 실패한 커밋, 마지막 정상 커밋 및 Vercel 배포 링크를 기록한다. 변경 전 기준은 [a7e097b](https://github.com/gyeonggumun/information-processing-study/commit/a7e097b5ebe0017b4b90e1134d9cce74683fa53f)와 [해당 배포](https://vercel.com/gyeonggumuns-projects/information-processing-study/Dq7uAzLF3kL6Y9FEqcEWFDNqtmQr)다. 실제 복구 시점에는 최신 정상 배포를 다시 확인한다.
2. 운영 DB와 호환되는 정상 배포를 확인한 후 Vercel 프로젝트의 **Instant Rollback**에서 대상과 도메인을 검토하고 복구한다. Hobby에서는 직전 운영 배포로만 돌아갈 수 있다.
3. 수동 화면 검사와 장애가 발생했던 기능을 확인한다. 롤백 후에는 운영 도메인의 자동 연결이 꺼진다. 수정한 배포를 확인하고 **Promote to Production**으로 다시 연결한 뒤 운영 검사를 반복한다. [Vercel 롤백 공식 안내](https://vercel.com/docs/instant-rollback)를 참고한다.

### 운영 원칙

- 기능 브랜치의 Vercel Preview에서 빌드 결과와 화면을 확인한 뒤 `main`에 합친다. Preview에서는 테스트용 Supabase를 사용한다. 테스트 프로젝트가 준비되기 전에는 공개 화면 위주로 확인하고 운영 데이터 삭제·테스트 문의 등록은 피한다.
- 운영 반영 후 홈, 로그인, 정책 링크를 확인하고 정상 배포의 커밋과 Vercel 배포를 기록한다. 화면 장애 시 Vercel의 운영 롤백을 사용한다. DB 변경이 섞인 배포는 스키마 호환성을 함께 확인한다.
- 로그인 장애는 Google Audience와 Supabase Auth 로그, 저장 장애는 Supabase 로그와 운영 화면, 문의는 관리자 문의함에서 확인한다. 브라우저 로그나 장애 보고서에 인증 토큰과 개인정보를 남기지 않는다.
- Vercel과 Supabase의 사용량 화면, 일시 중지 관련 알림, 결제 알림을 운영 계정에서 확인한다. 상업 운영 전에는 호스팅 요금제 조건을 다시 확인한다.

## 5. 백업과 복구

### 합성 데이터 복구 연습

[첫 성공 기록](https://github.com/gyeonggumun/information-processing-study/actions/runs/50735581483)에서 가상 계정 3개와 9개 테이블을 검증했다. 암호화 백업은 4,390바이트로 0.036초가 걸렸고 복원과 데이터·권한 비교에 0.070초가 걸렸다. 소규모 합성 데이터의 측정값이며 운영 복구 시간을 예측하는 기준으로 사용하지 않는다.

[합성 데이터 백업 복구 시험](https://github.com/gyeonggumun/information-processing-study/actions/workflows/database-recovery.yml)에서 **Run workflow → main**으로 다시 실행할 수 있다. `main`과 `codex/**`에 DB 마이그레이션, 시험 스크립트 또는 해당 워크플로 변경을 푸시해도 실행된다. 운영 접속 정보, 예약 백업, 외부 보관소는 연결하지 않는다.

1. 임시 PostgreSQL 17의 로컬 소켓만 열고 `source`와 `recovered`를 만든다. 저장소의 마이그레이션에서 앱 테이블 정의와 역할 판정 함수를 가져온다. Auth는 축약한 시험 스키마를 쓰고 관리자 이메일은 가상 주소로 바꾼다.
2. 가상 사용자 3명을 생성하고 아래 9개 테이블의 데이터를 한 번의 `pg_dump`로 읽는다. 임시 공개 키로 [age](https://github.com/FiloSottile/age)에 바로 전달해 암호화한다. 평문 덤프는 디스크에 쓰지 않는다.
3. 복호화한 내용을 빈 시험 DB에 `pg_restore --single-transaction`으로 복원한다. 모든 행과 열을 원본과 비교하고 역할을 다시 계산한다. 세션과 무관한 테이블의 행이 섞이지 않았는지 확인한다.
4. 복원한 시험 계정 하나를 삭제해 연관 데이터 정리와 원본 분리를 검사한다. 백업 명령 실패 시 임시 파일 정리와 손상된 암호문 거부도 시험한다. 임시 DB·키·백업은 실행 종료 시 폐기하고 파일을 아티팩트로 올리지 않는다.

| 범위 | 시험 테이블 |
| --- | --- |
| 사용자와 Google 식별자 연결 | `auth.users`, `auth.identities` |
| 닉네임, 탈퇴 예약, 학습·문의 기록 | `public.profiles`, `public.practice_attempts`, `public.study_favorites`, `public.exam_summary_preferences`, `public.support_inquiries` |
| 권한과 최근 활동 | `private.account_app_roles`, `private.account_activity` |

이 시험은 미리 준비한 스키마에 데이터를 옮기는 과정을 다룬다. 실제 Google 로그인, 관리형 Auth 전체 스키마, RLS, Vault, Edge Functions, 자동 삭제 잡의 실행과 재등록은 별도 격리 환경에서 검증해야 한다. 다른 서비스의 테이블, 로그인 세션, 토큰 테이블과 Storage 파일은 연습 범위에서 제외한다.

### 운영 데이터 백업 전 확인

실제 운영용 백업은 아직 생성하지 않는다. 보관 위치·접근 권한·보존 주기·삭제 절차를 확정하고 복구 키를 백업과 별도로 관리한다. 시험용 임시 키는 운영 백업에 사용할 수 없다. 관리형 Auth와 앱 데이터의 연결, 삭제 이력, 스키마 버전을 함께 확인한다. 프로젝트 폴더나 OneDrive 동기화 경로에 덤프와 키를 저장하지 않는다.

1. Supabase Dashboard에서 현재 요금제, 사용 가능한 백업과 보존 기간을 확인한다. CLI 내보내기가 필요하면 보호된 저장소에 보관한다. 덤프는 GitHub나 공개 배포에 포함하지 않는다.
2. 접근이 제한된 별도 환경에서 복구한다. 스키마뿐 아니라 로그인 계정·학습 기록 연결, 즐겨찾기, 권한과 예약 작업도 확인한다. 실제 사용자의 자료가 필요하지 않은 복구 연습에는 합성 데이터를 사용한다.
3. 최근 정상 백업 시각, 복구 결과, 실제 소요 시간을 기록한다. 복구 과정에서 탈퇴·삭제된 계정이 되살아나지 않도록 복원 시점 이후에 확정된 삭제를 다시 반영한다.

## 6. 사용량과 예약 작업 점검

1. Vercel 팀의 **Usage**에서 최근 30일의 전송량과 요청 수를 확인한다. Supabase 조직의 **Usage**에서는 현재 주기의 DB 크기, 네트워크 전송량, Edge Functions 호출 수를 확인한다. 팀·조직 합계와 개별 프로젝트 수치를 구분하고, 운영 메일에서 한도·중지·결제 안내도 확인한다.
2. 운영 프로젝트의 Supabase SQL Editor에서 [읽기 전용 점검 SQL](../scripts/check-database-usage.sql)을 실행한다. 점검 시각과 집계 수치만 운영 기록에 남긴다.
3. 아래 기준으로 이상이 있는 항목을 확인한다. 자동 결제 변경이나 로그 삭제는 이 점검에 포함되지 않는다.

| 확인할 값 | 해석과 후속 조치 |
| --- | --- |
| `database_size`, `cron_history_size` | 현재 DB 크기와 그중 전체 예약 실행 이력 및 인덱스가 차지하는 용량이다. 대시보드의 주기 내 최대 사용량과 다를 수 있다. |
| `job_state`, `last_success` | 계정 정리 작업이 없으면 `missing`, 꺼졌으면 `disabled`, 최근 15분간 성공이 없으면 `stale`이다. Cron에서 등록 상태와 5분 주기를 확인한다. |
| `succeeded_24h`, `failed_24h` | 5분마다 실행하면 하루 약 288회다. 실패나 누락이 있으면 해당 시각의 Cron과 Edge Functions 로그를 함께 확인한다. 예약 실행 성공만으로 계정 처리 결과를 판단할 수 없다. |
| `responses_6h`, `http_errors_6h` | 최근 6시간 동안 pg_net에 남은 프로젝트 전체 응답과 오류 수다. 오류가 있거나 응답이 없으면 함수 호출 기록도 확인한다. |
| `succeeded_over_30d` | 계정 정리 작업에서 종료 후 30일이 지난 성공 기록 수다. 매일 정리 직후 0에 가까워지고 다음 실행 전까지 다시 늘어날 수 있다. |
| `retention_active`, `retention_schedule` | 로그 정리 작업이 활성화되어 있고 GMT 기준 `17 18 * * *`인지 확인한다. |
| `retention_last_success`, `retention_last_failure` | 첫 예약 시각 전에는 두 값이 비어 있다. 이후 최근 성공이 25시간 넘게 없거나 실패가 성공보다 최근이면 Cron 실행 이력을 확인한다. |

### 예약 작업 로그 보관

매일 한국 시간 오전 3시 17분에 `prune-study-cron-success-logs`가 실행된다. 동일 DB와 실행 계정의 `process-account-deletions` 및 로그 정리 작업 자체에서 종료 후 30일이 지난 성공 이력만 지운다. 실패와 진행 중인 기록은 유지한다. 삭제한 공간은 [PostgreSQL의 일반 VACUUM](https://www.postgresql.org/docs/17/sql-vacuum.html) 후 재사용할 수 있어 표시 용량이 즉시 줄지 않을 수 있다.

복구 시 [등록 SQL](../scripts/schedule-cron-log-retention.sql)은 **실행 즉시 대상 기록을 한 번 삭제**하므로 먼저 점검 SQL로 대상을 확인한다. 운영 DB에 이미 등록되어 있으면 재실행할 필요가 없다. 자동 정리를 중지하려면 Supabase Cron에서 `prune-study-cron-success-logs`만 비활성화한다.

요금제 기준은 [Vercel Hobby](https://vercel.com/docs/plans/hobby)와 [Supabase 요금제](https://supabase.com/pricing)에서 확인한다.

참고 자료 [Vercel 배포 환경](https://vercel.com/docs/deployments/environments) · [Vercel 롤백](https://vercel.com/docs/instant-rollback) · [Supabase 백업](https://supabase.com/docs/guides/platform/backups) · [Google OAuth 앱 브랜딩](https://support.google.com/cloud/answer/15549049)
