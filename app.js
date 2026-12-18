/* =========================================================
   BRX OP2 롤링페이퍼 - 동작 코드 (순수 JavaScript, 라이브러리 없음)
   수정은 template/ 폴더에서만! dist/ 는 build.py 가 매번 새로 만듭니다.
   목차
     0. 설정          1. 도우미          2. 선물 종류 정의(여기에 추가!)
     3. 선물 그림     5. 선물 더미 배치
     6. 말풍선        7. 열기/닫기       8. 목록 보기
     9. 눈 / 징글벨   10. 시작(데이터 불러오기)
   ========================================================= */
'use strict';

/* ---------- 0. 설정 ---------- */
const CONFIG = {
  DATA_URL: 'data.json',
  AUTO_CLOSE_MS: 12000,   // 말풍선 자동 닫힘 시간 (12000 = 12초)
  MAX_PILE_W: 480,        // 선물 더미 최대 가로폭(px) — 화면 가로 전체를 채움
  HIT: 48,                // 선물 터치 영역(px). 44 이상이어야 함
  TITLE: 'BRX OP2에서 함께 하는 동안,',            // 큰 제목 (build.py 의 SITE_TITLE 이 우선)
  TAB_TITLE: 'BRX OP2 롤링페이퍼',                 // 브라우저 탭 이름
  GREETING: '{name}님, 정말 감사했습니다🎄',        // 인사 문구 ({name} 자리에 받는 사람 이름)
  GREETING_NONAME: '정말 감사했습니다🎄',
  LIVE_TIMEOUT_MS: 15000,  // 구글 시트에서 최신 메시지를 기다리는 최대 시간 (넘으면 빌드 때 저장된 메시지를 보여 줌)
  SANTA_SAYS: ['메리 크리스마스', '2027년도 파이팅', 'OP2에서 기다릴게용'],   // 산타를 누르면 이 중 하나가 랜덤으로 나와요
  INTRO_MS: 3000,          // 입장 인트로(트리 인사) 최소 시간
  SANTA_FIRST_MS: 4000,   // 산타가 처음 나타나기까지 (4초)
  SANTA_EVERY_MS: 30000   // 그 뒤 평균 간격 (30초)
};
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. 도우미 ---------- */
const $ = (id) => document.getElementById(id);
/* 같은 글자(시드)면 항상 같은 난수가 나오는 함수 → 새로고침해도 같은 배치 */
function rng(seed) {
  let s = 0;
  for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* ---------- 2. 선물 종류 정의 (여기에 추가!) ----------
   k   : 그림 종류 (img/ 폴더의 g1~g9)      hue : 색 바꾸기(도, 0=원래 색)
   bub : 말풍선 색 (red/green/pink 는 그림, cream/yellow/tan 은 단색)   acc : 빛 색
   SHOW_EYES_GIFT 를 true 로 하면 눈 달린 선물(g1e)도 섞여 나옵니다. */
const IMG = 'img/';
const GIFT = {   /* 그림별 정보: asp=가로/세로 비율, hs=높이 배율, cut=뚜껑 경계(위에서 몇 %), hy=터치 중심(위에서 몇 %) */
  g1:  { asp: .882, hs: 1,    cut: .391, hy: .62 },
  g1e: { asp: .882, hs: 1,    cut: .391, hy: .62 },
  g2:  { asp: .881, hs: 1,    cut: .390, hy: .62 },
  g3:  { asp: .885, hs: 1,    cut: .391, hy: .62 },
  g4:  { asp: .604, hs: 1.28, cut: .340, hy: .60 },
  g5:  { asp: 1.306, hs: .74, cut: .469, hy: .62 },
  g6:  { asp: .635, hs: 1.34, cut: .299, hy: .60 },
  g7:  { asp: .794, hs: 1.12, cut: .265, hy: .60 },
  g8:  { asp: .859, hs: 1,    cut: .413, hy: .62 },
  g9:  { asp: .965, hs: .98,  cut: .389, hy: .62 },
  p1:  { asp: .390, hs: 1.75, cut: .238, hy: .60 },   /* 파스텔 모음 (납작·키다리·작은 것 등 비율이 다양) */
  p3:  { asp: .884, hs: .8,   cut: .461, hy: .62 },
  p4:  { asp: .833, hs: 1,    cut: .451, hy: .62 },
  p5:  { asp: 1.345, hs: .78, cut: .453, hy: .62 },
  p7:  { asp: 1.236, hs: .85, cut: .267, hy: .62 }
};
const SHOW_EYES_GIFT = false;
const TYPES = [
  { k: 'g1', hue: 0,   bub: 'red',    acc: '#e0584a' },
  { k: 'g2', hue: 0,   bub: 'cream',  acc: '#f0c878' },
  { k: 'g3', hue: 0,   bub: 'yellow', acc: '#f4be4e' },
  { k: 'g4', hue: 0,   bub: 'green',  acc: '#5aa96c' },
  { k: 'g2', hue: -28, bub: 'pink',   acc: '#ee8fa5' },
  { k: 'g1', hue: 175, bub: 'green',  acc: '#5fb0c8' },
  { k: 'g3', hue: 200, bub: 'tan',    acc: '#7fb0d8' },
  { k: 'g4', hue: 150, bub: 'pink',   acc: '#a07bd0' },
  { k: 'g5', hue: 0,   bub: 'green',  acc: '#5aa96c' },
  { k: 'g6', hue: 0,   bub: 'yellow', acc: '#f4be4e' },
  { k: 'g7', hue: 0,   bub: 'cream',  acc: '#7fb0d8' },
  { k: 'g8', hue: 0,   bub: 'cream',  acc: '#e9c27a' },
  { k: 'g9', hue: 0,   bub: 'tan',    acc: '#7fa8c8' },
  { k: 'g5', hue: 190, bub: 'red',    acc: '#d98ba0' },
  { k: 'g8', hue: -40, bub: 'pink',   acc: '#ee8fa5' },
  { k: 'p1', hue: 0, bub: 'cream',  acc: '#8fa6d6' },
  { k: 'p3', hue: 0, bub: 'red',    acc: '#f08f7f' },
  { k: 'p4', hue: 0, bub: 'cream',  acc: '#e8d6a8' },
  { k: 'p5', hue: 0, bub: 'pink',   acc: '#f0a58f' },
  { k: 'p7', hue: 0, bub: 'yellow', acc: '#8fb5cf' }
];
if (SHOW_EYES_GIFT) TYPES.push({ k: 'g1e', hue: 0, bub: 'red', acc: '#e0584a' });

/* ---------- 3. 선물 그림 (몸통 + 뚜껑 두 장을 겹침) ----------
   열린 선물(open=true)은 뚜껑이 비스듬히 벗겨지고 위로 빛이 나옵니다. */
function giftHTML(t, open) {
  const g = GIFT[t.k], f = t.hue ? ` style="filter:hue-rotate(${t.hue}deg)"` : '';
  return `<div class="gimg${open ? ' is-open' : ''}" style="--cut:${g.cut * 100}%"${f}>` +
    `<i class="rays"></i><img class="gb" src="${IMG}${t.k}-body.webp" alt="" draggable="false">` +
    `<img class="gl" src="${IMG}${t.k}-lid.webp" alt="" draggable="false"></div>`;
}

/* ---------- 5. 선물 더미 배치 ----------
   종류/크기/기울기는 "수신자 이름 + 메시지 번호"로 정하므로 새로고침해도 똑같아요. */
let STATE = { name: '', msgs: [], pts: [], W: 340 };
const OPEN = new Set();   // 지금 열려 있는 선물
const EVER = new Set();   // 한 번이라도 열어 본 선물 (진행 표시용)
const BUB = {};           // 선물 번호 → 말풍선 요소
const TIMER = {};         // 선물 번호 → 자동 닫힘 타이머
const PENDING = {};       // 열리는 중인 선물 (애니메이션 건너뛰기용)
let zTop = 10;

/* 선물 배치: 화면 가로 전체에 "빈 곳을 골라 채우는" 방식으로 흩어 놓음
   - 크기를 다양하게 정하고, 큰 것부터 놓아요. 후보 위치 여러 곳 중 이웃과 가장 멀리 떨어진 곳을 골라서 고르게 퍼져요.
   - 터치 영역(정사각형)은 서로 겹치지 않아요. 그림끼리는 적당히 겹칠 수 있어요.
   - 같은 이름이면 새로고침해도 똑같이 배치돼요. */
function computeLayout(n, name, W, baseH) {
  if (n <= 0) return { pts: [], height: 110 };
  const needBase = CONFIG.HIT + 2, M = 32;
  const lo = n > 20 ? 46 : 50, hi = n > 20 ? 108 : 132;
  const items = [];
  /* 선물이 적으면 크기를 키워서 바닥이 휑하지 않게 (많아질수록 1배로 돌아감) */
  const meanSz = (lo + hi) / 2 * .8, FILL_H = baseH || 340;
  const grow = Math.max(.55, Math.min(1.8, Math.sqrt(((W - 2 * M) * FILL_H * .58) / (Math.max(n, 11) * Math.pow(meanSz * .85, 2)))));
  for (let id = 0; id < n; id++) {
    const R = rng(name + ':' + id);
    const size = R();   /* 임시: 순위를 매긴 뒤 아래에서 실제 크기로 바꿈 */
    items.push({ i: id, size, sx: +(.82 + R() * .4).toFixed(2), rot: ((R() - .5) * 12).toFixed(1), R });
  }
  /* 크기는 '순위'로 정해서 사람(메시지 수)이 달라도 큰 것/작은 것의 비율이 똑같게 */
  items.slice().sort((a, b) => a.size - b.size || a.i - b.i).forEach((it, rank) => {
    const q = (rank + .5) / n;
    it.size = Math.round((lo + Math.pow(q, 1.35) * (hi - lo)) * grow);
  });
  /* 종류는 "섞은 카드 더미"처럼 돌려 써서 같은 모양이 연달아 나오지 않게 */
  const Rs = rng(name + ':types'), order = TYPES.map((_, k) => k);
  for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(Rs() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; }
  items.forEach((it) => { it.type = order[it.i % order.length]; });
  items.forEach((it) => { const g = GIFT[TYPES[it.type].k]; it.ew = Math.min(it.size * g.hs, 155 * grow) * g.asp * it.sx; });
  const byBig = items.slice().sort((a, b) => b.size - a.size || a.i - b.i);
  const avg = items.reduce((a, b) => a + b.size, 0) / n;
  const yTop = Math.min(46, Math.round(FILL_H * .16)), yBot = Math.min(26, Math.round(FILL_H * .07));
  let H = Math.max(baseH || (grow > 1.05 ? FILL_H : 190), n * Math.pow(avg * .5, 2) / (W - 2 * M) + yTop + yBot);
  const fixedH = !!baseH;   /* 화면에 맞춰야 하면: 높이를 늘리기 전에 터치 칸을 조금씩 줄여서(50→44→40) 먼저 시도 */
  for (let attempt = 0; attempt < 60; attempt++, H += (fixedH && attempt < 22 ? 0 : 14)) {
    const need = attempt < 8 || !fixedH ? needBase : attempt < 15 ? needBase - 6 : needBase - 10;
    const RP = rng(name + ':place' + attempt), placed = []; let ok = true;
    for (let k = 0; k < byBig.length && ok; k++) {
      const it = byBig[k], cands = [];
      if (k < 2) cands.push([W / 2 + (k ? 1 : -1) * (it.ew / 2 + 20) + (RP() - .5) * 8, yTop + 6 + RP() * 8]);   // 가장 큰 둘은 트리 밑동 양옆에 놓아 줄기가 가운데로 살짝 보이게 (완전히 가리지 않음)
      else for (let c = 0; c < 36; c++) {
        const x = M + RP() * (W - 2 * M), y = yTop + RP() * (H - yTop - yBot);
        if (y < yTop + 60 && Math.abs(x - W / 2) < it.ew / 2 + 22) continue;   // 나무 기둥 앞은 비워 둠
        cands.push([x, y]);
      }
      let best = null, bs = -1;
      for (const [x, y] of cands) {
        let valid = true, sc = 1e9;
        for (const q of placed) {
          const dx = Math.abs(x - q.cx), dy = Math.abs(y - q.cy);
          if (dx < need && dy < need) { valid = false; break; }
          sc = Math.min(sc, Math.hypot(dx, dy * 1.25) / ((it.size + q.size) / 2));
        }
        if (valid && sc > bs) { bs = sc; best = [x, y]; }
      }
      if (!best) { ok = false; break; }
      placed.push({ i: it.i, size: it.size, cx: best[0], cy: best[1] });
    }
    if (ok) {
      const pos = {}; placed.forEach((q) => { pos[q.i] = q; });
      const pts = items.map((it) => ({ i: it.i, size: it.size, sx: it.sx, rot: it.rot, type: it.type, cx: pos[it.i].cx, cy: pos[it.i].cy }));
      return { pts, height: H, grow };
    }
  }
  /* (거의 일어나지 않음) 자리를 못 찾으면 한 줄로 쌓아서라도 보여 줌 */
  const pts = items.map((it, k) => ({ i: it.i, size: it.size, sx: it.sx, rot: it.rot, type: it.type, cx: M + (k % 6) * ((W - 2 * M) / 5), cy: yTop + Math.floor(k / 6) * 60 }));
  return { pts, height: yTop + Math.ceil(n / 6) * 60 + yBot };
}

/* 선물 1개의 위치/모양을 화면에 그림 */
function renderGift(i) {
  const p = STATE.pts[i], pile = $('pile');
  let w = document.getElementById('g' + i);
  const isNew = !w;
  if (isNew) { w = document.createElement('div'); w.id = 'g' + i; pile.appendChild(w); }
  const t = TYPES[p.type], isOpen = OPEN.has(i);
  w.className = 'gwrap' + (isOpen ? ' open' : '');
  const g = GIFT[t.k], gh = Math.min(p.size * g.hs, 155 * (STATE.grow || 1), STATE.maxGh || 999), gw = gh * g.asp * p.sx;
  w.style.cssText = `width:${gw.toFixed(1)}px;height:${gh.toFixed(1)}px;left:${(p.cx - gw / 2).toFixed(1)}px;top:${(p.cy - gh * g.hy).toFixed(1)}px;z-index:${isOpen ? 2000 + Math.round(p.cy) : EVER.has(i) ? Math.round(p.cy) : 600 + Math.round(p.cy)};transform:rotate(${p.rot}deg);--r:${p.rot}deg;--acc:${t.acc}`;
  const state = isOpen ? '열려 있음' : (EVER.has(i) ? '닫힘, 열어 본 적 있음' : '아직 열지 않음');
  w.innerHTML = giftHTML(t, isOpen) +
    `<button class="hit" type="button" style="top:${Math.round(g.hy * 100)}%" data-i="${i}" aria-label="선물 ${i + 1}번, ${state}"></button>`;
  if (!isOpen && !EVER.has(i)) {
    if (p.wiggle) { w.classList.add('wiggle'); w.style.animationDelay = p.delay + 's'; }
    if (p.sparkle) w.insertAdjacentHTML('beforeend', `<span class="spark" style="animation-delay:${p.delay}s" aria-hidden="true">✦</span>`);
  }
  return w;
}

/* 한 화면에 다 들어오도록: 남는 높이를 나무와 선물 바닥에 나눠 줌 (선물이 너무 많으면 어쩔 수 없이 아래로 늘어남) */
function fitScene(W) {
  const gv = $('giftView'), tree = $('tree'), app = $('app');
  if (gv.hidden) return null;
  const tw = tree.parentNode, fl = $('floor');
  app.style.minHeight = '0';
  const rest = app.getBoundingClientRect().height - tw.getBoundingClientRect().height - fl.getBoundingClientRect().height + 72;
  app.style.minHeight = '';
  const avail = window.innerHeight - rest - 24;                   // 나무+바닥이 쓸 수 있는 높이
  const Hp = Math.round(Math.max(150, Math.min(400, avail * .47)));  // 선물 바닥 높이
  const th = avail + 72 - Hp - 4;                                // 나무 높이
  const tWidth = Math.max(150, Math.min(330, W * .9, th / 1.488));
  tree.style.width = Math.round(tWidth) + 'px';
  return Hp;
}

function renderAllGifts() {
  const pile = $('pile');
  [...pile.querySelectorAll('.gwrap')].forEach((e) => e.remove());
  const app = $('app');
  const W = Math.max(280, Math.min(CONFIG.MAX_PILE_W, app.clientWidth));
  const baseH = fitScene(W);
  const { pts, height, grow } = computeLayout(STATE.msgs.length, STATE.name, W, baseH);
  /* 흔들림/반짝임은 일부 선물만 (한꺼번에 움직이지 않게, 최대 6개) */
  let wig = 0;
  pts.forEach((p) => {
    const R = rng(STATE.name + '#' + p.i);
    p.delay = (R() * 6).toFixed(1);
    p.wiggle = !reduceMotion && wig < 6 && R() < .35 ? (wig++, true) : false;
    p.sparkle = !reduceMotion && R() < .25;
  });
  STATE.pts = pts; STATE.grow = grow || 1; STATE.W = W; STATE.VH = window.innerHeight; STATE.fitted = baseH != null; STATE.baseH = baseH; STATE.maxGh = Math.max(70, (baseH || 340) * .4);
  pile.style.width = W + 'px'; pile.style.height = height + 'px';
  pts.forEach((p) => renderGift(p.i));
  refreshCount();
}

function refreshCount() {
  const n = STATE.msgs.length;
  if (n === 0) {
    $('countText').textContent = '아직 놓인 선물이 없어요';
    $('openedText').hidden = true; $('progress').hidden = true;
    return;
  }
  $('openedText').hidden = false; $('progress').hidden = false;
  $('countText').textContent = '';   // (요청으로 "선물 N개가 놓여 있어요" 문구는 뺌)
  $('openedText').textContent = `열어 본 선물 ${EVER.size}/${n}`;
  $('pbar').style.width = (EVER.size / n * 100) + '%';
}

/* ---------- 6. 말풍선 ---------- */
function makeBubble(i) {
  const m = STATE.msgs[i];
  const b = document.createElement('div');
  b.className = 'bub'; b.setAttribute('role', 'dialog'); b.setAttribute('tabindex', '-1');
  b.setAttribute('aria-label', `선물 ${i + 1}번의 메시지`);
  const x = document.createElement('button'); x.className = 'x'; x.type = 'button'; x.setAttribute('aria-label', '닫기'); x.textContent = '✕';
  const nm = document.createElement('p'); nm.className = 'nm'; nm.textContent = m.nickname;   // textContent → 안전
  const tx = document.createElement('p'); tx.className = 'tx' + (isArt(m.text) ? ' art' : ''); if (isArt(m.text)) fillArt(tx, m.text); else tx.textContent = m.text;       // textContent → 안전
  b.append(x, nm, tx);
  return b;
}

/* 글자 그림(아스키 아트)인지: 전각 공백이나 ＼／ヽﾉ 같은 기호가 많으면 줄 맞춤이 유지되도록 따로 표시 */
const isArt = (t) => /\u3000/.test(t) && t.split('\n').length >= 4;

/* 글자 그림은 글자마다 "칸"(반각=0.5em, 전각=1em)을 정해 줘서, 기기 글꼴이 달라도 줄이 어긋나지 않게 */
const FULL_RE = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6\u0391-\u03C9\u2312\u2018\u2019\u201C\u201D\u2606\u2605]/;
function fillArt(el, text) {
  el.textContent = '';
  const frag = document.createDocumentFragment();
  for (const ch of text) {
    if (ch === '\n') { frag.appendChild(document.createElement('br')); continue; }
    const sp = document.createElement('span');
    sp.className = 'c'; sp.textContent = ch === ' ' ? '\u00a0' : ch;
    sp.style.width = (FULL_RE.test(ch) ? 1 : .5) + 'em';
    frag.appendChild(sp);
  }
  el.appendChild(frag);
}

