import { useEffect, useRef, useState } from 'react';

/* ---------- Exact Fellgate depth-carousel lookup tables ---------- */
const Q = [-1, 0, 1, 2, 3, 4, 5];
const DX = [-0.3375, 0, 0.35125, 0.605, 0.8, 0.95125, 1.05625];
const SC = [1.42, 1, 0.75, 0.57, 0.44, 0.34, 0.27];
const BL = [17.4, 0, 2.9, 5.2, 7.5, 10.4, 12.7];
const BASE = 0.775;
const BASE_STACKED = 0.75;

const NAV_ITEMS = [
  { id: 'catalog', num: '01', label: 'Katalog' },
  { id: 'report', num: '02', label: 'Lapor' },
  { id: 'tickets', num: '03', label: 'Tiket' },
  { id: 'admin', num: '04', label: 'Admin' },
];

const URGENCY_OPTIONS = [
  { id: 'low', label: 'Ringan' },
  { id: 'medium', label: 'Sedang' },
  { id: 'high', label: 'Kritis' },
];

function lerpAt(arr, q) {
  const i = Math.max(0, Math.min(Q.length - 2, Math.floor(q) + 1));
  return arr[i] + (arr[i + 1] - arr[i]) * (q - Q[i]);
}

function mod(a, n) {
  return ((a % n) + n) % n;
}

function pad2(num) {
  return String(num).padStart(2, '0');
}

function checkWatched(watchedIds, id) {
  if (!id || !watchedIds) return false;
  if (Array.isArray(watchedIds)) return watchedIds.includes(id);
  if (watchedIds instanceof Set) return watchedIds.has(id);
  return Boolean(watchedIds[id]);
}

