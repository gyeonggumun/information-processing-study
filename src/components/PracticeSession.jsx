// 백그라운드 재조회가 실패해도 답안, 해설, 저장 재시도용 ID를 가진 패널은 유지한다.
export default function PracticeSession({ error, isFetching, loading, refresh, children }) {
  return <>
    {error && <div className="save-error" role={isFetching ? 'status' : 'alert'}>
      {isFetching ? '풀이 기록을 다시 불러오는 중입니다.' : error}
      <button type="button" className="row-action" onClick={refresh} disabled={isFetching}>다시 불러오기</button>
    </div>}
    {loading
      ? !error && <p role="status">풀이 기록을 확인하고 있습니다.</p>
      : <fieldset className="practice-session" disabled={Boolean(error)}>{children}</fieldset>}
  </>;
}