/* 말풍선을 상자 바로 옆에 두고, 화면 밖으로 안 나가게 보정 */
function placeBubble(b, i) {
  const p = STATE.pts[i], layer = $('bublayer'), pileRect = $('pile').getBoundingClientRect();
  const vw = document.documentElement.clientWidth, len = STATE.msgs[i].text.length;
  const art = isArt(STATE.msgs[i].text); b.classList.toggle('art', art);
  const w = art ? Math.min(266, vw - 20) : Math.min(len <= 24 ? 186 : len <= 60 ? 226 : 262, vw - 20);
  b.classList.remove('tl', 'tr', 'tb', 'tt', 'tn'); b.style.width = w + 'px'; b.style.visibility = 'hidden';
  if (!b.parentNode) layer.appendChild(b);
  const h = b.offsetHeight, vh = window.innerHeight;
  /* 읽기 편하도록 말풍선은 화면 가운데 쪽에 띄우고, 꼬리로 어느 선물에서 나왔는지 가리킴 */
  const left = (STATE.W - w) / 2;
  let vTop = Math.round(vh * .5 - h / 2);                       // 화면 세로 가운데 (뷰포트 기준)
  vTop = Math.max(84, Math.min(vh - h - 14, vTop));              // 위 제목줄/아래 가장자리와 겹치지 않게
  const top = vTop - pileRect.top;
  const gy = pileRect.top + p.cy, gx = p.cx;                     // 선물 중심 (뷰포트 기준 y)
  const tailX = Math.max(26, Math.min(w - 26, gx - left));
  const cls = gy > vTop + h + 6 ? 'tb' : (gy < vTop - 6 ? 'tt' : 'tn');
  b.classList.add(cls);
  b.style.left = left + 'px'; b.style.top = top + 'px';
  b.style.setProperty('--tx', tailX + 'px');
  b.style.setProperty('--ox', tailX + 'px');
  b.style.setProperty('--tilt', ((rng(STATE.name + 't' + i)() - .5) * 4).toFixed(1) + 'deg');
  b.style.setProperty('--acc', TYPES[p.type].acc);
  b.dataset.c = TYPES[p.type].bub;
  b.style.visibility = '';
}
function front(b) { b.style.zIndex = ++zTop; }