/* ---------- Scoped Fellgate Studio Styles (.fl & .fl-qv) ---------- */
const HERO_CSS = `
.fl,.fl *,.fl *::before,.fl *::after{box-sizing:border-box;border-radius:0}

.fl{
  --ink:#14171c; --muted:#4f5762; --hair:rgba(20,23,28,.12); --panel:rgba(249,250,251,.8); --tile:#e6ebef; --fav:#e0322b;
  --sans:"Archivo",system-ui,sans-serif; --mono:"Martian Mono",ui-monospace,monospace;
  --m:4.2cqw;
  --nh:max(8.5cqh,58px);
  --cw:clamp(272px,22cqw,340px);
  --top:calc(var(--nh) + 3.4cqh);
  --foot:5cqh;
  position:relative; isolation:isolate; width:100%; height:max(100svh,620px); overflow:hidden; container-type:size;
  color:var(--ink); font-family:var(--sans); -webkit-font-smoothing:antialiased;
  background:radial-gradient(120% 90% at 50% 42%, #eef2f5 0%, #e4e9ed 46%, #d5dce2 100%);
}
.fl button{font:inherit;color:inherit;background:none;border:0;border-radius:0;padding:0;margin:0;cursor:pointer;text-align:inherit}
.fl a{color:inherit;text-decoration:none}
.fl :focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.fl .fl-stage:focus-visible,.fl .fl-fav:focus-visible{outline-offset:-4px}
.fl::after{
  content:"";position:absolute;inset:0;pointer-events:none;opacity:.07;mix-blend-mode:multiply;z-index:400;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
.fl-label{font:400 10px/1.4 var(--mono);letter-spacing:.09em;text-transform:uppercase}
.fl .fl-dark{background:var(--ink);color:#fff;transition:background .18s}
@media (hover:hover){ .fl .fl-dark:hover{background:#000} }

/* ---------- stage ---------- */
.fl-stage{position:absolute;inset:0;touch-action:pan-y pinch-zoom;cursor:grab;user-select:none;-webkit-user-select:none}
.fl-stage.is-dragging{cursor:grabbing}
.fl-stage::before{content:"";position:absolute;inset:auto 0 0 0;height:34%;pointer-events:none;
  background:linear-gradient(180deg,rgba(213,220,226,0) 0%,rgba(205,213,220,.55) 100%)}
.fl-fig{position:absolute;left:43%;bottom:10.5%;height:56%;aspect-ratio:1/1;transform:translateX(-50%)}
.fl-fig + .fl-fig{display:none}
.fl.is-live .fl-fig{display:block;left:0;top:0;bottom:auto;aspect-ratio:auto;transform-origin:0 0;will-change:transform,filter,opacity;opacity:0}
.fl-fig img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}
.fl-fig::before{content:"";position:absolute;left:4%;right:4%;bottom:-3.5%;height:max(18px,7%);z-index:-1;
  background:radial-gradient(closest-side,rgba(38,44,56,.38),rgba(38,44,56,0))}
.fl-fig[data-back]{cursor:pointer}

/* ---------- header ---------- */
.fl-nav{position:absolute;z-index:500;left:var(--m);right:var(--m);top:0;height:var(--nh);
  display:grid;grid-template-columns:var(--cw) 1fr auto;align-items:center;column-gap:calc(var(--m) * .6);border-bottom:1px solid var(--hair)}
.fl-brand{display:flex;align-items:center;gap:10px;padding:12px 0;justify-self:start;font:600 17px/1 var(--sans);font-stretch:125%;letter-spacing:.14em;text-transform:uppercase}
.fl-links{display:flex;gap:clamp(18px,2.3cqw,34px);font:400 13px/1 var(--sans)}
.fl-links a,.fl-links button{display:flex;align-items:baseline;gap:7px;padding:8px 0;white-space:nowrap}
.fl-links span{font:400 9px/1 var(--mono);letter-spacing:.06em;color:var(--muted)}
.fl-links [aria-current="page"]{font-weight:600}
.fl-links [aria-current="page"]::after{content:"";width:5px;height:5px;background:var(--ink);align-self:center}
.fl-tools{display:flex;align-items:center;gap:22px}
.fl-tools a,.fl-tools button{padding:8px 0;white-space:nowrap;font:inherit;letter-spacing:inherit;text-transform:inherit}
.fl-brand,.fl-links a,.fl-links button,.fl-tools a,.fl-tools button{transition:opacity .18s ease}
@media (hover:hover){ .fl-brand:hover,.fl-links a:hover,.fl-links button:hover,.fl-tools a:hover,.fl-tools button:hover{opacity:.62} }
.fl-locale{color:var(--muted);white-space:nowrap}
.fl-cart{display:flex;align-items:center;gap:8px}
.fl-cart b{min-width:22px;height:22px;padding:0 5px;display:grid;place-items:center;background:var(--ink);color:#fff;font-weight:500;letter-spacing:0}

/* ---------- four corners ---------- */
.fl-col{position:absolute;z-index:500;left:var(--m);top:var(--top);bottom:var(--foot);width:var(--cw);display:flex;flex-direction:column;pointer-events:none}
.fl-col::before{content:"";flex:2 1 0;order:2}
.fl-col::after{content:"";flex:1 1 0;order:4}
.fl-eyebrow{order:0}
.fl-h1{order:1}
.fl-card{order:3}
.fl-col > *{pointer-events:auto}
.fl-eyebrow{margin:0;color:var(--muted)}
.fl-h1{margin:1.4cqh 0 3cqh;width:max-content;white-space:nowrap;font-weight:500;font-stretch:118%;letter-spacing:-.03em;line-height:1.02;font-size:calc(var(--cw) * .136)}
.fl-side{position:absolute;z-index:500;right:var(--m);top:var(--top);width:var(--cw)}
.fl-side p{margin:0}
.fl-side .fl-label{color:var(--muted)}
.fl-sub{margin-top:1.5cqh !important;font:400 clamp(13.5px,1.75cqh,16px)/1.5 var(--sans)}

/* ---------- floating card ---------- */
.fl-card{flex:0 1 auto;min-height:0;display:flex;flex-direction:column;padding:10px;
  background:var(--panel);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.fl-tile{position:relative;flex:0 1 calc(var(--cw) * .96);min-height:110px;background:var(--tile);overflow:hidden;cursor:pointer}
.fl-shot{position:absolute;left:9%;top:7%;width:82%;height:86%;object-fit:contain;opacity:0;transition:opacity .35s ease,transform .5s ease;filter:drop-shadow(0 10px 10px rgba(20,23,28,.14))}
.fl-shot.is-on{opacity:1}
@media (hover:hover){ .fl-tile:hover .fl-shot{transform:scale(1.035)} }
.fl .fl-fav{position:absolute;right:3px;top:3px;width:38px;height:38px;display:grid;place-items:center}
.fl-fav svg{width:19px;height:19px;fill:none;stroke:var(--ink);stroke-width:1.5;stroke-linejoin:round;transition:fill .2s ease,transform .2s ease}
@media (hover:hover){ .fl-fav:hover svg{transform:scale(1.12)} }
.fl-fav[aria-pressed="true"] svg{fill:var(--fav);stroke:var(--fav)}
.fl-info{flex:none;min-width:0;padding:13px 4px 0;transition:opacity .2s ease}
.fl-info.is-out{opacity:0}
.fl-name{display:block;font:600 17px/1.18 var(--sans);font-stretch:108%;letter-spacing:-.01em;overflow-wrap:break-word}
.fl-price{display:block;margin-top:6px;font:400 11.5px/1.35 var(--mono);letter-spacing:.01em;color:var(--muted)}
.fl-price strong{font-weight:500;color:var(--ink)}
.fl-actions{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.fl .fl-quick,.fl .fl-buy,.fl .fl-qbuy{text-align:center;font:500 10px/1 var(--mono);letter-spacing:.09em;text-transform:uppercase}
.fl .fl-quick,.fl .fl-buy{height:44px;display:grid;place-items:center}
.fl .fl-line{border:1px solid var(--ink);transition:background .18s,color .18s}
@media (hover:hover){ .fl .fl-line:hover{background:var(--ink);color:#fff} }

/* ---------- controls ---------- */
.fl-ctrl{position:absolute;z-index:500;right:var(--m);bottom:var(--foot);display:flex;align-items:center;gap:18px}
.fl-hint{color:var(--muted);transition:opacity .4s ease}
.fl-hint.is-off{opacity:0}
.fl-count{white-space:nowrap}
.fl-count b{font-weight:500;font-size:14px}
.fl-ticks{display:flex;gap:4px}
.fl .fl-tick{width:26px;height:28px;display:grid;place-items:center}
.fl-tick::after{content:"";width:100%;height:1px;background:var(--ink);opacity:.55;transition:opacity .3s}
@media (hover:hover){ .fl-tick:hover::after{opacity:.8} }
.fl-tick[aria-current="true"]::after{height:2px;opacity:1}
.fl-arrows{display:flex;gap:6px}
.fl .fl-arrow{width:42px;height:42px;display:grid;place-items:center}
.fl-arrow svg{width:13px;height:13px}
.fl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}

/* ---------- quick view native <dialog> ---------- */
.fl-qv{width:min(880px,92vw);max-width:none;max-height:88vh;max-height:88dvh;margin:auto;padding:0;border:0;border-radius:0;background:#f7f8fa;color:var(--ink);overflow:auto;
  box-shadow:0 40px 80px -34px rgba(10,12,16,.6);opacity:0;transform:translateY(16px) scale(.985);transition:opacity .26s ease,transform .34s cubic-bezier(.2,.7,.2,1)}
.fl-qv.is-open{opacity:1;transform:none}
.fl-qv::backdrop{background:rgba(20,23,28,.4);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);opacity:0;transition:opacity .26s ease}
.fl-qv.is-open::backdrop{opacity:1}
.fl-panel{display:grid;grid-template-columns:46% 1fr}
.fl-qpic{position:relative;min-height:min(560px,70vh);background:var(--tile)}
.fl-qshot{position:absolute;left:9%;top:7%;width:82%;height:86%;object-fit:contain;opacity:0;filter:drop-shadow(0 16px 16px rgba(20,23,28,.16))}
.fl-qshot.is-on{opacity:1}
.fl-qbody{display:flex;flex-direction:column;padding:22px 26px 24px}
.fl-qtop{display:flex;align-items:center;justify-content:space-between}
.fl-qlook{color:var(--muted)}
.fl .fl-close{width:36px;height:36px;margin:-6px -8px 0 0;display:grid;place-items:center}
.fl-close svg{width:12px;height:12px}
.fl-qname{margin:18px 0 0;font:500 clamp(24px,3.2vh,32px)/1.04 var(--sans);font-stretch:116%;letter-spacing:-.025em}
.fl-qprice{margin:10px 0 0;font:400 13px/1.3 var(--mono);color:var(--muted)}
.fl-qprice strong{font-weight:500;color:var(--ink)}
.fl-qdesc{margin:16px 0 0;max-width:40ch;font:400 14.5px/1.5 var(--sans);color:var(--muted)}
.fl-qlist{list-style:none;margin:18px 0 0;padding:0}
.fl-qlist li{display:flex;justify-content:space-between;gap:16px;padding:9px 0;box-shadow:0 -1px 0 var(--hair);font:400 13px/1.3 var(--sans)}
.fl-qlist b{font:400 10px/1.7 var(--mono);letter-spacing:.09em;text-transform:uppercase;color:var(--muted);flex-shrink:0}
.fl-qlist span{text-align:right}
.fl-qsize{margin:auto 0 0;padding-top:20px;color:var(--muted)}
.fl-sizes{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:9px}
.fl .fl-size{height:38px;text-align:center;background:rgba(20,23,28,.06);font:500 11px/1 var(--mono);letter-spacing:.05em;text-transform:uppercase;transition:background .18s,color .18s}
@media (hover:hover){ .fl .fl-size:hover{background:rgba(20,23,28,.13)} }
.fl .fl-size[aria-pressed="true"]{background:var(--ink);color:#fff}
.fl .fl-size[data-urgency="high"][aria-pressed="true"]{background:var(--fav);color:#fff}
.fl .fl-qbuy{height:42px;margin-top:10px;display:grid;place-items:center}
.fl-qnote{margin:12px 0 0;text-align:center;color:var(--muted)}

@container (width < 1240px){ .fl-hint{display:none} }
@container (width < 1100px){ .fl-locale{display:none} }

/* ---------- stacked layout: tall or narrow screens ---------- */
@container (aspect-ratio < 13/9) or (width < 960px){
  .fl-links,.fl-locale,.fl-eyebrow,.fl-side,.fl-hint,.fl-stage::before,.fl-col::before,.fl-col::after{display:none}
  .fl-nav{grid-template-columns:1fr auto}
  .fl-tools{gap:14px}
  .fl-tools button{min-height:40px}
  .fl-stage{inset:0 0 auto 0;height:52cqh}
  .fl-col{top:calc(52cqh + 8px);bottom:auto;right:var(--m);width:auto}
  .fl-h1{margin:0;font-size:min(7.8cqw,4.4cqh)}
  .fl-card{margin-top:62px;flex:none;padding:10px;display:grid;grid-template-columns:76px 1fr;column-gap:12px;align-items:center}
  .fl-tile{width:76px;height:76px;min-height:0}
  .fl .fl-fav{right:0;top:0;width:36px;height:36px}
  .fl-fav svg{width:15px;height:15px}
  .fl-info{padding:0}
  .fl-name{font-size:15px}
  .fl-price{margin-top:4px;font-size:10.5px}
  .fl-actions{grid-column:1/-1;margin-top:10px}
  .fl-ctrl{right:auto;left:var(--m);bottom:auto;top:calc(52cqh + 8px + 2.04 * min(7.8cqw,4.4cqh) + 10px);flex-direction:row-reverse;gap:14px}
  .fl-fig{left:36%;bottom:4%;height:68%}
}
@container (width < 360px){ .fl-count{display:none} }

@media (max-width:979px), (max-aspect-ratio:37/25){
  .fl{height:max(100svh,770px)}
  .fl-qv{width:min(92vw,560px);max-height:92vh;max-height:92dvh}
  .fl-panel{grid-template-columns:1fr}
  .fl-qpic{min-height:30vh}
  .fl-qbody{padding:16px 18px 18px}
  .fl-qname{margin-top:10px}
  .fl-qdesc{margin-top:10px}
  .fl-qlist{margin-top:12px}
  .fl-qsize{padding-top:14px}
}
@media (prefers-reduced-motion:reduce){
  .fl *,.fl *::before,.fl *::after,.fl-qv::backdrop{transition-duration:.01ms !important}
}
`;

