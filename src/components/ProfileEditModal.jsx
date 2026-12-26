import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import NicknameForm from './NicknameForm';

export default function ProfileEditModal({ email, nickname, onCheckAvailability, onSave, onDeleteAccount, onClose }) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const dialogRef = useRef(null);
  const pending = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  const saveNickname = async (value) => {
    pending.current = true;
    setIsSaving(true);
    try { return await onSave(value); }
    finally { pending.current = false; setIsSaving(false); }
  };

  const startDeleteConfirmation = () => {
    setDeletePhrase('');
    setDeleteError('');
    setConfirmingDelete(true);
  };

  const handleDelete = async () => {
    if (pending.current || deletePhrase !== '탈퇴') return;
    pending.current = true;
    setIsDeleting(true);
    setDeleteError('');
    try {
      const { error } = await onDeleteAccount();
      if (error) throw error;
    } catch {
      setDeletePhrase('');
      setDeleteError('탈퇴 예약 결과를 확인하지 못했습니다. 로그인 상태와 네트워크를 확인한 뒤 다시 시도해 주세요.');
    } finally {
      pending.current = false;
      setIsDeleting(false);
    }
  };

  return (
    <dialog ref={dialogRef} className="profile-modal" aria-labelledby="profile-modal-title"
      closedby={confirmingDelete ? 'closerequest' : 'any'} onCancel={event => {
        event.preventDefault();
        if (pending.current) return;
        if (confirmingDelete) setConfirmingDelete(false);
        else onClose();
      }}>
        {!confirmingDelete && <button type="button" className="profile-modal-close" onClick={onClose} disabled={isSaving} aria-label="프로필 편집 닫기"><X size={18} /></button>}
        <p className="eyebrow">PROFILE</p>
        <h2 id="profile-modal-title">{confirmingDelete ? '회원 탈퇴 확인' : '프로필 편집'}</h2>
        {confirmingDelete && (
          <div className="profile-delete-confirm">
            <p>탈퇴를 신청하면 즉시 로그아웃됩니다. 7일 동안 로그인하지 않으면 계정과 저장된 즐겨찾기, 풀이 기록, 통계가 영구 삭제됩니다.</p>
            <p className="profile-delete-recovery">7일 이내에 Google 계정으로 다시 로그인하면 탈퇴 예약이 취소되고 기존 데이터로 정상 활동할 수 있습니다.</p>
            <label htmlFor="delete-confirm-phrase">계속하려면 <strong>탈퇴</strong>를 입력하세요.</label>
            <input id="delete-confirm-phrase" value={deletePhrase} disabled={isDeleting} onChange={(event) => setDeletePhrase(event.target.value)} autoComplete="off" autoFocus />
            {deleteError && <p className="profile-delete-error" role="alert">{deleteError}</p>}
            <div className="profile-delete-actions">
              <button type="button" className="secondary-button" disabled={isDeleting} onClick={() => setConfirmingDelete(false)}>취소</button>
              <button type="button" className="danger-button" disabled={deletePhrase !== '탈퇴' || isDeleting} onClick={handleDelete}>{isDeleting ? '탈퇴 예약 중…' : '7일 후 영구 삭제 예약'}</button>
            </div>
          </div>
        )}
          <div hidden={confirmingDelete}>
            <p className="profile-modal-description">가입할 때 사용한 이메일은 확인만 가능하며, 닉네임은 중복 확인 후 변경할 수 있습니다.</p>
            <p className="profile-modal-description">90일 동안 사이트에 접속하지 않으면 계정과 학습 데이터가 자동 삭제됩니다. 기존 계정은 정책 적용일부터 90일을 계산합니다.</p>
            <label className="profile-readonly-field" htmlFor="profile-email">이메일</label>
            <input id="profile-email" className="profile-readonly-input" type="email" value={email ?? ''} readOnly aria-readonly="true" />
            <NicknameForm initialNickname={nickname} onCheckAvailability={onCheckAvailability} onSave={saveNickname} onCancel={onClose} />
            <div className="profile-account-section">
              <h3>비밀번호 변경</h3>
              <p>Google 계정으로 로그인하므로 비밀번호는 Google에서 관리됩니다. 이 사이트에서는 비밀번호를 직접 변경할 수 없습니다.</p>
              <a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer">Google 계정 보안 설정</a>
            </div>
            <div className="profile-danger-zone">
              <div><h3>회원 탈퇴</h3><p>7일 유예 기간 후 계정과 학습 데이터가 영구 삭제됩니다.</p></div>
              <button type="button" className="danger-button" onClick={startDeleteConfirmation} disabled={isSaving}>회원 탈퇴</button>
            </div>
          </div>
    </dialog>
  );
}