function armTimer(i) {
  const b = BUB[i]; if (!b) return;
  clearTimeout(TIMER[i]);
  const old = b.querySelector('.tbar'); if (old) old.remove();
  const bar = document.createElement('i'); bar.className = 'tbar';
  bar.style.setProperty('--auto', CONFIG.AUTO_CLOSE_MS + 'ms'); b.appendChild(bar);
  TIMER[i] = setTimeout(() => closeGift(i), CONFIG.AUTO_CLOSE_MS);
}

function showBubble(i) {
  if (!OPEN.has(i) || BUB[i]) return;
  const b = makeBubble(i); placeBubble(b, i); BUB[i] = b; front(b);
  if (!reduceMotion) b.classList.add('pop');
  armTimer(i);
  /* 말풍선을 만지거나 스크롤하면 자동 닫힘 시간을 처음부터 다시 */
  b.addEventListener('pointerdown', () => { front(b); armTimer(i); });
  b.querySelector('.tx').addEventListener('scroll', () => armTimer(i), { passive: true });
  b.querySelector('.x').addEventListener('click', (e) => { e.stopPropagation(); closeGift(i); });
  b.focus({ preventScroll: true });
  const r = b.getBoundingClientRect();
  if (r.top < 0 || r.bottom > window.innerHeight) b.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
}