export default function FellgateSarprasHero({
  facilities = [],
  openCountByFacility = {},
  totalActiveTickets = 0,
  watchedIds = [],
  onToggleWatch,
  onReportFacility,
  onNavigateSection,
}) {
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const navRef = useRef(null);
  const colRef = useRef(null);
  const sideRef = useRef(null);
  const openerRef = useRef(null);
  const qvRef = useRef(null);
  const figRefs = useRef([]);
  const naturalAspectRef = useRef({});

  // Imperative motion refs (zero React re-renders during drag/ease RAF loop)
  const motionRef = useRef({
    p: 0,
    target: 0,
    W: 1,
    H: 1,
    navH: 76,
    colRight: 377,
    raf: 0,
    last: 0,
    current: -1,
    dragging: false,
    stacked: false,
    reduce: false,
    swapTimer: 0,
    closeTimer: 0,
  });

  // Refs to latest props/actions so imperative listeners never hold stale closures
  const facilitiesRef = useRef(facilities);
  facilitiesRef.current = facilities;
  const openCountRef = useRef(openCountByFacility);
  openCountRef.current = openCountByFacility;

  const [currentIdx, setCurrentIdx] = useState(0);
  const [displayedIdx, setDisplayedIdx] = useState(0);
  const [infoOut, setInfoOut] = useState(false);
  const [hintOff, setHintOff] = useState(false);
  const [activeNav, setActiveNav] = useState('catalog');
  const [qvIdx, setQvIdx] = useState(0);
  const [selectedUrgency, setSelectedUrgency] = useState('medium');
  const [srAnnouncement, setSrAnnouncement] = useState('');

  // Store imperative helper functions on a ref so JSX click handlers can invoke them directly
  const apiRef = useRef({
    go: () => {},
    goTo: () => {},
    openQv: () => {},
    closeQv: () => {},
    layout: () => {},
  });

  const N = facilities.length;

  useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const side = sideRef.current;
    const nav = navRef.current;
    const col = colRef.current;
    const qv = qvRef.current;
    if (!root || !stage || !facilitiesRef.current.length) return undefined;

    const m = motionRef.current;
    m.reduce =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    m.current = -1;
    m.raf = 0;
    m.last = 0;
    m.dragging = false;

    root.classList.add('is-live');

    function geo() {
      const r = stage.getBoundingClientRect();
      m.W = Math.max(1, r.width);
      m.H = Math.max(1, r.height);
      m.stacked = side ? getComputedStyle(side).display === 'none' : m.W < 960;
      if (nav) {
        m.navH = nav.getBoundingClientRect().height || Math.max(m.H * 0.085, 58);
      }
      if (col && !m.stacked) {
        const cr = col.getBoundingClientRect();
        m.colRight = Math.max(0, cr.right - r.left);
      } else {
        m.colRight = 0;
      }
    }

    function setLook(idx) {
      const items = facilitiesRef.current;
      if (!items.length) return;
      const first = m.current === -1;
      m.current = idx;
      const item = items[idx];
      const num = pad2(idx + 1);
      const count = openCountRef.current[item.id] ?? 0;

      setCurrentIdx(idx);
      setSrAnnouncement(`Alat ${num}: ${item.name}, ${count} Tiket Aktif`);

      if (m.swapTimer) {
        window.clearTimeout(m.swapTimer);
        m.swapTimer = 0;
      }

      if (first || m.reduce) {
        setDisplayedIdx(idx);
        setInfoOut(false);
      } else {
        setInfoOut(true);
        m.swapTimer = window.setTimeout(() => {
          m.swapTimer = 0;
          setDisplayedIdx(idx);
          setInfoOut(false);
        }, 190);
      }
    }

    function place() {
      const items = facilitiesRef.current;
      const count = items.length;
      if (!count) return;

      const W = m.W;
      const H = m.H;
      const stacked = m.stacked;
      const base = H * (stacked ? BASE_STACKED : BASE);
      const feet = H * (stacked ? 0.88 : 0.855);
      const horizon = feet - base * 0.58;

      let x0;
      let maxFwBase;
      if (!stacked) {
        const colRight = m.colRight || W * 0.042 + Math.max(272, Math.min(340, W * 0.22));
        x0 = Math.max(W * 0.46, colRight + Math.min(230, W * 0.19));
        const pad = Math.max(18, W * 0.015);
        const availHalfW = Math.max(100, x0 - colRight - pad);
        maxFwBase = Math.min(availHalfW * 2, W * 0.37);
      } else {
        x0 = W * (W < 500 ? 0.41 : 0.36);
        const availHalfW = Math.max(85, x0 - W * 0.042);
        maxFwBase = Math.min(availHalfW * 2, W * 0.74);
      }

      const maxFhBase = Math.max(120, feet - m.navH - (stacked ? 16 : 28));

      for (let i = 0; i < count; i++) {
        const el = figRefs.current[i];
        if (!el) continue;

        const q = mod(i - m.p, count);
        let dx;
        let s;
        let b;
        let o;
        let z;

        if (q > count - 1) {
          const u = q - (count - 1);
          if (u < 0.5) {
            const a = u * 2;
            dx = DX[5] + (DX[6] - DX[5]) * a;
            s = SC[5] + (SC[6] - SC[5]) * a;
            b = BL[5] + (BL[6] - BL[5]) * a;
            o = 1 - a;
            z = 5;
          } else {
            const c = (u - 0.5) * 2;
            dx = DX[0] + (DX[1] - DX[0]) * c;
            s = SC[0] + (SC[1] - SC[0]) * c;
            b = BL[0] + (BL[1] - BL[0]) * c;
            o = c;
            z = 200;
          }
        } else {
          const mappedQ = count === 5 ? q : (q / Math.max(1, count - 1)) * 4;
          dx = lerpAt(DX, mappedQ);
          s = lerpAt(SC, mappedQ);
          b = lerpAt(BL, mappedQ);
          o = 1;
          z = 100 - Math.round(mappedQ * 10);
        }

        const L = items[i];
        const ax = typeof L.ax === 'number' ? L.ax : 0.5;
        const rel = typeof L.rel === 'number' ? L.rel : 0.72;
        const imgEl = el.querySelector('img');
        if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0) {
          naturalAspectRef.current[L.id] = imgEl.naturalWidth / imgEl.naturalHeight;
        }
        const cfgAr = L.w && L.h ? L.w / L.h : 1;
        const ar = naturalAspectRef.current[L.id] || cfgAr;

        // Balance each facility cutout cleanly inside the studio stage without ever clipping or overlapping left card/header
        const maxFw = Math.min(maxFwBase, maxFwBase / (2 * Math.max(ax, 1 - ax)));
        let fh = Math.min(base * rel, maxFhBase);
        let fw = fh * ar;
        if (fw > maxFw) {
          fw = maxFw;
          fh = fw / ar;
        }

        const cx = x0 + dx * base;
        const bottom = horizon + (feet - horizon) * s;

        el.style.width = `${fw}px`;
        el.style.height = `${fh}px`;
        el.style.transform = `translate3d(${cx - ax * fw * s}px,${bottom - fh * s}px,0) scale(${s})`;
        const blur = (b * base) / 1000;
        el.style.filter = blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : 'none';
        el.style.opacity = o.toFixed(3);
        el.style.zIndex = String(z);

        if (mod(Math.round(q), count) === 0) {
          el.removeAttribute('data-back');
        } else {
          el.setAttribute('data-back', '');
        }
      }

      const idx = mod(Math.round(m.p), count);
      if (idx !== m.current) setLook(idx);
    }

    function tick(now) {
      m.raf = 0;
      if (!m.dragging) {
        const d = m.target - m.p;
        const dt = m.last ? Math.min(64, now - m.last) : 16.7;
        if (m.reduce || Math.abs(d) < 0.0015) {
          m.p = m.target;
        } else {
          m.p += d * (1 - Math.pow(0.89, dt / 16.7));
        }
      }
      m.last = now;
      place();
      if (!m.dragging && m.p !== m.target) {
        m.raf = window.requestAnimationFrame(tick);
      } else {
        m.last = 0;
      }
    }

    function kick() {
      if (!m.raf) m.raf = window.requestAnimationFrame(tick);
    }

    function touched() {
      setHintOff(true);
    }

    function go(dir) {
      m.target = Math.round(m.target) + dir;
      touched();
      kick();
    }

    function goTo(i) {
      const count = facilitiesRef.current.length;
      if (!count) return;
      const cur = mod(Math.round(m.target), count);
      const fwd = mod(i - cur, count);
      m.target = Math.round(m.target) + (fwd <= count / 2 ? fwd : fwd - count);
      touched();
      kick();
    }

    function openQv(idxOverride) {
      if (!qv) return;
      if (m.closeTimer) {
        window.clearTimeout(m.closeTimer);
        m.closeTimer = 0;
      }
      const idx = typeof idxOverride === 'number' ? idxOverride : Math.max(0, m.current);
      setQvIdx(idx);
      setSelectedUrgency('medium');
      if (!qv.open) qv.showModal();
      void qv.offsetWidth;
      qv.classList.add('is-open');
    }

    function closeQv(restoreFocus = true, immediate = false) {
      if (!qv || !qv.open) return;
      if (m.closeTimer) {
        window.clearTimeout(m.closeTimer);
        m.closeTimer = 0;
      }
      if (immediate || m.reduce) {
        qv.classList.remove('is-open');
        qv.close();
        if (restoreFocus && openerRef.current) openerRef.current.focus();
        return;
      }
      if (!qv.classList.contains('is-open')) return;
      qv.classList.remove('is-open');
      m.closeTimer = window.setTimeout(() => {
        m.closeTimer = 0;
        if (qv.open) qv.close();
        if (restoreFocus && openerRef.current) openerRef.current.focus();
      }, 300);
    }

    function layout() {
      geo();
      place();
    }

    apiRef.current = { go, goTo, openQv, closeQv, layout };

    /* ---------- Pointer Drag & Back-Click ---------- */
    let sx = 0;
    let sy = 0;
    let sp = 0;
    let moved = 0;
    let lastX = 0;
    let lastT = 0;
    let vel = 0;
    let pid = null;

    function unit() {
      return Math.max(40, (DX[2] - DX[1]) * m.H * (m.stacked ? BASE_STACKED : BASE));
    }

    function release(e, tap) {
      pid = null;
      if (m.dragging) {
        m.dragging = false;
        stage.classList.remove('is-dragging');
        if (!tap || e.timeStamp - lastT > 80) vel = 0;
        m.target = Math.round(m.p + Math.max(-0.6, Math.min(0.6, vel * 0.18)));
        kick();
      } else if (tap && moved < 6) {
        const f = e.target && e.target.closest ? e.target.closest('.fl-fig[data-back]') : null;
        if (f) goTo(Number(f.getAttribute('data-i')));
      }
    }

    function onPointerDown(e) {
      if (e.button) return;
      pid = e.pointerId;
      sx = lastX = e.clientX;
      sy = e.clientY;
      sp = m.p;
      moved = 0;
      vel = 0;
      lastT = e.timeStamp;
    }

    function onPointerMove(e) {
      if (e.pointerId !== pid) return;
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) {
        release(e, false);
        return;
      }
      let dx = e.clientX - sx;
      moved = Math.max(moved, Math.abs(dx), Math.abs(e.clientY - sy));
      if (!m.dragging && Math.abs(dx) > 6) {
        m.dragging = true;
        stage.classList.add('is-dragging');
        touched();
        sp = m.p;
        sx = lastX = e.clientX;
        dx = 0;
        try {
          stage.setPointerCapture(pid);
        } catch {
          // Scripted pointer events may not have a pointer to capture
        }
      }
      if (!m.dragging) return;
      const u = unit();
      m.p = sp - dx / u;
      const dt = Math.max(1, e.timeStamp - lastT);
      vel = 0.7 * vel + 0.3 * ((-(e.clientX - lastX) / u / dt) * 1000);
      lastX = e.clientX;
      lastT = e.timeStamp;
      kick();
    }

    function onPointerUp(e) {
      if (e.pointerId === pid) release(e, true);
    }

    function onPointerCancel(e) {
      if (e.pointerId === pid) release(e, false);
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowRight') {
        go(1);
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        go(-1);
        e.preventDefault();
      }
    }

    function onDialogCancel(e) {
      e.preventDefault();
      closeQv(true);
    }

    function onDialogClick(e) {
      if (e.target === qv) closeQv(true);
    }

    stage.addEventListener('pointerdown', onPointerDown);
    stage.addEventListener('pointermove', onPointerMove);
    stage.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointercancel', onPointerCancel);
    stage.addEventListener('keydown', onKeyDown);
    if (qv) {
      qv.addEventListener('cancel', onDialogCancel);
      qv.addEventListener('click', onDialogClick);
    }

    // Optional URL params (?look=1..5 and ?qv=1) matching Fellgate spec
    const lookMatch = /[?&]look=(\d)/.exec(window.location.search);
    if (lookMatch) {
      const idx = Math.max(1, Math.min(facilitiesRef.current.length, Number(lookMatch[1]))) - 1;
      m.p = m.target = idx;
    }

    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(layout);
      ro.observe(stage);
    }

    let fontsDisposed = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!fontsDisposed) layout();
      });
    }

    layout();

    if (/[?&]qv=1/.test(window.location.search)) {
      openQv(mod(Math.round(m.p), facilitiesRef.current.length));
    }

    return () => {
      fontsDisposed = true;
      if (m.raf) {
        window.cancelAnimationFrame(m.raf);
        m.raf = 0;
      }
      if (m.swapTimer) {
        window.clearTimeout(m.swapTimer);
        m.swapTimer = 0;
      }
      if (m.closeTimer) {
        window.clearTimeout(m.closeTimer);
        m.closeTimer = 0;
      }
      if (ro) ro.disconnect();
      window.removeEventListener('resize', layout);
      window.removeEventListener('load', layout);
      stage.removeEventListener('pointerdown', onPointerDown);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointercancel', onPointerCancel);
      stage.removeEventListener('keydown', onKeyDown);
      if (qv) {
        qv.removeEventListener('cancel', onDialogCancel);
        qv.removeEventListener('click', onDialogClick);
        qv.classList.remove('is-open');
        if (qv.open) qv.close();
      }
      stage.classList.remove('is-dragging');
      root.classList.remove('is-live');
    };
  }, [N]);

  if (!N) return null;

  const safeCurrentIdx = mod(currentIdx, N);
  const safeDisplayedIdx = mod(displayedIdx, N);
  const safeQvIdx = mod(qvIdx, N);

  const currentFacility = facilities[safeCurrentIdx];
  const displayedFacility = facilities[safeDisplayedIdx];
  const qvFacility = facilities[safeQvIdx];

  const displayedOpenCount = openCountByFacility[displayedFacility.id] ?? 0;
  const qvOpenCount = openCountByFacility[qvFacility.id] ?? 0;
  const currentWatched = checkWatched(watchedIds, currentFacility.id);

  function handleNav(sectionId) {
    setActiveNav(sectionId);
    onNavigateSection?.(sectionId);
  }

  function handleStageImageLoad(facilityId, e) {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      naturalAspectRef.current[facilityId] = img.naturalWidth / img.naturalHeight;
      apiRef.current.layout();
    }
  }

  function handleQuickReport() {
    onReportFacility?.(currentFacility.id, 'medium');
  }

  function handleDialogSubmitReport() {
    apiRef.current.closeQv(false, true);
    onReportFacility?.(qvFacility.id, selectedUrgency);
  }

  return (
    <section
      ref={rootRef}
      className="fl"
      aria-label="Katalog Sarpras Sekolah SMK RPL — Pilih fasilitas untuk melaporkan kerusakan"
    >
      <style>{HERO_CSS}</style>

      {/* Header */}
      <header ref={navRef} className="fl-nav">
        <a
          className="fl-brand"
          href="#catalog"
          onClick={(e) => {
            e.preventDefault();
            handleNav('catalog');
          }}
        >
          SARPRAS
        </a>

        <nav className="fl-links" aria-label="Navigasi Utama">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={activeNav === item.id ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav(item.id);
              }}
            >
              <span>{item.num}</span>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="fl-tools fl-label">
          <span className="fl-locale">SMK RPL</span>
          <button type="button" onClick={handleQuickReport}>
            Lapor Cepat
          </button>
          <button
            type="button"
            className="fl-cart"
            onClick={() => handleNav('tickets')}
          >
            Tiket <b>{totalActiveTickets}</b>
          </button>
        </div>
      </header>

      {/* Studio Depth Stage */}
      <div
        ref={stageRef}
        className="fl-stage"
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Lima fasilitas sekolah dalam satu garis kedalaman. Geser ke samping atau gunakan tombol panah untuk memilih alat."
      >
        {facilities.map((facility, idx) => (
          <div
            key={facility.id}
            ref={(el) => {
              figRefs.current[idx] = el;
            }}
            className="fl-fig"
            data-i={idx}
          >
            <img
              src={facility.image}
              width={facility.w || 800}
              height={facility.h || 800}
              alt={`${facility.name} — ${facility.category}`}
              decoding="async"
              onLoad={(e) => handleStageImageLoad(facility.id, e)}
            />
          </div>
        ))}
      </div>

      {/* Left Column: Eyebrow, H1, Floating Facility Card */}
      <div ref={colRef} className="fl-col">
        <p className="fl-eyebrow fl-label">SMK RPL / Sarpras Sekolah</p>
        <h1 className="fl-h1">
          Lapor Cepat,
          <br />
          Tuntas Tepat.
        </h1>

        <aside className="fl-card" aria-label="Fasilitas terpilih">
          <div
            className="fl-tile"
            onClick={(e) => {
              if (!e.target.closest('.fl-fav')) apiRef.current.openQv();
            }}
          >
            {facilities.map((facility, idx) => (
              <img
                key={facility.id}
                className={`fl-shot${idx === safeCurrentIdx ? ' is-on' : ''}`}
                src={facility.image}
                width={facility.w || 800}
                height={facility.h || 800}
                alt=""
                decoding="async"
              />
            ))}
            <button
              type="button"
              className="fl-fav"
              aria-pressed={currentWatched ? 'true' : 'false'}
              aria-label={
                currentWatched
                  ? `Hapus ${currentFacility.name} dari pantauan`
                  : `Pantau ${currentFacility.name}`
              }
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatch?.(currentFacility.id);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20.5 4.6 13.4a4.9 4.9 0 0 1 0-7 4.8 4.8 0 0 1 6.9 0l.5.5.5-.5a4.8 4.8 0 0 1 6.9 0 4.9 4.9 0 0 1 0 7Z" />
              </svg>
            </button>
          </div>

          <div className={`fl-info${infoOut ? ' is-out' : ''}`}>
            <span className="fl-name">{displayedFacility.name}</span>
            <span className="fl-price">
              <strong>{displayedOpenCount} Tiket Aktif</strong> · {displayedFacility.category}
            </span>
          </div>

          <div className="fl-actions">
            <button
              ref={openerRef}
              type="button"
              className="fl-quick fl-line"
              aria-haspopup="dialog"
              aria-label={`Detail Alat: ${currentFacility.name}`}
              onClick={() => apiRef.current.openQv()}
            >
              Detail Alat
            </button>
            <button
              type="button"
              className="fl-buy fl-dark"
              onClick={() => onReportFacility?.(currentFacility.id, 'medium')}
            >
              <span>Lapor Rusak</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Top Right Supporting Copy */}
      <div ref={sideRef} className="fl-side">
        <p className="fl-label">Lima Fasilitas / Satu Alur</p>
        <p className="fl-sub">
          Pilih alat atau fasilitas sekolah yang bermasalah, unggah foto kerusakan langsung dari HP, dan pantau perbaikan hingga tuntas.
        </p>
      </div>

      {/* Bottom Right Depth Controls */}
      <div className="fl-ctrl">
        <span className={`fl-hint fl-label${hintOff ? ' is-off' : ''}`}>
          Geser Untuk Pilih
        </span>
        <span className="fl-count fl-label">
          <b>{pad2(safeCurrentIdx + 1)}</b> / {pad2(N)}
        </span>
        <span className="fl-ticks">
          {facilities.map((facility, idx) => (
            <button
              key={facility.id}
              type="button"
              className="fl-tick"
              aria-current={idx === safeCurrentIdx ? 'true' : 'false'}
              aria-label={`Tampilkan Alat ${idx + 1}: ${facility.name}`}
              onClick={() => apiRef.current.goTo(idx)}
            />
          ))}
        </span>
        <span className="fl-arrows">
          <button
            type="button"
            className="fl-arrow fl-line"
            aria-label="Fasilitas Sebelumnya"
            onClick={() => apiRef.current.go(-1)}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <button
            type="button"
            className="fl-arrow fl-line"
            aria-label="Fasilitas Berikutnya"
            onClick={() => apiRef.current.go(1)}
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </span>
      </div>

      {/* Native <dialog> Quick View */}
      <dialog ref={qvRef} className="fl-qv" aria-labelledby="fl-qname">
        <div className="fl-panel">
          <div className="fl-qpic">
            {facilities.map((facility, idx) => (
              <img
                key={facility.id}
                className={`fl-qshot${idx === safeQvIdx ? ' is-on' : ''}`}
                src={facility.image}
                width={facility.w || 800}
                height={facility.h || 800}
                alt=""
                decoding="async"
              />
            ))}
          </div>

          <div className="fl-qbody">
            <div className="fl-qtop">
              <span className="fl-qlook fl-label">
                Alat {pad2(safeQvIdx + 1)} / {pad2(N)}
              </span>
              <button
                type="button"
                className="fl-close fl-line"
                aria-label="Tutup Detail Alat"
                onClick={() => apiRef.current.closeQv(true)}
              >
                <svg viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="m1.5 1.5 10 10M11.5 1.5l-10 10" />
                </svg>
              </button>
            </div>

            <h2 className="fl-qname" id="fl-qname">
              {qvFacility.name}
            </h2>

            <p className="fl-qprice">
              <strong>{qvOpenCount} Tiket Aktif</strong> · {qvFacility.category}
            </p>

            <p className="fl-qdesc">{qvFacility.desc}</p>

            <ul className="fl-qlist">
              {(qvFacility.facts || []).slice(0, 3).map(([label, value], k) => (
                <li key={k}>
                  <b>{label}</b>
                  <span>{value}</span>
                </li>
              ))}
            </ul>

            <p className="fl-qsize fl-label">Tingkat Urgensi</p>
            <div className="fl-sizes" role="group" aria-label="Tingkat Urgensi">
              {URGENCY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="fl-size"
                  data-urgency={opt.id}
                  aria-pressed={selectedUrgency === opt.id ? 'true' : 'false'}
                  onClick={() => setSelectedUrgency(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="fl-qbuy fl-dark"
              onClick={handleDialogSubmitReport}
            >
              <span>Buat Tiket Kerusakan</span>
            </button>

            <p className="fl-qnote fl-label">
              Foto kerusakan bisa langsung diambil dari kamera HP
            </p>
          </div>
        </div>
      </dialog>

      <p className="fl-sr" aria-live="polite">
        {srAnnouncement}
      </p>
    </section>
  );
}
