// 방명록
//  - API_URL 이 비어 있으면: 이 브라우저(localStorage)에만 저장 (혼자 테스트용)
//  - API_URL 에 Apps Script 웹 앱 주소를 넣으면: 구글 시트에 저장되어 모든 방문자가 같은 방명록을 봄
(function () {
  'use strict';
  // API_URL : 구글 Apps Script 웹 앱 주소. 구글 시트에 글을 저장하고 불러오는 '작은 서버' 역할이다.
  // 비워 두면 내 브라우저(localStorage)에만 저장되고, 채우면 모든 방문자가 같은 방명록을 본다.
  const API_URL = 'https://script.google.com/macros/s/AKfycbzGpHGNMpTIg6AVxNlVe1DuhAm6Uv-dKN5WB-aAJ8xSeYJOQa0xW_96D5G99AZTMFdrNQ/exec';                    // ← 여기에 Apps Script "웹 앱 URL"을 붙여넣기 (https://script.google.com/macros/s/…/exec)
  // KEY : localStorage에 저장할 때 쓰는 이름표(키).
  const KEY = 'tuki_guestbook';
  // MAX : 혼자 쓰는 모드에서 최대로 보관할 글 개수.
  const MAX = 200;
  const REFRESH_MS = 30000;              // 공유 모드: 30초마다 새 글 확인
  // HTML에서 board(포스트잇 자리)와 form(입력 양식)을 찾아 둔다.
  const board = document.getElementById('board');
  const form = document.getElementById('gbForm');
  // 이 파일이 방명록 페이지가 아닌 곳에서 불려도 오류가 나지 않게 하는 안전장치.
  if (!board || !form) return;

  // 정규표현식(정규식) : 글자 패턴 검사 도구. .test(주소)가 true/false를 돌려준다. 주소가 구글 Apps Script 형식인지 확인.
  const URL_OK = /^https:\/\/script\.google(usercontent)?\.com\/macros\/s\/[\w-]+\/exec$/.test(API_URL.trim());
  // !!값 : 값을 true/false로 바꾸는 방법. API_URL이 비어 있지 않으면 true → 공유 모드.
  const shared = !!API_URL.trim();
  // let = 나중에 바꿀 수 있는 변수. 방명록 글 목록(배열)을 담는다.
  let list = [];

  // say() : 화면에 안내 문구를 보여 주는 도우미. innerHTML = ''로 비우고 <p>를 하나 만들어 넣는다.
  const say = text => { board.innerHTML = ''; const p = document.createElement('p'); p.className = 'empty'; p.textContent = text; board.append(p); };

  // render() : list 배열을 포스트잇 카드로 만들어 화면에 그린다.
  function render() {
    // list.length가 0이면(글이 없으면) 안내 문구만 보여 주고 끝낸다.
    if (!list.length) { say('아직 메시지가 없어요. 첫 번째 응원을 남겨보세요!'); return; }
    // createDocumentFragment : 메모리 안의 임시 상자. 카드를 여기에 다 모았다가 한 번에 붙이면 화면이 덜 깜빡이고 빠르다.
    const frag = document.createDocumentFragment();
    list.forEach(m => {
      const note = document.createElement('div');
      note.className = 'note';
      if (!shared) {                                   // 삭제는 혼자 쓰는 모드에서만 (공유 모드는 시트에서 행 삭제)
        // 삭제 버튼은 '혼자 쓰는 모드'에서만 만든다 (공유 모드에서는 방문자가 남의 글을 지우면 안 되니까).
        const del = document.createElement('button');
        del.className = 'del'; del.type = 'button'; del.textContent = '×';
        del.title = '삭제'; del.setAttribute('aria-label', '메시지 삭제'); del.dataset.id = m.id;
        note.append(del);
      }
      // innerHTML 대신 textContent를 써야 누가 <script> 같은 걸 입력해도 코드로 실행되지 않는다 (XSS 보안).
      const p = document.createElement('p'); p.textContent = m.msg;      // textContent: XSS 방지
      const b = document.createElement('b'); b.textContent = '- ' + m.name;
      note.append(p, b);
      frag.append(note);
    });
    // replaceChildren(frag) : 기존 내용을 모두 지우고 새 카드들로 교체.
    board.replaceChildren(frag);
  }

  /* ---------- 공유 모드: 구글 시트 ---------- */
  // async function : 안에서 await(기다리기)를 쓸 수 있는 함수. 서버 응답처럼 시간이 걸리는 일을 순서대로 처리할 때 쓴다.
  // first = 맨 처음 불러오는 때인지 여부.
  async function fetchList(first) {
    if (first) say('방명록을 불러오는 중…');
    // 주소 형식이 틀리면 서버 요청을 하지 않고 안내만 보여 준다.
    if (!URL_OK) { say('API_URL 주소 형식이 올바르지 않아요. script.js 의 API_URL 을 확인해주세요. (현재 값: ' + API_URL + ')  주소는 https://script.google.com/macros/s/…/exec 로 끝나야 해요.'); return; }
    // try { ... } catch (e) { ... } : try 안에서 오류가 나면 프로그램이 멈추지 않고 catch로 넘어가서 처리한다.
    try {
      // fetch(주소) : 서버에 요청을 보낸다 (기본은 GET). cache:'no-store' = 저장된 옛날 데이터 말고 항상 최신 데이터.
      const res = await fetch(API_URL, { cache: 'no-store' });
      // res.json() : 응답을 JSON(자바스크립트 객체)으로 바꾼다. 이것도 시간이 걸려서 await.
      const data = await res.json();
      // 서버가 {ok:true ...} 형태로 답하지 않으면 일부러 오류를 던져(throw) catch로 보낸다.
      if (!data.ok) throw new Error('bad response');
      // 서버가 준 글 목록으로 list를 바꾸고 화면을 다시 그린다.
      list = data.items;
      render();
    // 실패했을 때: 콘솔에 오류를 남기고, 처음이거나 보여 줄 글이 없으면 화면에 안내 문구를 띄운다.
    } catch (e) {
      console.error('방명록 불러오기 실패:', e);
      if (first || !list.length) say('방명록을 불러오지 못했어요. [' + (e && e.message ? e.message : e) + ']  → 웹 앱 URL을 새 탭에서 열어 {"ok":true…} 가 보이는지, 배포의 "액세스 권한"이 "모든 사용자"인지 확인해주세요.');
    }
  }
  // send() : 새 글을 서버로 보낸다 (POST 방식).
  async function send(name, msg) {
    // text/plain 으로 보내면 브라우저가 사전 확인(CORS preflight)을 하지 않아 Apps Script 가 그대로 받음
    // mode:'no-cors' : 서버 응답은 읽을 수 없지만 보내는 건 가능하다. JSON.stringify() : 객체를 문자열로 바꿔 보낸다.
    await fetch(API_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name, msg }) });
  }

  /* ---------- 혼자 쓰는 모드: localStorage ---------- */
  // load() : localStorage에서 저장된 글을 꺼낸다. JSON.parse = 문자열 → 객체. 오류가 나거나 배열이 아니면 빈 배열 [] 로.
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  // save() : list를 문자열로 바꿔 localStorage에 저장 (JSON.stringify).
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} };

  // 버튼을 찾아 둔다. 전송 중에 비활성화/글자 바꾸기에 쓴다.
  const btn = form.querySelector('button[type="submit"]');
  // 'submit' 이벤트 : 폼의 보내기 버튼을 눌렀을 때 실행된다. async라서 안에서 await 사용 가능.
  form.addEventListener('submit', async e => {
    // e.preventDefault() : 폼이 원래 하려는 동작(페이지 새로고침)을 막는다. 대신 JS로 처리!
    e.preventDefault();
    // form.gbName.value : form 안의 id가 gbName인 입력칸의 값. trim()은 앞뒤 공백을 지운다.
    const name = form.gbName.value.trim();
    const msg = form.gbMsg.value.trim();
    // 이름이나 내용이 비어 있으면 아무 일도 안 하고 끝낸다.
    if (!name || !msg) return;
    if (shared && !URL_OK) { alert('API_URL 주소 형식이 올바르지 않아요.\n현재 값: ' + API_URL); return; }
    // 공유 모드인데 주소 형식이 틀렸다면 경고창(alert)을 띄우고 중단.
    if (shared) {
      btn.disabled = true; btn.textContent = '붙이는 중…';
      // btn.disabled = true : 전송 중에 버튼을 눌러도 반응하지 않게 해서 중복 전송을 막는다.
      try {
        // await send(...) : 전송이 끝날 때까지 기다렸다가 다음 줄로.
        await send(name, msg);
        // form.reset() : 입력칸을 비운다.
        form.reset();
        // unshift : 배열 맨 앞에 추가 → 최신 글이 맨 위로 온다. 서버 응답을 기다리지 않고 먼저 화면에 보여 준다.
        list.unshift({ name, msg }); render();         // 바로 보이게 먼저 표시
        // setTimeout(함수, 1500) : 1.5초 뒤에 실행. 시트에 저장될 시간을 주고 실제 내용으로 다시 불러온다.
        setTimeout(() => fetchList(false), 1500);      // 그 뒤 시트의 실제 내용으로 갱신
      } catch (err) { console.error('방명록 전송 실패:', err); alert('전송에 실패했어요. [' + (err && err.message ? err.message : err) + ']' + (URL_OK ? '' : '\nAPI_URL 주소 형식을 확인해주세요.')); }
      btn.disabled = false; btn.textContent = '붙이기';
    // 혼자 쓰는 모드(localStorage): 서버 없이 내 브라우저에만 저장.
    } else {
      // 글마다 겹치지 않는 id 만들기: 현재 시각(Date.now()) + 무작위 문자 4개.
      list.unshift({ id: Date.now() + Math.random().toString(36).slice(2, 6), name, msg });
      // slice(0, MAX) : 앞에서부터 MAX개만 남긴다 (오래된 글 정리).
      list = list.slice(0, MAX);
      save(); form.reset(); render();
    }
  });

  // 공유 모드면 서버에서 처음 한 번 불러오고, 주기적으로 새 글을 확인한다.
  if (shared) {
    fetchList(true);
    // setInterval(함수, 시간) : 일정 시간마다 반복 실행. document.hidden은 탭이 가려져 있는 상태라서 그땐 요청을 쉬어 낭비를 줄인다.
    setInterval(() => { if (!document.hidden) fetchList(false); }, REFRESH_MS);
  } else {
    // 이벤트 위임 : 삭제 버튼마다 따로 리스너를 달지 않고 부모(board) 하나에만 단다.
    // e.target.closest('.del')로 '눌린 곳이 삭제 버튼 안인지' 알아낸다. 나중에 새로 생긴 버튼에도 그대로 동작한다.
    board.addEventListener('click', e => {
      const b = e.target.closest('.del');
      if (!b) return;
      list = list.filter(m => String(m.id) !== b.dataset.id);
      // filter() : 조건에 맞는 것만 남겨 새 배열을 만든다 → 지운 글만 빼고 남긴다.
      save(); render();
    });
    // 'storage' 이벤트 : 다른 탭에서 저장 내용이 바뀌면 이 탭에서도 발생 → 화면을 갱신해서 탭끼리 동기화.
    window.addEventListener('storage', e => { if (e.key === KEY) { list = load(); render(); } });
    // 예전 데이터에 id가 없으면 'old0' 같은 임시 id를 붙여 준다. { ...m, id } 는 '스프레드 문법'(m을 복사하고 id를 추가).
    list = load().map((m, i) => m.id ? m : { ...m, id: 'old' + i });
    render();
  }
})();