/* ---------- 7. 열기 / 닫기 ---------- */
function burst(w) {   // 반짝이 6개 (10개 이내)
  for (let k = 0; k < 6; k++) {
    const s = document.createElement('span'); s.className = 'pt'; s.textContent = '✦'; s.setAttribute('aria-hidden', 'true');
    const a = (k / 6) * Math.PI * 2 + Math.random() * .6, d = 26 + Math.random() * 18;
    s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 14 + 'px');
    w.appendChild(s); setTimeout(() => s.remove(), 800);
  }
}

function openGift(i) {
  if (OPEN.has(i)) { closeGift(i); return; }   // 열린 상자를 다시 누르면 상자와 말풍선이 함께 닫힘
  [...OPEN].forEach((k) => { if (k !== i) closeGift(k); });   // 한 번에 하나만: 다른 상자는 닫음
  OPEN.add(i); EVER.add(i);
  const w = renderGift(i); refreshCount();
  if (reduceMotion) { showBubble(i); return; }
  const svg = w.querySelector('.gimg');
  w.classList.add('squash'); svg.classList.add('opening');
  const t1 = setTimeout(() => burst(w), 130);
  const t2 = setTimeout(() => finish(), 200);
  function finish() {
    clearTimeout(t1); clearTimeout(t2); delete PENDING[i];
    w.classList.remove('squash'); svg.classList.remove('opening');
    showBubble(i);
  }
  PENDING[i] = finish;
}
/* 애니메이션 도중 화면을 다시 탭하면 건너뛰고 바로 말풍선을 보여 줌 */
document.addEventListener('pointerdown', () => { Object.values(PENDING).forEach((f) => f()); }, true);

function closeGift(i) {
  if (!OPEN.has(i)) return;
  if (PENDING[i]) PENDING[i]();
  clearTimeout(TIMER[i]); delete TIMER[i];
  const b = BUB[i]; let hadFocus = false;
  if (b) {
    hadFocus = b.contains(document.activeElement); delete BUB[i];
    if (reduceMotion) b.remove(); else { b.classList.remove('pop'); b.classList.add('out'); setTimeout(() => b.remove(), 170); }
  }
  OPEN.delete(i);
  const w = renderGift(i);
  if (hadFocus) w.querySelector('.hit').focus({ preventScroll: true });   // 닫으면 원래 선물로 포커스 복귀
}

