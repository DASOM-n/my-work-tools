// 방명록
//  - API_URL 이 비어 있으면: 이 브라우저(localStorage)에만 저장 (혼자 테스트용)
//  - API_URL 에 Apps Script 웹 앱 주소를 넣으면: 구글 시트에 저장되어 모든 방문자가 같은 방명록을 봄
(function () {
  'use strict';
  const API_URL = 'https://script.google.com/macros/s/AKfycbzGpHGNMpTIg6AVxNlVe1DuhAm6Uv-dKN5WB-aAJ8xSeYJOQa0xW_96D5G99AZTMFdrNQ/exec';                    // ← 여기에 Apps Script "웹 앱 URL"을 붙여넣기 (https://script.google.com/macros/s/…/exec)
  const KEY = 'tuki_guestbook';
  const MAX = 200;
  const REFRESH_MS = 30000;              // 공유 모드: 30초마다 새 글 확인
  const board = document.getElementById('board');
  const form = document.getElementById('gbForm');
  if (!board || !form) return;

  const URL_OK = /^https:\/\/script\.google(usercontent)?\.com\/macros\/s\/[\w-]+\/exec$/.test(API_URL.trim());
  const shared = !!API_URL.trim();
  let list = [];

  const say = text => { board.innerHTML = ''; const p = document.createElement('p'); p.className = 'empty'; p.textContent = text; board.append(p); };

  function render() {
    if (!list.length) { say('아직 메시지가 없어요. 첫 번째 응원을 남겨보세요!'); return; }
    const frag = document.createDocumentFragment();
    list.forEach(m => {
      const note = document.createElement('div');
      note.className = 'note';
      if (!shared) {                                   // 삭제는 혼자 쓰는 모드에서만 (공유 모드는 시트에서 행 삭제)
        const del = document.createElement('button');
        del.className = 'del'; del.type = 'button'; del.textContent = '×';
        del.title = '삭제'; del.setAttribute('aria-label', '메시지 삭제'); del.dataset.id = m.id;
        note.append(del);
      }
      const p = document.createElement('p'); p.textContent = m.msg;      // textContent: XSS 방지
      const b = document.createElement('b'); b.textContent = '- ' + m.name;
      note.append(p, b);
      frag.append(note);
    });
    board.replaceChildren(frag);
  }

  /* ---------- 공유 모드: 구글 시트 ---------- */
  async function fetchList(first) {
    if (first) say('방명록을 불러오는 중…');
    if (!URL_OK) { say('API_URL 주소 형식이 올바르지 않아요. script.js 의 API_URL 을 확인해주세요. (현재 값: ' + API_URL + ')  주소는 https://script.google.com/macros/s/…/exec 로 끝나야 해요.'); return; }
    try {
      const res = await fetch(API_URL, { cache: 'no-store' });
      const data = await res.json();
      if (!data.ok) throw new Error('bad response');
      list = data.items;
      render();
    } catch (e) {
      console.error('방명록 불러오기 실패:', e);
      if (first || !list.length) say('방명록을 불러오지 못했어요. [' + (e && e.message ? e.message : e) + ']  → 웹 앱 URL을 새 탭에서 열어 {"ok":true…} 가 보이는지, 배포의 "액세스 권한"이 "모든 사용자"인지 확인해주세요.');
    }
  }
  async function send(name, msg) {
    // text/plain 으로 보내면 브라우저가 사전 확인(CORS preflight)을 하지 않아 Apps Script 가 그대로 받음
    await fetch(API_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name, msg }) });
  }

  /* ---------- 혼자 쓰는 모드: localStorage ---------- */
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} };

  const btn = form.querySelector('button[type="submit"]');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = form.gbName.value.trim();
    const msg = form.gbMsg.value.trim();
    if (!name || !msg) return;
    if (shared && !URL_OK) { alert('API_URL 주소 형식이 올바르지 않아요.\n현재 값: ' + API_URL); return; }
    if (shared) {
      btn.disabled = true; btn.textContent = '붙이는 중…';
      try {
        await send(name, msg);
        form.reset();
        list.unshift({ name, msg }); render();         // 바로 보이게 먼저 표시
        setTimeout(() => fetchList(false), 1500);      // 그 뒤 시트의 실제 내용으로 갱신
      } catch (err) { console.error('방명록 전송 실패:', err); alert('전송에 실패했어요. [' + (err && err.message ? err.message : err) + ']' + (URL_OK ? '' : '\nAPI_URL 주소 형식을 확인해주세요.')); }
      btn.disabled = false; btn.textContent = '붙이기';
    } else {
      list.unshift({ id: Date.now() + Math.random().toString(36).slice(2, 6), name, msg });
      list = list.slice(0, MAX);
      save(); form.reset(); render();
    }
  });

  if (shared) {
    fetchList(true);
    setInterval(() => { if (!document.hidden) fetchList(false); }, REFRESH_MS);
  } else {
    board.addEventListener('click', e => {
      const b = e.target.closest('.del');
      if (!b) return;
      list = list.filter(m => String(m.id) !== b.dataset.id);
      save(); render();
    });
    window.addEventListener('storage', e => { if (e.key === KEY) { list = load(); render(); } });
    list = load().map((m, i) => m.id ? m : { ...m, id: 'old' + i });
    render();
  }
})();
