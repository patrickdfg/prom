// PROM 방문 시 날짜별 순방문자를 서버에 익명으로 기록합니다.
(() => {
  'use strict';
  const key = 'prom-visitor-id-v1';
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  let id = '';
  try {
    id = localStorage.getItem(key) || '';
    if (!pattern.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(key, id);
    }
  } catch (_) {
    id = crypto.randomUUID();
  }
  fetch('https://prom-visitors.egibynote105g.workers.dev/visit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId: id }),
    credentials: 'omit',
    keepalive: true
  }).catch(() => {});
})();