$('pile').addEventListener('click', (e) => {
  const hit = e.target.closest('.hit'); if (hit) openGift(+hit.dataset.i);
});
/* 말풍선·선물이 아닌 빈 곳을 누르면 열린 선물을 닫음 */
document.addEventListener('click', (e) => {
  if (!OPEN.size || e.target.closest('.bub, .hit, #santa')) return;
  [...OPEN].forEach(closeGift);
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const ids = Object.keys(BUB).map(Number); if (!ids.length) return;
  ids.sort((a, b) => (+BUB[b].style.zIndex || 0) - (+BUB[a].style.zIndex || 0));   // 가장 위의 말풍선부터
  closeGift(ids[0]);
});

/* 화면 크기가 바뀌면 배치를 다시 계산 (열린 선물은 그대로 유지) */
let rz;
window.addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (!STATE.msgs.length) return;
    const W = Math.max(280, Math.min(CONFIG.MAX_PILE_W, $('app').clientWidth));
    const hChanged = Math.abs(window.innerHeight - (STATE.VH || 0)) > 120;
    if (Math.abs(W - STATE.W) < 6 && !hChanged) { Object.keys(BUB).forEach((i) => placeBubble(BUB[i], +i)); return; }
    renderAllGifts(); Object.keys(BUB).forEach((i) => placeBubble(BUB[i], +i));
  }, 150);
});

/* ---------- 8. 목록 보기 ---------- */
function renderList() {
  const ul = $('cards'); ul.textContent = '';
  const empty = STATE.msgs.length === 0;
  $('listEmpty').hidden = !empty;
  STATE.msgs.forEach((m, i) => {
    const li = document.createElement('li'); li.className = 'card';
    const ico = document.createElement('div'); ico.className = 'ico';
    const t = TYPES[STATE.pts[i] ? STATE.pts[i].type : 0];
    li.dataset.c = t.bub;   // 선물 말풍선과 같은 색 (빨강/초록/분홍)
    ico.innerHTML = giftHTML(t, false);   // 정해진 그림만 넣음(메시지 내용 아님)
    const bd = document.createElement('div'); bd.className = 'bd';
    const tx = document.createElement('p'); tx.className = 'tx' + (isArt(m.text) ? ' art' : ''); if (isArt(m.text)) fillArt(tx, m.text); else tx.textContent = m.text;
    const by = document.createElement('p'); by.className = 'by'; by.textContent = '- ' + m.nickname + ' -';
    bd.append(tx, by); li.append(ico, bd); ul.appendChild(li);
  });
}

function setView(v, updateHash) {
  const list = v === 'list';
  $('giftView').hidden = list; $('listView').hidden = !list;
  document.body.classList.toggle('list-mode', list);
  $('tabGift').classList.toggle('on', !list); $('tabList').classList.toggle('on', list);
  $('tabGift').setAttribute('aria-pressed', String(!list)); $('tabList').setAttribute('aria-pressed', String(list));
  if (updateHash) history.replaceState(null, '', list ? '#list' : location.pathname + location.search);
  if (!list && STATE.msgs.length && STATE.fitted === false) renderAllGifts();   // 목록으로 시작했다면 선물 화면 첫 진입 때 크기 맞춤
  if (!list) Object.keys(BUB).forEach((i) => placeBubble(BUB[i], +i));
}
$('tabGift').addEventListener('click', () => setView('gift', true));
$('tabList').addEventListener('click', () => setView('list', true));
window.addEventListener('hashchange', () => setView(location.hash === '#list' ? 'list' : 'gift', false));

/* ---------- 9. 눈 / 징글벨 ---------- */
function initSnow() {
  const box = $('snow'), R = rng('snow');
  for (let k = 0; k < 26; k++) {
    const s = document.createElement('i'), sz = 3 + R() * 4;
    s.style.cssText = `left:${(R() * 100).toFixed(1)}%;width:${sz.toFixed(1)}px;height:${sz.toFixed(1)}px;animation-duration:${(8 + R() * 8).toFixed(1)}s;animation-delay:${(-R() * 14).toFixed(1)}s`;
    box.appendChild(s);
  }
  const set = (on) => { box.classList.toggle('off', !on); $('snowBtn').setAttribute('aria-pressed', String(on)); };
  set(!reduceMotion);                       // 모션 줄이기를 켠 기기에서는 기본으로 꺼 둠
  $('snowBtn').addEventListener('click', () => set(box.classList.contains('off')));
}

/* 배경음악: audio/bgm.mp3 (직접 넣어 주신 무료 음원). 기본은 꺼짐, 버튼을 누르면 작은 소리로 반복 재생 */
const Bgm = (() => {
  const VOL = .15;                          // 볼륨은 작게 (0~1)
  /* 아이폰은 audio.volume 을 무시하므로(항상 100%, 페이드도 안 끝남) Web Audio 의 gain 으로 볼륨을 조절 */
  const AC = window.AudioContext || window.webkitAudioContext;
  let a = null, ctx = null, gain = null, on = false, offT = 0, onFail = () => {};
  const ensure = () => {
    if (a) return a;
    a = new Audio('audio/bgm.mp3'); a.loop = true; a.preload = 'none';
    a.addEventListener('error', () => { on = false; onFail(); });
    if (AC) {
      try { ctx = new AC(); gain = ctx.createGain(); gain.gain.value = 0; ctx.createMediaElementSource(a).connect(gain); gain.connect(ctx.destination); }
      catch (e) { ctx = gain = null; }
    }
    if (!gain) a.volume = VOL;
    return a;
  };
  const ramp = (v, sec) => { if (!gain) return; const t = ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.linearRampToValueAtTime(v, t + sec); };
  function start(onBlocked) {
    const au = ensure(); on = true; clearTimeout(offT);
    if (ctx && ctx.state === 'suspended') ctx.resume();
    const p = au.play(); if (p && p.catch) p.catch(() => { on = false; if (onBlocked) onBlocked(); else onFail(); });
    ramp(VOL, .5); return true;
  }
  function stop() {
    on = false; if (!a) return;
    ramp(0, .25); clearTimeout(offT);
    offT = setTimeout(() => { if (!on) a.pause(); }, gain ? 300 : 0);   // 소리가 줄어든 뒤 멈춤
  }
  document.addEventListener('visibilitychange', () => { if (!a || !on) return; if (document.hidden) a.pause(); else a.play().catch(() => {}); });
  return { toggle() { return on ? (stop(), false) : start(); }, start, get on() { return on; }, supported: typeof Audio !== 'undefined', set onFail(f) { onFail = f; } };
})();
function initBgm() {
  const btn = $('bgmBtn');
  if (!Bgm.supported) { btn.hidden = true; return; }
  Bgm.onFail = () => btn.setAttribute('aria-pressed', 'false');
  /* 기본은 켜짐: 입장하면 바로 재생을 시도하고, 브라우저가 막으면(자동재생 차단) 화면을 처음 누르는 순간 시작 */
  let pending = null;
  const cancelPending = () => { if (pending) { document.removeEventListener('pointerup', pending); document.removeEventListener('keydown', pending); pending = null; } };
  const arm = () => {
    pending = (e) => {
      if (e.target && e.target.closest && e.target.closest('#bgmBtn')) return;   // 버튼을 누른 거라면 버튼 동작을 따름
      cancelPending(); Bgm.start(); btn.setAttribute('aria-pressed', 'true');
    };
    document.addEventListener('pointerup', pending); document.addEventListener('keydown', pending);
  };
  btn.setAttribute('aria-pressed', 'true');
  Bgm.start(() => { btn.setAttribute('aria-pressed', 'false'); arm(); });
  btn.addEventListener('click', () => { cancelPending(); btn.setAttribute('aria-pressed', String(Bgm.toggle())); });
}

