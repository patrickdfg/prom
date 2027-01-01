// PROM 방문자 수를 날짜별로 영구 저장하고 관리자에게만 통계를 제공하는 서버입니다.
const SITE_ORIGIN = 'https://patrickdfg.github.io';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const cors = {
  'Access-Control-Allow-Origin': SITE_ORIGIN,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Vary': 'Origin',
  'Cache-Control': 'no-store'
};
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' }
});
const dayAt = offset => new Date(Date.now() + (9 * 60 + offset * 24 * 60) * 60000).toISOString().slice(0, 10);
async function adminEmail(token) {
  const response = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', {
    headers: { Authorization: 'Bearer ' + token, 'Cache-Control': 'no-store' }
  });
  if (!response.ok) return '';
  const data = await response.json();
  return String(data.user?.emailAddress || '').toLowerCase();
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.headers.get('Origin') !== SITE_ORIGIN) return json({ error: '허용되지 않은 사이트입니다.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (url.pathname === '/visit' && request.method === 'POST') {
      const input = await request.json().catch(() => null);
      const visitorId = String(input?.visitorId || '');
      if (!UUID.test(visitorId)) return json({ error: '올바르지 않은 방문자 식별자입니다.' }, 400);
      const day = dayAt(0);
      await env.DB.batch([
        env.DB.prepare('INSERT INTO visitors(visitor_id, first_day, last_day) VALUES (?, ?, ?) ON CONFLICT(visitor_id) DO UPDATE SET last_day = excluded.last_day').bind(visitorId, day, day),
        env.DB.prepare('INSERT OR IGNORE INTO visits_daily(day, visitor_id) VALUES (?, ?)').bind(day, visitorId)
      ]);
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === '/stats' && request.method === 'GET') {
      const auth = request.headers.get('Authorization') || '';
      if (!/^Bearer\s+\S+$/.test(auth)) return json({ error: '구글 로그인이 필요합니다.' }, 401);
      const email = await adminEmail(auth.replace(/^Bearer\s+/,''));
      if (!email || !env.ADMIN_EMAIL || email !== env.ADMIN_EMAIL.toLowerCase())
        return json({ error: '통계 조회 권한이 없는 구글 계정입니다.' }, 403);
      const rows = await env.DB.batch([
        env.DB.prepare('SELECT COUNT(*) AS total FROM visitors'),
        env.DB.prepare('SELECT day, COUNT(*) AS visitors FROM visits_daily GROUP BY day ORDER BY day DESC'),
        env.DB.prepare('SELECT COUNT(DISTINCT visitor_id) AS total FROM visits_daily WHERE day >= ?').bind(dayAt(-6)),
        env.DB.prepare('SELECT COUNT(DISTINCT visitor_id) AS total FROM visits_daily WHERE day >= ?').bind(dayAt(-29))
      ]);
      return json({
        total: Number(rows[0].results[0]?.total || 0),
        unique7: Number(rows[2].results[0]?.total || 0),
        unique30: Number(rows[3].results[0]?.total || 0),
        daily: rows[1].results.map(r => ({ day: r.day, visitors: Number(r.visitors) })),
        updated: new Date().toISOString()
      });
    }
    return json({ error: '찾을 수 없습니다.' }, 404);
  }
};
