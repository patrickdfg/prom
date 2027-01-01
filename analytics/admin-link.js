// 구글 로그인한 계정의 서버 관리자 권한을 확인한 뒤 방문 통계 링크를 보여줍니다.
(() => {
  'use strict';
  const link = document.getElementById('promVisitorStats');
  if (!link || !window.PromGoogleSession) return;
  let lastToken = '';
  let requestId = 0;
  PromGoogleSession.subscribe(async session => {
    const token = session?.token || '';
    if (token === lastToken) return;
    lastToken = token;
    const current = ++requestId;
    link.hidden = true;
    if (!token) return;
    try {
      const response = await fetch('https://prom-visitors.egibynote105g.workers.dev/stats', {
        headers: { Authorization: 'Bearer ' + token },
        cache: 'no-store'
      });
      if (current === requestId && response.ok) link.hidden = false;
    } catch (_) {}
  });
})();