/* ---------- 9-2. 산타 썰매 (가끔 지나감, 누르면 인사) ---------- */
function initSanta() {
  const el = $('santa'), say = $('santaSay');
  if (!el || reduceMotion) return;     /* 모션 줄이기 설정이면 날지 않음 */
  let sayTimer = 0, lastSay = -1;
  const fly = () => {
    if (document.hidden) { setTimeout(fly, 8000); return; }
    say.hidden = true;
    el.style.top = Math.round(90 + Math.random() * 160) + 'px';
    el.style.setProperty('--fly', (10 + Math.random() * 4).toFixed(1) + 's');
    el.hidden = false;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  };
  el.addEventListener('animationend', (e) => {
    if (e.target !== el) return;
    el.hidden = true;
    setTimeout(fly, CONFIG.SANTA_EVERY_MS * (.8 + Math.random() * .6));
  });
  el.addEventListener('click', () => {
    let k; do { k = Math.floor(Math.random() * CONFIG.SANTA_SAYS.length); } while (k === lastSay && CONFIG.SANTA_SAYS.length > 1);
    lastSay = k; $('santaText').textContent = CONFIG.SANTA_SAYS[k];
    say.hidden = false; say.style.animation = 'none'; void say.offsetWidth; say.style.animation = '';
    /* 산타가 있던 자리(바로 아래)에 글씨를 띄우고, 화면 가장자리에서 잘리지 않게 안쪽으로 맞춤 */
    const sr = el.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    say.style.left = '50%'; say.style.top = Math.round(sr.bottom + 2) + 'px';
    const half = say.offsetWidth / 2, cx = Math.max(10 + half, Math.min(vw - 10 - half, sr.left + sr.width / 2));
    say.style.left = Math.round(cx) + 'px';
    clearTimeout(sayTimer); sayTimer = setTimeout(() => { say.hidden = true; }, 2600);
  });
  setTimeout(fly, CONFIG.SANTA_FIRST_MS);
}

/* ---------- 9-2b. 달 끌기 (이스터에그): 잡아서 끌면 따라오며 샤샤샥 반짝임 + 살짝 스치는 소리 ---------- */
function initMoon() {
  const moon = document.querySelector('.moon'), hit = $('moonHit'); if (!moon || !hit) return;
  const AC = window.AudioContext || window.webkitAudioContext; let ctx = null, noise = null, lastSnd = 0;
  const swish = () => {                                   // 짧은 "샥" (아주 작은 소리)
    const now = performance.now(); if (!AC || now - lastSnd < 110) return; lastSnd = now;
    try {
      if (!ctx) { ctx = new AC(); noise = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate); const d = noise.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; }
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = noise;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(2600 + Math.random() * 800, t); bp.frequency.exponentialRampToValueAtTime(7000, t + .14);
      const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.05, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .16);
      src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t); src.stop(t + .2);
    } catch (e) {}
  };
  const sync = () => { const r = moon.getBoundingClientRect(); hit.style.left = (r.left + r.width / 2 - 19) + 'px'; hit.style.top = (r.top + r.height / 2 - 19) + 'px'; };
  const spark = (x, y) => {
    if (reduceMotion) return;
    for (let k = 0; k < 2; k++) {
      const s = document.createElement('i'); s.className = 'sparkle';
      s.style.left = (x + (Math.random() - .5) * 26) + 'px'; s.style.top = (y + (Math.random() - .5) * 26) + 'px';
      s.style.setProperty('--sx', ((Math.random() - .5) * 26).toFixed(0) + 'px'); s.style.setProperty('--sy', (8 + Math.random() * 22).toFixed(0) + 'px');
      s.addEventListener('animationend', () => s.remove()); document.body.appendChild(s);
    }
  };
  let drag = null;
  hit.addEventListener('pointerdown', (e) => {
    const r = moon.getBoundingClientRect(); drag = { dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2), lx: e.clientX, ly: e.clientY };
    try { hit.setPointerCapture(e.pointerId); } catch (_) {}
    moon.classList.add('grab'); swish(); e.preventDefault();
  });
  hit.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const w = moon.offsetWidth, vw = document.documentElement.clientWidth, vh = window.innerHeight;
    let cx = Math.max(w / 2, Math.min(vw - w / 2, e.clientX - drag.dx)), cy = Math.max(w / 2, Math.min(vh * .56, e.clientY - drag.dy));   // 언덕 뒤로 사라지지 않게 하늘 범위 안에서만
    /* 나무 위로는 올라가지 못함: 나무를 감싸는 타원 안으로 들어가려 하면 가장자리로 밀어냄 (나무 옆을 따라 미끄러짐) */
    const tr = $('tree').getBoundingClientRect(), ex = tr.left + tr.width / 2, ey = tr.top + tr.height * .52;
    const ea = tr.width / 2 + w / 2 + 2, eb = tr.height * .5 + w / 2 + 2, ux = (cx - ex) / ea, uy = (cy - ey) / eb, dd = Math.hypot(ux, uy);
    if (dd < 1) { const k = dd < .001 ? 1 : 1 / dd; cx = ex + (dd < .001 ? ea : ux * k * ea); cy = ey + (dd < .001 ? 0 : uy * k * eb); }
    moon.style.left = (cx - w / 2) + 'px'; moon.style.top = (cy - w / 2) + 'px'; sync();
    if (Math.hypot(e.clientX - drag.lx, e.clientY - drag.ly) > 12) { drag.lx = e.clientX; drag.ly = e.clientY; spark(cx, cy); swish(); }
  });
  const end = () => { drag = null; moon.classList.remove('grab'); };
  hit.addEventListener('pointerup', end); hit.addEventListener('pointercancel', end);
  window.addEventListener('resize', sync); sync(); setTimeout(sync, 600);
}

