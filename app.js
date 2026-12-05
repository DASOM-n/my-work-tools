// 활동 / 곡 / 앨범 페이지 렌더링 (데이터는 data.js)
// (function () { ... })(); 는 '즉시 실행 함수'. 변수들을 이 함수 안에 가둬서 다른 JS 파일과 이름이 겹치지 않게 한다.
// 파일 맨 끝의 })(); 에서 닫으면서 바로 실행!
(function () {
  // 'use strict' : 엄격 모드. 선언 안 한 변수를 쓰는 것 같은 실수를 오류로 알려 준다.
  'use strict';
  // const = 한 번 정하면 다시 대입할 수 없는 변수. data.js가 만들어 둔 window.TUKI_DATA(곡·앨범·활동 정보)를 D에 담는다.
  const D = window.TUKI_DATA;
  // document.body.dataset.page → <body data-page="..."> 의 값 (activity / song / album 중 하나).
  const page = document.body.dataset.page;
  // HTML의 <div id="app"> 를 찾아 둔다. 화면 내용은 전부 여기에 만들어 넣을 예정.
  const root = document.getElementById('app');
  // 데이터나 넣을 자리가 없으면 아무것도 안 하고 끝낸다 (오류 방지).
  if (!D || !root) return;

  /* ---------- 도우미 ---------- */
  // el() : HTML 요소를 만들어 주는 도우미 함수. 매번 createElement, setAttribute를 쓰면 너무 길어져서 한 번 만들어 둠.
  // 사용법: el('p', {class:'x', text:'안녕'}, 자식1, 자식2)  → <p class="x">안녕 ...</p>
  // ...kids 는 '나머지 매개변수'로, 세 번째 이후 인자를 전부 배열로 받는다.
  const el = (tag, props, ...kids) => {
    // createElement(tag) : 태그 이름(예: 'div')으로 새 요소를 메모리에 만든다. 아직 화면에는 안 붙은 상태.
    const e = document.createElement(tag);
    // Object.entries(객체) : 객체를 [키, 값] 쌍의 배열로 바꿔서 하나씩 처리할 수 있게 한다.
    Object.entries(props || {}).forEach(([k, v]) => {
      // class는 className으로, text는 textContent(글자로만 넣음 → HTML로 해석 안 해서 안전)로, 나머지는 setAttribute로 속성을 지정.
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
    });
    // kids.flat() : 배열 안의 배열을 한 겹 펴 주고, append로 자식으로 붙인다. 마지막에 만든 요소를 return.
    kids.flat().forEach(c => e.append(c));
    return e;
  };
  // 화살표 함수 (id) => 식 : 곡 id로 곡 정보를 찾는다. find()는 조건에 맞는 첫 번째 항목을 돌려준다.
  const songById = id => D.songs.find(s => s.id === id);
  const albumById = id => D.albums.find(a => a.id === id);
  // s && s.page !== false : 곡이 존재하고, page가 false가 아니면 true.
  // (data.js에서 page:false 로 적은 곡은 상세 페이지를 만들지 않음)
  const hasPage = s => s && s.page !== false;
  // 삼항 연산자 '조건 ? A : B' → 조건이 참이면 A, 아니면 B. 일본어·한국어 제목이 같으면 한 번만 보여 준다.
  const songTitle = s => (s.ja === s.ko ? s.ko : s.ja + ' - ' + s.ko);
  // o.img || 기본값 : img가 적혀 있으면 그걸 쓰고, 없으면 '제목에서 공백을 뺀 이름 + .png'.
  // replace(/\s+/g, '') 는 정규식으로 '공백 전부 지우기'.
  const imgFile = o => o.img || ((o.ko || o.title).replace(/\s+/g, '') + '.png');
  // encodeURIComponent : 주소에 넣어도 안전한 글자로 바꿔 준다 (한글·특수문자 때문에 주소가 깨지는 것 방지).
  const songHref = s => 'song.html?id=' + encodeURIComponent(s.id);
  const albumHref = a => 'album.html?id=' + encodeURIComponent(a.id);
  // URLSearchParams(location.search) : 주소창의 '?id=bansanka' 부분을 읽는 도구. params.get('id') 하면 'bansanka'.
  const params = new URLSearchParams(location.search);

  // 커버 이미지: images/ 에 파일이 있으면 표시, 없으면 점선 자리표시자
  // cover() : 커버 이미지 칸을 만든다. images 폴더에 파일이 있으면 사진이, 없으면 점선 자리표시자가 보인다.
  function cover(o) {
    const name = imgFile(o);
    const box = el('div', { class: 'ph cover' });
    // img를 만들고, 이미지 로드에 실패하면('error') img를 지워서 자리표시자만 남도록 이벤트 리스너를 등록한다 (바로 다음 줄).
    const img = el('img', { src: encodeURI('images/' + name), alt: (o.ko || o.title) + ' 표지', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', () => img.remove());
    // span(.ph-label)에 안내 글을 넣고 box에 img와 함께 붙인다. 줄바꿈 '\n'은 CSS의 white-space:pre-line 덕분에 실제 줄바꿈으로 보임.
    box.append(img, el('span', { class: 'ph-label', text: (o.ko || o.title) + '\n(images/' + name + ')' }));
    return box;
  }
  // 활동 페이지로 돌아가는 링크 만드는 함수.
  const back = () => el('p', { class: 'back' }, el('a', { href: 'activity.html', text: '← 활동으로 돌아가기' }));
  // document.title = 브라우저 탭에 보이는 제목을 JS로 바꾸는 방법.
  const setTitle = t => { document.title = t + ' | tuki.'; };
  // id에 맞는 곡/앨범이 없을 때 보여 줄 안내.
  const notFound = () => root.append(back(), el('p', { class: 'empty', text: '해당 항목을 찾을 수 없어요.' }));

  /* ---------- 활동: 타임라인 ---------- */
  // KIND : { 종류: [CSS클래스, 화면에 보일 글자] } 형태의 객체. event.kind 값으로 알맞은 태그 색과 글자를 고른다.
  const KIND = { concert: ['concert', '콘서트'], award: ['award', '수상'], show: ['show', '출연'] };
  // (D.events || []) : events가 없으면 빈 배열을 쓴다 → find()에서 오류가 안 난다.
  const eventById = id => (D.events || []).find(e => e.id === id);

  // 왼쪽 카드: 곡 / 앨범
  // songCard() : 타임라인 왼쪽에 들어가는 곡/앨범 카드를 만든다. t = 타임라인 항목, o = 곡 또는 앨범 데이터.
  function songCard(t, o) {
    // linked : 클릭해서 이동할 수 있는 카드인지. 앨범이거나 상세 페이지가 있는 곡이면 true.
    const linked = t.type === 'album' || hasPage(o);
    const href = t.type === 'album' ? albumHref(o) : songHref(o);
    // 태그(곡/앨범/외주곡)의 [CSS클래스, 글자] 정하기. 삼항 연산자를 두 번 겹쳐 썼다.
    const tag = t.type === 'album' ? ['alb', '앨범'] : (hasPage(o) ? ['music', '곡'] : ['outsrc', '외주곡']);
    const c = cover(o);
    // el()을 겹쳐서 HTML 구조를 코드로 그린다: div.card 안에 썸네일 링크 + 글 영역.
    return el('div', { class: 'card act' },
      linked ? el('a', { class: 'thumb', href, 'aria-label': (o.ko || o.title) + ' 페이지로 이동' }, c) : el('div', { class: 'thumb' }, c),
      el('div', { class: 'act-text' },
        el('span', { class: 'date', text: o.date }), ' ', el('span', { class: 'tag ' + tag[0], text: tag[1] }),
        el('p', { class: 'label', text: o.label }),
        el('h3', { text: t.type === 'album' ? o.title : songTitle(o) }),
        linked ? el('a', { class: 'more', href, text: '자세히 보기 →' }) : el('span', { class: 'note-small', text: '타임라인에만 기재' })));
  }

  // 오른쪽 카드: 콘서트 / 수상 / 출연 (별도 페이지 없음)
  // eventCard() : 오른쪽에 들어가는 콘서트/수상/출연 카드. 상세 페이지는 따로 없음.
  function eventCard(e) {
    const k = KIND[e.kind] || KIND.show;
    const body = el('div', { class: 'act-text' },
      el('span', { class: 'date', text: e.date }), ' ', el('span', { class: 'tag ' + k[0], text: k[1] }),
      el('h3', { text: e.title }));
    // if (e.sub) : sub(부제목)이 있을 때만 줄을 추가한다. (없는 데이터는 건너뛰는 패턴)
    if (e.sub) body.append(el('p', { class: 'label', text: e.sub }));
    // (e.desc || []).forEach : 설명 문단들을 하나씩 <p>로 만든다.
    (e.desc || []).forEach(x => body.append(el('p', { class: 'ev-p', text: x })));
    // 날짜/장소 목록(schedule)이 있는 이벤트만 <ul><li> 목록으로 표시. map()은 배열 각 칸을 변환해서 새 배열을 만드는 함수.
    if (e.schedule && e.schedule.length) {
      body.append(el('p', { class: 'ev-h', text: '날짜 / 장소' }), el('ul', { class: 'ev-sched' }, e.schedule.map(x => el('li', { text: x }))));
    }
    // <details><summary> : 클릭하면 접히고 펴지는 HTML 기본 태그. JS 없이도 동작한다.
    if (e.comment && e.comment.length) {
      body.append(el('details', { class: 'ev-comment' }, el('summary', { text: 'tuki. 코멘트' }), e.comment.map(x => el('p', { text: x }))));
    }
    return el('div', { class: 'card ev ' + k[0] }, el('div', { class: 'thumb' }, cover(e)), body);
  }

  // renderActivity() : 활동 타임라인 전체를 그리는 함수.
  function renderActivity() {
    // 곡·앨범은 선 왼쪽, 콘서트·수상·출연은 선 오른쪽. 순서대로 놓되 빈 칸이면 같은 줄에 나란히 배치
    // rows : 한 줄(왼쪽 카드 + 오른쪽 카드)씩 모아 둘 배열.
    const rows = [];
    // data.js의 timeline 배열 순서대로 하나씩 처리.
    D.timeline.forEach(t => {
      // isEv : 이번 항목이 콘서트/수상/출연(event)인지 여부.
      const isEv = t.type === 'event';
      // type에 따라 알맞은 데이터를 찾는다: event → eventById, album → albumById, 그 외 → songById (삼항 연산자 중첩).
      const o = isEv ? eventById(t.id) : (t.type === 'album' ? albumById(t.id) : songById(t.id));
      // 데이터를 못 찾으면 이 항목만 건너뛴다. (forEach 안의 return은 다음 항목으로 넘어가는 효과)
      if (!o) return;
      const card = isEv ? eventCard(o) : songCard(t, o);
      // side : 이벤트는 오른쪽('r'), 곡/앨범은 왼쪽('l').
      const side = isEv ? 'r' : 'l';
      // 마지막 줄의 그쪽 칸이 비어 있으면 같은 줄에 넣고, 이미 차 있으면 새 줄을 만든다 → 곡(왼쪽)과 이벤트(오른쪽)가 나란히 놓인다.
      let row = rows[rows.length - 1];
      // '20' + o.date.slice(0, 2) : 날짜 '23. 09. 13.' 에서 앞 두 글자 '23'만 잘라 '2023'을 만든다 (연도 구분 제목용).
      if (!row || row[side]) { row = { year: '20' + o.date.slice(0, 2) }; rows.push(row); }
      row[side] = card;
    });
    // ul.timeline.split : CSS(.timeline.split)가 가운데 세로선을 그려 주는 목록.
    const ul = el('ul', { class: 'timeline split' });
    // year : 직전 줄의 연도를 기억해 두었다가, 연도가 바뀔 때만 연도 제목(li.year)을 넣는다.
    let year = '';
    rows.forEach(r => {
      if (r.year !== year) { year = r.year; ul.append(el('li', { class: 'year' }, el('span', { text: year }))); }
      ul.append(el('li', { class: 'trow' },
        el('div', { class: 'cell l' }, r.l || []),
        el('div', { class: 'cell r' }, r.r || [])));
    });
    // 마지막으로 맨 위 제목줄('곡·앨범' / '콘서트·수상·출연')과 타임라인을 #app 안에 붙이면 화면에 나타난다.
    root.append(
      el('div', { class: 'tl-head' }, el('span', { text: '곡 · 앨범' }), el('span', { text: '콘서트 · 수상 · 출연' })),
      ul);
  }

  /* ---------- 곡 페이지 ---------- */
  // renderSong() : 곡 상세 페이지를 그리는 함수.
  function renderSong() {
    // 주소의 ?id= 값으로 곡을 찾는다.
    const s = songById(params.get('id'));
    // 곡이 없거나 page:false면 '찾을 수 없어요'를 보여 주고 함수를 끝낸다 (return notFound()).
    if (!hasPage(s)) return notFound();
    setTitle(s.ko);
    root.append(back(),
      el('h1', { class: 'page-title', text: songTitle(s) }),
      el('p', { class: 'sub', text: s.label + ' - ' + s.date }));

    // 수록 앨범 링크
    // 이 곡이 들어 있는 앨범 찾기. includes()는 배열 안에 그 값이 있는지 true/false로 알려 준다.
    const alb = D.albums.find(a => a.tracks.includes(s.id));
    if (alb) root.append(el('p', { class: 'inalbum' }, '수록 앨범: ', el('a', { href: albumHref(alb), text: alb.label + ' ' + alb.title })));

    // 곡 정보
    root.append(el('h2', { text: '곡 정보' }));
    // 곡 정보 문단들(info 배열)을 <p>로 바꿔서 박스에 넣는다. 정보가 없으면 바로 아래 else에서 '입력 예정' 안내.
    if (s.info && s.info.length) root.append(el('div', { class: 'info-box' }, s.info.map(t => el('p', { class: 'info-p', text: t }))));
    else root.append(el('p', { class: 'empty', text: '(곡 정보 입력 예정)' }));

    // tuki. 코멘트 (comment 항목이 있는 곡에만 표시: 문자열 또는 문장 배열)
    // && 를 이용한 확인: comment가 있고 길이가 0이 아닐 때만 코멘트 칸을 만든다.
    if (s.comment && s.comment.length) {
      // Array.isArray() : 배열인지 검사. comment가 문자열 하나일 수도, 배열일 수도 있어서 둘 다 처리하려고 함.
      const paras = Array.isArray(s.comment) ? s.comment : [s.comment];
      root.append(el('h2', { text: 'tuki. 코멘트' }),
        el('blockquote', { class: 'tuki-comment' }, paras.map(t => el('p', { text: t }))));
    }

    // 유튜브
    root.append(el('h2', { text: '뮤직비디오' }));
    if (s.yt) {
      root.append(
        // iframe : 다른 사이트(유튜브) 화면을 내 페이지 안에 끼워 넣는 태그. 영상 id만 있으면
        // 'https://www.youtube.com/embed/영상id' 주소로 영상을 넣을 수 있다. (loading:'lazy' = 화면에 가까워질 때 불러옴)
        el('div', { class: 'video' }, el('iframe', {
          src: 'https://www.youtube.com/embed/' + s.yt, title: s.ko + ' 영상', loading: 'lazy', allowfullscreen: '',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        })),
        el('p', { class: 'yt-link' }, el('a', { href: 'https://www.youtube.com/watch?v=' + s.yt, target: '_blank', rel: 'noopener', text: '유튜브에서 보기 ↗' })));
    } else root.append(el('p', { class: 'empty', text: '(영상 연결 예정)' }));

    // 가사 (접었다 펴기 + 줄 종류별 보기)
    // 가사 영역. 가사가 없으면 '입력 예정' 안내, 있으면 아래 else에서 만든다.
    root.append(el('h2', { text: '가사' }));
    if (!s.lyrics || !s.lyrics.length) { root.append(el('p', { class: 'empty', text: '(가사 입력 예정)' })); }
    else {
      const wrap = el('div', { class: 'lyrics-body' });
      // [CSS클래스 끝부분, 체크박스 옆 글자] 쌍의 배열. 일본어 / 발음 / 뜻 세 가지.
      const kinds = [['ja', '일본어 가사'], ['pron', '한국어 발음'], ['ko', '뜻']];
      const ctrl = el('div', { class: 'lyric-ctrl' });
      // forEach(([k, name]) => ...) : 쌍을 k와 name으로 바로 꺼내 쓰는 '구조 분해' 문법.
      kinds.forEach(([k, name]) => {
        const cb = el('input', { type: 'checkbox', checked: '' });
        // 체크 상태가 바뀔 때마다 classList.toggle('hide-' + k, !cb.checked) 실행.
        // 체크를 끄면 'hide-pron' 같은 클래스가 붙고, CSS(.lyrics-body.hide-pron .l-pron{display:none})가 그 줄을 숨긴다.
        // JS는 클래스만 붙였다 떼고, 실제로 숨기는 건 CSS가 한다 (역할 분담).
        cb.addEventListener('change', () => wrap.classList.toggle('hide-' + k, !cb.checked));
        ctrl.append(el('label', {}, cb, ' ' + name));
      });
      // 가사 한 연(stanza)은 [일본어, 발음, 뜻] 배열. st[0], st[1], st[2]로 꺼낸다. filter()로 비어 있는 줄은 빼고 <p>로 만든다.
      s.lyrics.forEach(st => wrap.append(el('div', { class: 'stanza' },
        [['l-ja', st[0]], ['l-pron', st[1]], ['l-ko', st[2]]].filter(r => r[1]).map(r => el('p', { class: r[0], text: r[1] })))));
      root.append(el('details', { class: 'lyrics' }, el('summary', { text: '가사 펼치기 / 접기' }), ctrl, wrap));
    }
  }

  /* ---------- 앨범 페이지 ---------- */
  // trackCell() : 트랙 리스트 표의 (번호 칸, 곡명 칸) 한 쌍을 만든다.
  function trackCell(t, n) {
    const num = el('td', { class: 'no', text: t === undefined ? '' : String(n) });
    let name;
    if (t === undefined || t === null) name = el('td');
    // typeof t === 'string' : 문자열이면 곡 id(→ 링크), 객체면 { title } 형태의 보너스 트랙(→ 링크 없는 글자).
    else if (typeof t === 'string') {
      const s = songById(t);
      name = el('td', {}, hasPage(s) ? el('a', { href: songHref(s), text: s.ja === s.ko ? s.ko : s.ja + '(' + s.ko + ')' }) : (s ? s.ko : t));
    } else name = el('td', { text: t.title });
    return [num, name];
  }
  // renderAlbum() : 앨범 상세 페이지를 그리는 함수.
  function renderAlbum() {
    const a = albumById(params.get('id'));
    if (!a) return notFound();
    setTitle(a.title);
    root.append(back(),
      el('h1', { class: 'page-title', text: a.label + ' ' + a.title }),
      el('p', { class: 'sub', text: a.date }));

    // 앨범 표지(cover)와 소개 글(intro 배열을 <p>로 변환)을 나란히 둔다.
    const head = el('section', { class: 'album-head' }, cover(a), el('div', { class: 'intro' }, a.intro.map(t => el('p', { text: t }))));
    root.append(head, el('h2', { text: '트랙 리스트' }));

    const table = el('table', { class: 'tracks-table' });
    table.append(el('thead', {}, el('tr', {}, ['트랙', '곡명', '트랙', '곡명'].map(h => el('th', { text: h })))));
    const tb = el('tbody');
    // rows() : 곡 목록을 2개씩 한 줄에 넣는다 (i += 2). 표 한 줄 = 트랙/곡명 두 쌍.
    const rows = (list, start) => {
      for (let i = 0; i < list.length; i += 2) {
        const tr = el('tr');
        // trackCell(곡, 트랙번호) : start + i 로 번호를 이어서 계산한다.
        trackCell(list[i], start + i).forEach(c => tr.append(c));
        // i + 1 < list.length ? ... : undefined → 곡 수가 홀수면 마지막 오른쪽 칸을 빈 칸(undefined)으로 둔다.
        trackCell(i + 1 < list.length ? list[i + 1] : undefined, start + i + 1).forEach(c => tr.append(c));
        tb.append(tr);
      }
    };
    rows(a.tracks, 1);
    // 보너스 트랙이 있으면 '보너스 트랙' 제목 줄(colspan 4)을 넣고 이어서 표시.
    if (a.bonus && a.bonus.length) {
      tb.append(el('tr', { class: 'bonus' }, el('th', { colspan: '4', text: '보너스 트랙' })));   // 한 줄 전체(colspan)
      rows(a.bonus, a.tracks.length + 1);
    }
    table.append(tb);
    root.append(table);
    if (a.bonus && a.bonus.length) root.append(el('p', { class: 'note-small', text: '※ 보너스 트랙은 곡 페이지가 없습니다.' }));
  }

  // { 키: 함수 } 객체에서 page 값('activity' 등)에 맞는 함수를 골라 실행한다. 해당하는 게 없으면 아무것도 안 하는 빈 함수 () => {}.
  // 맨 끝의 () 가 '실행'. if/switch 대신 객체를 쓴 방식이라고 한다.
  ({ activity: renderActivity, song: renderSong, album: renderAlbum }[page] || (() => {}))();
// 맨 위 (function () { 를 닫고 바로 실행!
})();
