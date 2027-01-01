// 관리자 인증 후 누적·최근 7일·30일·날짜별 방문자를 표시하고 CSV를 저장합니다.
(() => {
  'use strict';
  const API = 'https://prom-visitors.egibynote105g.workers.dev/stats';
  const $ = id => document.getElementById(id);
  const fmt = n => new Intl.NumberFormat('ko-KR').format(n);
  const kstDay = offset => new Date(Date.now() + (9 + offset * 24) * 3600000).toISOString().slice(0, 10);
  let data = null, period = '7', lastToken = null, requestId = 0;
  const show = (text, error = false) => { $('status').textContent = text; $('status').style.color = error ? '#ffb7b7' : '#9cdef0'; };
  const fullRows = () => {
    if (!data?.daily?.length) return [];
    const index = new Map(data.daily.map(x => [x.day, x.visitors]));
    const oldest = data.daily[data.daily.length - 1].day;
    const rows = [];
    for (let n = 0, day = kstDay(0); day >= oldest && n < 20000; n++, day = kstDay(-n))
      rows.push({ day, visitors: index.get(day) || 0 });
    return rows;
  };
  function render() {
    if (!data) return;
    $('report').hidden = false;
    $('total').textContent = fmt(data.total);
    $('seven').textContent = fmt(data.unique7);
    $('thirty').textContent = fmt(data.unique30);
    document.querySelectorAll('[data-days]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.days === period)));
    const rows = fullRows().filter((_, i) => period === 'all' || i < Number(period));
    $('days').replaceChildren();
    for (const r of rows) {
      const tr = document.createElement('tr'), d = document.createElement('td'), n = document.createElement('td');
      d.textContent = r.day; n.textContent = fmt(r.visitors);
      tr.append(d, n); $('days').append(tr);
    }
    $('empty').hidden = rows.length > 0;
  }
  document.querySelectorAll('[data-days]').forEach(b => b.addEventListener('click', () => {
    period = b.dataset.days;
    render();
  }));
  $('csv').onclick = () => {
    if (!data) return;
    const lines = ['날짜,방문자 수', ...fullRows().map(r => r.day + ',' + r.visitors)];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = 'PROM_방문자_날짜별.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  PromGoogleSession.subscribe(async session => {
    const token = session?.token || '';
    if (token === lastToken) return;
    lastToken = token;
    const seq = ++requestId;
    data = null; $('report').hidden = true;
    if (!token) {
      show('PROM 첫 화면에서 관리자 구글 계정으로 로그인한 뒤 다시 방문해 주세요.', true);
      return;
    }
    show('방문 통계를 불러오고 있습니다.');
    try {
      const response = await fetch(API, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      const json = await response.json();
      if (seq !== requestId) return;
      if (!response.ok) throw Error(json.error || '방문 통계를 불러오지 못했습니다.');
      data = json;
      render();
      show('관리자 인증 완료 · 날짜별 기록을 표시했습니다.');
    } catch (e) {
      if (seq === requestId) show(e.message, true);
    }
  });
})();