/* ---------- 9-3. 트리 눈알: 가끔 두리번거리고 깜빡임 ---------- */
let EYE_HOLD = 0;   // 이 시각까지는 눈알이 "누른 방향"을 계속 쳐다봄
function initEyes() {
  const eyes = [...document.querySelectorAll('.eye')];
  if (!eyes.length || reduceMotion) return;
  const looks = [[-45, 0], [45, 0], [0, -35], [0, 35], [-40, 30], [45, -30], [0, 0], [40, 25], [-45, -25]];
  const look = () => {
    if (!document.hidden && Date.now() > EYE_HOLD) {
      const [x, y] = looks[Math.floor(Math.random() * looks.length)];
      eyes.forEach((e) => { e.firstElementChild.style.setProperty('--px', x + '%'); e.firstElementChild.style.setProperty('--py', y + '%'); });
      if (Math.random() < .3) { eyes.forEach((e) => e.classList.add('blink')); setTimeout(() => eyes.forEach((e) => e.classList.remove('blink')), 140); }
    }
    setTimeout(look, 900 + Math.random() * 1800);
  };
  setTimeout(look, 800);
}

/* 트리를 누르면: 좌우로 살짝 흔들리고, 눈알이 누른 쪽을 쳐다봄 */
/* 트리 모양들 (눈알 위치는 그림 크기 기준 %: [가운데x, 가운데y, 가로, 세로]). 그림은 도구/make_trees.py 로 만듦 */
const TREES = [{"src":"img/tree.webp","eyes":[[27.5,43.9,14.9,13.1],[43.3,44.6,16,13.1]]},{"src":"img/t1.webp","eyes":[[29.1,44.5,16.0,12.4],[42.8,44.5,16.0,12.4]]},{"src":"img/t2.webp","eyes":[[36.7,42.0,14.2,10.8],[48.8,42.0,14.2,10.8]]},{"src":"img/t3.webp","eyes":[[28.9,44.7,15.7,12.7],[42.3,44.7,15.7,12.7]]},{"src":"img/t4.webp","eyes":[[29.4,44.4,15.8,12.6],[42.9,44.4,15.8,12.6]]},{"src":"img/t5.webp","eyes":[[30.2,44.3,15.4,12.1],[43.3,44.3,15.4,12.1]]},{"src":"img/t6.webp","eyes":[[29.0,45.0,15.9,12.7],[42.6,45.0,15.9,12.7]]},{"src":"img/t7.webp","eyes":[[28.9,44.5,15.6,12.5],[42.2,44.5,15.6,12.5]]}];

/* 나뭇잎 바스락 소리: 음원 파일 없이 Web Audio 로 합성한 잡음 (작은 소리) */
const Rustle = (() => {
  let ctx = null, buf = null, noise = null, loading = false;
  const AC = window.AudioContext || window.webkitAudioContext;
  function init() {                                    // 첫 터치에서 준비: audio/bush.wav 를 받아 둠 (못 받으면 합성음으로 대체)
    if (ctx || !AC) return;
    ctx = new AC();
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.7, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  }
  function load() {
    if (loading || !AC) return; loading = true; init();
    fetch('audio/bush.wav').then((r) => r.arrayBuffer()).then((ab) => new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no)))
      .then((b) => { buf = b; }).catch(() => {});
  }
  function synth() {
    const t0 = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = noise;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = .6;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
    for (let k = 0; k < 9; k++) {
      const t = t0 + k * .05 + Math.random() * .03, v = .05 + Math.random() * .1;
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .07 + Math.random() * .05);
    }
    src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t0); src.stop(t0 + .7);
  }
  function play() {
    if (!AC) return;
    try {
      init(); if (ctx.state === 'suspended') ctx.resume();
      if (!buf) { load(); synth(); return; }
      const src = ctx.createBufferSource(); src.buffer = buf;
      const g = ctx.createGain(); g.gain.value = .3; src.connect(g); g.connect(ctx.destination); src.start();
    } catch (e) {}
  }
  setTimeout(load, 1200);   // 소리 파일(작음)을 미리 받아 둬서 첫 터치부터 바로 재생
  return play;
})();

function initTreeTouch() {
  const tree = $('tree'), img = $('treeImg'); if (!tree || !img) return;
  const eyes = [...tree.querySelectorAll('.eye')];
  let cur = 0, lastTap = 0;
  const setTree = (k) => {
    cur = k; const t = TREES[k]; img.src = t.src;
    eyes.forEach((el, n) => { const [x, y, w, h] = t.eyes[n]; el.style.left = x + '%'; el.style.top = y + '%'; el.style.width = w + '%'; el.style.height = h + '%'; });
    tree.classList.remove('swap'); void tree.offsetWidth; tree.classList.add('swap');
  };
  setTimeout(() => TREES.forEach((t) => { const im = new Image(); im.src = t.src; }), 2500);   // 바뀔 그림을 미리 받아 둠(깜빡임 방지)
  tree.addEventListener('pointerdown', (e) => {
    Rustle();
    const now = Date.now(), dbl = now - lastTap < 450; lastTap = dbl ? 0 : now;
    if (dbl) {                                                            // 빠르게 두 번 누르면 다른 모양으로 (방금 모양은 제외)
      let k; do { k = Math.floor(Math.random() * TREES.length); } while (k === cur && TREES.length > 1);
      setTree(k);
    }
    if (reduceMotion) return;
    const r = tree.getBoundingClientRect();
    const dir = (e.clientX - (r.left + r.width / 2)) >= 0 ? 1 : -1;      // 누른 쪽 (오른쪽 1 / 왼쪽 -1)
    tree.style.setProperty('--d', dir);
    tree.classList.remove('shake'); void tree.offsetWidth; tree.classList.add('shake');
    eyes.forEach((el) => {                                                // 눈알마다 "누른 지점" 방향으로
      const b = el.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 60);
      el.firstElementChild.style.setProperty('--px', (dx / d * 48 * k).toFixed(0) + '%');
      el.firstElementChild.style.setProperty('--py', (dy / d * 40 * k).toFixed(0) + '%');
    });
    EYE_HOLD = Date.now() + 1600;
  });
  tree.addEventListener('animationend', (e) => { if (e.target === tree) tree.classList.remove('shake'); });
}

