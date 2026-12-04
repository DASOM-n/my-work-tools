// 활동 / 곡 / 앨범 페이지 렌더링 (데이터는 data.js)
(function () {
  'use strict';
  const D = window.TUKI_DATA;
  const page = document.body.dataset.page;
  const root = document.getElementById('app');
  if (!D || !root) return;

  /* ---------- 도우미 ---------- */
  const el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
    });
    kids.flat().forEach(c => e.append(c));
    return e;
  };
  const songById = id => D.songs.find(s => s.id === id);
  const albumById = id => D.albums.find(a => a.id === id);
  const hasPage = s => s && s.page !== false;
  const songTitle = s => (s.ja === s.ko ? s.ko : s.ja + ' - ' + s.ko);
  const imgFile = o => o.img || ((o.ko || o.title).replace(/\s+/g, '') + '.png');
  const songHref = s => 'song.html?id=' + encodeURIComponent(s.id);
  const albumHref = a => 'album.html?id=' + encodeURIComponent(a.id);
  const params = new URLSearchParams(location.search);

  // 커버 이미지: images/ 에 파일이 있으면 표시, 없으면 점선 자리표시자
  function cover(o) {
    const name = imgFile(o);
    const box = el('div', { class: 'ph cover' });
    const img = el('img', { src: encodeURI('images/' + name), alt: (o.ko || o.title) + ' 표지', loading: 'lazy', decoding: 'async' });
    img.addEventListener('error', () => img.remove());
    box.append(img, el('span', { class: 'ph-label', text: (o.ko || o.title) + '\n(images/' + name + ')' }));
    return box;
  }
  const back = () => el('p', { class: 'back' }, el('a', { href: 'activity.html', text: '← 활동으로 돌아가기' }));
  const setTitle = t => { document.title = t + ' | tuki.'; };
  const notFound = () => root.append(back(), el('p', { class: 'empty', text: '해당 항목을 찾을 수 없어요.' }));

  /* ---------- 활동: 타임라인 ---------- */
  const KIND = { concert: ['concert', '콘서트'], award: ['award', '수상'], show: ['show', '출연'] };
  const eventById = id => (D.events || []).find(e => e.id === id);

  // 왼쪽 카드: 곡 / 앨범
  function songCard(t, o) {
    const linked = t.type === 'album' || hasPage(o);
    const href = t.type === 'album' ? albumHref(o) : songHref(o);
    const tag = t.type === 'album' ? ['alb', '앨범'] : (hasPage(o) ? ['music', '곡'] : ['outsrc', '외주곡']);
    const c = cover(o);
    return el('div', { class: 'card act' },
      linked ? el('a', { class: 'thumb', href, 'aria-label': (o.ko || o.title) + ' 페이지로 이동' }, c) : el('div', { class: 'thumb' }, c),
      el('div', { class: 'act-text' },
        el('span', { class: 'date', text: o.date }), ' ', el('span', { class: 'tag ' + tag[0], text: tag[1] }),
        el('p', { class: 'label', text: o.label }),
        el('h3', { text: t.type === 'album' ? o.title : songTitle(o) }),
        linked ? el('a', { class: 'more', href, text: '자세히 보기 →' }) : el('span', { class: 'note-small', text: '타임라인에만 기재' })));
  }

  // 오른쪽 카드: 콘서트 / 수상 / 출연 (별도 페이지 없음)
  function eventCard(e) {
    const k = KIND[e.kind] || KIND.show;
    const body = el('div', { class: 'act-text' },
      el('span', { class: 'date', text: e.date }), ' ', el('span', { class: 'tag ' + k[0], text: k[1] }),
      el('h3', { text: e.title }));
    if (e.sub) body.append(el('p', { class: 'label', text: e.sub }));
    (e.desc || []).forEach(x => body.append(el('p', { class: 'ev-p', text: x })));
    if (e.schedule && e.schedule.length) {
      body.append(el('p', { class: 'ev-h', text: '날짜 / 장소' }), el('ul', { class: 'ev-sched' }, e.schedule.map(x => el('li', { text: x }))));
    }
    if (e.comment && e.comment.length) {
      body.append(el('details', { class: 'ev-comment' }, el('summary', { text: 'tuki. 코멘트' }), e.comment.map(x => el('p', { text: x }))));
    }
    return el('div', { class: 'card ev ' + k[0] }, el('div', { class: 'thumb' }, cover(e)), body);
  }

  function renderActivity() {
    // 곡·앨범은 선 왼쪽, 콘서트·수상·출연은 선 오른쪽. 순서대로 놓되 빈 칸이면 같은 줄에 나란히 배치
    const rows = [];
    D.timeline.forEach(t => {
      const isEv = t.type === 'event';
      const o = isEv ? eventById(t.id) : (t.type === 'album' ? albumById(t.id) : songById(t.id));
      if (!o) return;
      const card = isEv ? eventCard(o) : songCard(t, o);
      const side = isEv ? 'r' : 'l';
      let row = rows[rows.length - 1];
      if (!row || row[side]) { row = { year: '20' + o.date.slice(0, 2) }; rows.push(row); }
      row[side] = card;
    });
    const ul = el('ul', { class: 'timeline split' });
    let year = '';
    rows.forEach(r => {
      if (r.year !== year) { year = r.year; ul.append(el('li', { class: 'year' }, el('span', { text: year }))); }
      ul.append(el('li', { class: 'trow' },
        el('div', { class: 'cell l' }, r.l || []),
        el('div', { class: 'cell r' }, r.r || [])));
    });
    root.append(
      el('div', { class: 'tl-head' }, el('span', { text: '곡 · 앨범' }), el('span', { text: '콘서트 · 수상 · 출연' })),
      ul);
  }

  /* ---------- 곡 페이지 ---------- */
  function renderSong() {
    const s = songById(params.get('id'));
    if (!hasPage(s)) return notFound();
    setTitle(s.ko);
    root.append(back(),
      el('h1', { class: 'page-title', text: songTitle(s) }),
      el('p', { class: 'sub', text: s.label + ' - ' + s.date }));

    // 수록 앨범 링크
    const alb = D.albums.find(a => a.tracks.includes(s.id));
    if (alb) root.append(el('p', { class: 'inalbum' }, '수록 앨범: ', el('a', { href: albumHref(alb), text: alb.label + ' ' + alb.title })));

    // 곡 정보
    root.append(el('h2', { text: '곡 정보' }));
    if (s.info && s.info.length) root.append(el('div', { class: 'info-box' }, s.info.map(t => el('p', { class: 'info-p', text: t }))));
    else root.append(el('p', { class: 'empty', text: '(곡 정보 입력 예정)' }));

    // tuki. 코멘트 (comment 항목이 있는 곡에만 표시: 문자열 또는 문장 배열)
    if (s.comment && s.comment.length) {
      const paras = Array.isArray(s.comment) ? s.comment : [s.comment];
      root.append(el('h2', { text: 'tuki. 코멘트' }),
        el('blockquote', { class: 'tuki-comment' }, paras.map(t => el('p', { text: t }))));
    }

    // 유튜브
    root.append(el('h2', { text: '뮤직비디오' }));
    if (s.yt) {
      root.append(
        el('div', { class: 'video' }, el('iframe', {
          src: 'https://www.youtube.com/embed/' + s.yt, title: s.ko + ' 영상', loading: 'lazy', allowfullscreen: '',
          allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        })),
        el('p', { class: 'yt-link' }, el('a', { href: 'https://www.youtube.com/watch?v=' + s.yt, target: '_blank', rel: 'noopener', text: '유튜브에서 보기 ↗' })));
    } else root.append(el('p', { class: 'empty', text: '(영상 연결 예정)' }));

    // 가사 (접었다 펴기 + 줄 종류별 보기)
    root.append(el('h2', { text: '가사' }));
    if (!s.lyrics || !s.lyrics.length) { root.append(el('p', { class: 'empty', text: '(가사 입력 예정)' })); }
    else {
      const wrap = el('div', { class: 'lyrics-body' });
      const kinds = [['ja', '일본어 가사'], ['pron', '한국어 발음'], ['ko', '뜻']];
      const ctrl = el('div', { class: 'lyric-ctrl' });
      kinds.forEach(([k, name]) => {
        const cb = el('input', { type: 'checkbox', checked: '' });
        cb.addEventListener('change', () => wrap.classList.toggle('hide-' + k, !cb.checked));
        ctrl.append(el('label', {}, cb, ' ' + name));
      });
      s.lyrics.forEach(st => wrap.append(el('div', { class: 'stanza' },
        [['l-ja', st[0]], ['l-pron', st[1]], ['l-ko', st[2]]].filter(r => r[1]).map(r => el('p', { class: r[0], text: r[1] })))));
      root.append(el('details', { class: 'lyrics' }, el('summary', { text: '가사 펼치기 / 접기' }), ctrl, wrap));
    }
  }

  /* ---------- 앨범 페이지 ---------- */
  function trackCell(t, n) {
    const num = el('td', { class: 'no', text: t === undefined ? '' : String(n) });
    let name;
    if (t === undefined || t === null) name = el('td');
    else if (typeof t === 'string') {
      const s = songById(t);
      name = el('td', {}, hasPage(s) ? el('a', { href: songHref(s), text: s.ja === s.ko ? s.ko : s.ja + '(' + s.ko + ')' }) : (s ? s.ko : t));
    } else name = el('td', { text: t.title });
    return [num, name];
  }
  function renderAlbum() {
    const a = albumById(params.get('id'));
    if (!a) return notFound();
    setTitle(a.title);
    root.append(back(),
      el('h1', { class: 'page-title', text: a.label + ' ' + a.title }),
      el('p', { class: 'sub', text: a.date }));

    const head = el('section', { class: 'album-head' }, cover(a), el('div', { class: 'intro' }, a.intro.map(t => el('p', { text: t }))));
    root.append(head, el('h2', { text: '트랙 리스트' }));

    const table = el('table', { class: 'tracks-table' });
    table.append(el('thead', {}, el('tr', {}, ['트랙', '곡명', '트랙', '곡명'].map(h => el('th', { text: h })))));
    const tb = el('tbody');
    const rows = (list, start) => {
      for (let i = 0; i < list.length; i += 2) {
        const tr = el('tr');
        trackCell(list[i], start + i).forEach(c => tr.append(c));
        trackCell(i + 1 < list.length ? list[i + 1] : undefined, start + i + 1).forEach(c => tr.append(c));
        tb.append(tr);
      }
    };
    rows(a.tracks, 1);
    if (a.bonus && a.bonus.length) {
      tb.append(el('tr', { class: 'bonus' }, el('th', { colspan: '4', text: '보너스 트랙' })));   // 한 줄 전체(colspan)
      rows(a.bonus, a.tracks.length + 1);
    }
    table.append(tb);
    root.append(table);
    if (a.bonus && a.bonus.length) root.append(el('p', { class: 'note-small', text: '※ 보너스 트랙은 곡 페이지가 없습니다.' }));
  }

  ({ activity: renderActivity, song: renderSong, album: renderAlbum }[page] || (() => {}))();
})();
