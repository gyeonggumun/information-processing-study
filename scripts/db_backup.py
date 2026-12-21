"""Export only the study service's data. No password or private key arguments."""

import os
from datetime import datetime, timezone
from pathlib import Path
import re
import subprocess
import tempfile
import uuid


ROOT = Path(__file__).resolve().parents[1]
TABLES = (
    'auth.users', 'auth.identities', 'public.profiles', 'public.practice_attempts',
    'public.study_favorites', 'public.exam_summary_preferences', 'public.support_inquiries',
    'private.account_app_roles', 'private.account_activity',
)


def validate_destination(directory):
    directory = directory.resolve(strict=True)
    excluded = [ROOT, *(Path(value).resolve() for key, value in os.environ.items()
                        if key.lower().startswith('onedrive') and value)]
    if not directory.is_dir() or any(directory.is_relative_to(p) for p in excluded):
        raise ValueError('프로젝트와 OneDrive 밖의 전용 폴더를 사용하세요.')
    if any(p.lower().startswith('onedrive') for p in directory.parts):
        raise ValueError('OneDrive 경로에는 저장하지 않습니다.')
    if os.name == 'posix' and directory.stat().st_mode & 0o077:
        raise ValueError('백업 디렉터리 권한을 700으로 제한하세요.')
    return directory


def export_data(directory, recipient, env):
    directory = validate_destination(directory)
    if not re.fullmatch(r'age1[a-z0-9]{58}', recipient):
        raise ValueError('age-keygen으로 만든 age1 공개 수신 키를 지정하세요.')
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    target = directory / f'study-{stamp}-{uuid.uuid4().hex[:8]}.dump.age'
    cmd = ['pg_dump', '--no-password', '--format=custom', '--data-only', '--strict-names',
           '--no-owner', '--no-acl', '--no-large-objects', '--lock-wait-timeout=15s',
           *(f'--table={table}' for table in TABLES)]
    # Plaintext goes only through the pipe. A failed dump must never look complete.
    with tempfile.NamedTemporaryFile(dir=directory, suffix='.dump.partial', delete=False) as out:
        partial = Path(out.name)
    try:
        with partial.open('wb') as out, subprocess.Popen(
            cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=env
        ) as dump:
            try:
                encrypted = subprocess.run(
                    ['age', '--encrypt', '--recipient', recipient], stdin=dump.stdout, stdout=out,
                    stderr=subprocess.DEVNULL, env={k: v for k, v in env.items() if not k.upper().startswith('PG')},
                )
            finally:
                dump.stdout.close()
            if dump.wait() != 0:
                raise RuntimeError('pg_dump 실패. 연결, 인증서, 테이블 권한 및 클라이언트 버전을 확인하세요.')
            if encrypted.returncode != 0 or out.tell() == 0:
                raise RuntimeError('age 암호화 실패. 공개 키와 저장 공간을 확인하세요.')
            out.flush()
            os.fsync(out.fileno())
        partial.replace(target)
        return target
    finally:
        partial.unlink(missing_ok=True)