/* ---------- 10. 시작 (data.json 불러오기) ---------- */
function showNotice(msg) { const n = $('notice'); n.textContent = msg; n.hidden = false; }

async function fetchLive(live, name) {
  if (!live || typeof live.url !== 'string' || !live.key || !name) return null;
  /* 페이지가 열리자마자 이미 시작해 둔 요청(index.html 안쪽)이 있으면 그것을 먼저 사용 */
  const e0 = window.__LIVE0; window.__LIVE0 = null;
  if (e0 && e0.url === live.url) {
    const j0 = await Promise.race([e0.p, new Promise((r) => setTimeout(r, CONFIG.LIVE_TIMEOUT_MS, null))]);
    if (j0 && j0.ok === true && Array.isArray(j0.messages)) return j0.messages;
  }
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), CONFIG.LIVE_TIMEOUT_MS);
  try {
    const u = new URL(live.url); u.searchParams.set('name', name); u.searchParams.set('k', String(live.key));
    const r = await fetch(u.toString(), { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return j && j.ok === true && Array.isArray(j.messages) ? j.messages : null;
  } catch (err) { return null; }
  finally { clearTimeout(timer); }
}

async function start() {
  initSnow(); initBgm(); initSanta(); initMoon(); initEyes(); initTreeTouch();
  let data;
  try {
    const r = await fetch(CONFIG.DATA_URL, { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    data = await r.json();
  } catch (err) {
    document.body.classList.remove('intro');
    $('giftView').hidden = true; $('listView').hidden = true; $('loading').hidden = true;
    showNotice(location.protocol === 'file:'
      ? '파일을 그냥 더블클릭해서 열면 메시지를 불러올 수 없어요.\n폴더에서 터미널을 열고 "python -m http.server"를 실행한 뒤\n주소창에 http://localhost:8000 을 입력해 주세요.'
      : '메시지를 불러오지 못했어요. 잠시 후 다시 열어 주세요.');
    return;
  }
  const name = String((data && data.recipient && data.recipient.name) || '').trim();
  const clean = (arr) => (Array.isArray(arr) ? arr : []).map((m) => ({
    nickname: String((m && m.nickname) || '').trim() || '익명',
    text: String((m && m.text) || '')
  })).filter((m) => m.text.trim() !== '');
  const same = (a, b) => a.length === b.length && a.every((m, k) => m.text === b[k].text && m.nickname === b[k].nickname);
  const title = String((data && data.title) || CONFIG.TITLE);
  $('title').textContent = title;
  document.title = name ? `${CONFIG.TAB_TITLE} - ${name}` : CONFIG.TAB_TITLE;
  $('greet').textContent = name ? CONFIG.GREETING.replace('{name}', name) : CONFIG.GREETING_NONAME;
  STATE.name = name;

  /* 1) 저장된 메시지로 먼저 바로 보여 줌 (구글 시트 응답을 기다리지 않음) */
  const show = (msgs) => {
    STATE.msgs = msgs;
    $('loading').hidden = true;   /* (먼저 숨겨야 높이 계산에 안 끼어듦) */
    renderAllGifts(); renderList();
    $('listEmpty').hidden = msgs.length > 0;
  };
  /* 구글 시트 연동이 켜져 있으면, 배포 때 저장해 둔 (옛날 버전) 메시지는 먼저 보여 주지 않고 빈 화면으로 기다림.
     최신 메시지를 받아 오면 그것만 보여 주고, 못 받아 왔을 때만 저장된 메시지로 대신함 */
  const stored = clean(data && data.messages);
  const waitLive = !!(data && data.live);
  let loaded = !waitLive;
  show(waitLive ? [] : stored);
  setView(location.hash === '#list' ? 'list' : 'gift', false);
  if (waitLive) { $('loading').hidden = false; $('listEmpty').hidden = true; }

  /* 2) 구글 시트 실시간 연동: 최신 메시지를 받아 오면 달라진 경우에만 다시 그림 (실패하면 그대로 둠) */
  /* 입장 인트로: 트리가 인사하는 동안(약 3초) 최신 메시지를 받아 오고, 끝나면 선물이 나타남 (화면을 누르면 바로 건너뜀) */
  const introT0 = performance.now();
  const reveal = () => { document.body.classList.remove('intro'); };
  const introOn = document.body.classList.contains('intro');
  if (introOn) {
    if (reduceMotion || location.hash === '#list') reveal();
    else {
      document.addEventListener('pointerdown', reveal, { once: true });
      setTimeout(reveal, 5500);   // 안전장치: 어떤 경우에도 5.5초 뒤엔 선물을 보여 줌
    }
  }
  let lastLive = 0, busy = false;
  const refreshLive = async () => {
    if (busy || !(data && data.live)) return;
    busy = true;
    try {
      /* 구글 창구는 처음 한 번 느릴 수 있어서(깨우는 시간), 실패하면 한 번 더 시도 */
      let fresh = await fetchLive(data.live, name);
      if (!fresh) fresh = await fetchLive(data.live, name);
      $('loading').hidden = true;
      if (fresh) {
        lastLive = Date.now();
        const msgs = clean(fresh);
        if (!loaded || !same(msgs, STATE.msgs)) { loaded = true; show(msgs); Object.keys(BUB).forEach((k) => { if (+k >= msgs.length) closeGift(+k); }); }
      } else if (!loaded) { loaded = true; show(stored); }   // 최신 메시지를 못 받아 왔을 때만 저장된 메시지
    } finally { busy = false; }
  };
  await refreshLive();
  if (introOn) setTimeout(reveal, Math.max(0, CONFIG.INTRO_MS - (performance.now() - introT0)));
  /* 화면을 열어 둔 채 다른 앱에 다녀왔을 때도 새 메시지를 확인 (30초에 한 번까지만) */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastLive > 30000) refreshLive(); });

  /* 3) 글꼴·그림이 다 뜬 뒤 높이가 달라졌으면 한 번 더 맞춤 (처음 한 번 어긋나 보이는 것 방지) */
  const refit = () => { if (STATE.msgs.length && !$('giftView').hidden) { const b = fitScene(STATE.W); if (b != null && Math.abs(b - (STATE.baseH || b)) > 6) renderAllGifts(); } };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  window.addEventListener('load', refit);
}
start().catch((e) => { try { document.body.classList.remove('intro'); $('loading').hidden = true; showNotice('화면을 그리는 중 문제가 생겼어요. 새로고침해 주세요.'); } catch (_) {} if (window.console) console.error(e); });
