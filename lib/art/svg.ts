// lib/art/svg.ts
export type Variant = "neige" | "miel" | "guirlande" | "etoiles";

export const PALETTE = {
  miel: "#F2B33D", mielFonce: "#C9821C", rouge: "#C8323C", sapin: "#1F5E3A",
  creme: "#FFF8EC", brun: "#8A5A2B", brunFonce: "#4A2E16", nuit: "#1D2B53", rose: "#E8799A",
};

const FONT_TITLE = "'Playfair Display', Georgia, 'DejaVu Serif', serif";
const FONT_HAND = "'Caveat', 'Comic Sans MS', cursive";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Pseudo-aléatoire stable : même dessin à chaque génération
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function snowflakes(n: number, w: number, h: number, seed = 7, color = "#fff") {
  const r = rng(seed); let out = "";
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, s = 2 + r() * 5, o = 0.4 + r() * 0.6;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="${color}" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
}

function tree(x: number, y: number, s: number, snowy = true) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-12" y="0" width="24" height="34" fill="${PALETTE.brunFonce}"/>
    <path d="M0 -170 L62 -70 L36 -70 L88 0 L-88 0 L-36 -70 L-62 -70 Z" fill="${PALETTE.sapin}"/>
    ${snowy ? `<path d="M0 -170 L30 -122 Q15 -112 0 -124 Q-15 -112 -30 -122 Z" fill="#fff"/>
    <path d="M-50 -66 Q-25 -56 0 -64 Q25 -56 50 -66 L36 -70 L-36 -70 Z" fill="#fff" opacity=".9"/>` : ""}
  </g>`;
}

function heart(x: number, y: number, s: number, color = PALETTE.rouge) {
  return `<path transform="translate(${x} ${y}) scale(${s})"
    d="M0 30 C-42 2 -40 -36 0 -14 C40 -36 42 2 0 30 Z" fill="${color}"/>`;
}

function holly(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="-22" cy="0" rx="26" ry="11" transform="rotate(-25 -22 0)" fill="${PALETTE.sapin}"/>
    <ellipse cx="22" cy="0" rx="26" ry="11" transform="rotate(25 22 0)" fill="${PALETTE.sapin}"/>
    <circle cx="-6" cy="-8" r="8" fill="${PALETTE.rouge}"/><circle cx="7" cy="-10" r="8" fill="${PALETTE.rouge}"/>
    <circle cx="0" cy="2" r="8" fill="${PALETTE.rouge}"/>
  </g>`;
}

function bee(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="-6" cy="-14" rx="10" ry="14" fill="#fff" opacity=".85"/>
    <ellipse cx="8" cy="-14" rx="10" ry="14" fill="#fff" opacity=".85"/>
    <ellipse cx="0" cy="0" rx="18" ry="12" fill="${PALETTE.miel}"/>
    <rect x="-5" y="-11" width="5" height="22" fill="${PALETTE.brunFonce}"/>
    <rect x="6" y="-11" width="5" height="22" fill="${PALETTE.brunFonce}"/>
    <circle cx="14" cy="-3" r="2.5" fill="${PALETTE.brunFonce}"/>
  </g>`;
}

function garland(y: number, w: number, sag = 90) {
  const cols = [PALETTE.rouge, PALETTE.miel, "#5FB4E8", PALETTE.rose, "#7BD389"];
  let bulbs = "";
  for (let seg = 0; seg < 2; seg++) {
    const x0 = seg * (w / 2), x1 = x0 + w / 2, cx = (x0 + x1) / 2;
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      const bx = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t ** 2 * x1;
      const by = (1 - t) ** 2 * y + 2 * (1 - t) * t * (y + sag) + t ** 2 * y;
      const c = cols[(i + seg) % cols.length];
      bulbs += `<circle cx="${bx.toFixed(1)}" cy="${(by + 16).toFixed(1)}" r="22" fill="${c}" opacity=".25"/>
        <rect x="${(bx - 5).toFixed(1)}" y="${(by - 2).toFixed(1)}" width="10" height="8" fill="#555"/>
        <ellipse cx="${bx.toFixed(1)}" cy="${(by + 16).toFixed(1)}" rx="9" ry="13" fill="${c}"/>`;
    }
  }
  return `<path d="M0 ${y} Q${w / 4} ${y + sag} ${w / 2} ${y} Q${(3 * w) / 4} ${y + sag} ${w} ${y}"
    stroke="${PALETTE.sapin}" stroke-width="6" fill="none"/>${bulbs}`;
}

// ── Notre ourson original (pas le design Disney) ──
function bear(x: number, y: number, s: number, fur: string, acc: "bonnet" | "noeud", flip = false) {
  const D = PALETTE.brunFonce, CREAM = "#F7E3C0", PINK = "#F2B8A0";
  const hat = acc === "bonnet"
    ? `<path d="M-100 -110 Q-20 -275 130 -215 Q70 -170 100 -110 Z" fill="${PALETTE.rouge}"/>
       <circle cx="134" cy="-214" r="24" fill="#fff"/>
       <rect x="-112" y="-128" width="224" height="40" rx="20" fill="#fff"/>`
    : `<path d="M62 -128 l-46 -28 v56 z M62 -128 l46 -28 v56 z" fill="${PALETTE.rose}"/>
       <circle cx="62" cy="-128" r="12" fill="#D25A80"/>`;
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
    <ellipse cx="0" cy="150" rx="120" ry="138" fill="${fur}"/>
    <ellipse cx="0" cy="172" rx="76" ry="90" fill="${CREAM}"/>
    <ellipse cx="-62" cy="280" rx="48" ry="28" fill="${fur}"/><ellipse cx="62" cy="280" rx="48" ry="28" fill="${fur}"/>
    <ellipse cx="-62" cy="284" rx="26" ry="15" fill="${PINK}"/><ellipse cx="62" cy="284" rx="26" ry="15" fill="${PINK}"/>
    <ellipse cx="-108" cy="140" rx="34" ry="58" transform="rotate(28 -108 140)" fill="${fur}"/>
    <ellipse cx="108" cy="140" rx="34" ry="58" transform="rotate(-28 108 140)" fill="${fur}"/>
    <path d="M-98 74 Q0 118 98 74 L98 102 Q0 146 -98 102 Z" fill="${acc === "bonnet" ? PALETTE.sapin : PALETTE.rouge}"/>
    <rect x="38" y="92" width="30" height="78" rx="9" fill="${acc === "bonnet" ? PALETTE.sapin : PALETTE.rouge}"/>
    <circle cx="-88" cy="-98" r="42" fill="${fur}"/><circle cx="88" cy="-98" r="42" fill="${fur}"/>
    <circle cx="-88" cy="-98" r="22" fill="${PINK}"/><circle cx="88" cy="-98" r="22" fill="${PINK}"/>
    <circle cx="0" cy="-20" r="116" fill="${fur}"/>
    <ellipse cx="0" cy="26" rx="56" ry="42" fill="${CREAM}"/>
    <ellipse cx="0" cy="6" rx="19" ry="13" fill="${D}"/>
    <path d="M-22 40 Q0 60 22 40" stroke="${D}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="-42" cy="-36" r="11" fill="${D}"/><circle cx="42" cy="-36" r="11" fill="${D}"/>
    <circle cx="-38" cy="-40" r="3.5" fill="#fff"/><circle cx="46" cy="-40" r="3.5" fill="#fff"/>
    <circle cx="-72" cy="16" r="17" fill="#F08C8C" opacity=".45"/><circle cx="72" cy="16" r="17" fill="#F08C8C" opacity=".45"/>
    ${hat}
  </g>`;
}

function honeyPot(x: number, y: number, s: number) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="96" rx="80" ry="12" fill="#000" opacity=".15"/>
    <path d="M-70 -60 Q-100 40 -62 92 L62 92 Q100 40 70 -60 Z" fill="${PALETTE.mielFonce}"/>
    <path d="M-48 -50 Q-70 30 -42 80" stroke="#fff" stroke-width="10" opacity=".25" fill="none" stroke-linecap="round"/>
    <rect x="-82" y="-84" width="164" height="32" rx="14" fill="${PALETTE.brun}"/>
    <path d="M-70 -54 q8 48 18 0 q10 64 26 0 q10 38 24 0 q12 52 26 0 L70 -54 Z" fill="${PALETTE.miel}"/>
    <rect x="-52" y="4" width="104" height="46" rx="10" fill="${PALETTE.creme}"/>
    <text x="0" y="37" text-anchor="middle" font-family="${FONT_TITLE}" font-size="30" font-weight="700" fill="${PALETTE.brunFonce}">MIEL</text>
  </g>`;
}

// ═════════════ COUVERTURE (1200 × 1600) ═════════════
export function coverSvg(opts: { nameA: string; nameB: string; year: number }) {
  const W = 1200, H = 1600;
  const names = `${esc(opts.nameA)} &amp; ${esc(opts.nameB)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#14204A"/><stop offset=".55" stop-color="#2E4A86"/><stop offset="1" stop-color="#8FB3D9"/>
    </linearGradient>
    <radialGradient id="glow" cx=".5" cy=".7" r=".5">
      <stop offset="0" stop-color="${PALETTE.miel}" stop-opacity=".55"/><stop offset="1" stop-color="${PALETTE.miel}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${snowflakes(60, W, 700, 3, "#FFF6D8")}
  <circle cx="960" cy="470" r="70" fill="#FFF3C4"/><circle cx="990" cy="450" r="70" fill="#2A4480"/>
  <rect x="${W / 2 - 520}" y="560" width="1040" height="760" fill="url(#glow)"/>
  ${tree(120, 1120, 1.5)}${tree(260, 1180, 1.1)}${tree(1080, 1120, 1.6)}${tree(950, 1190, 1.05)}
  <path d="M0 1180 Q300 1080 600 1170 Q900 1260 1200 1150 L1200 1600 L0 1600 Z" fill="#EAF3FB"/>
  <path d="M0 1300 Q400 1230 700 1300 Q1000 1370 1200 1290 L1200 1600 L0 1600 Z" fill="#fff"/>
  ${garland(40, W, 110)}
  <text x="${W / 2}" y="300" text-anchor="middle" font-family="${FONT_TITLE}" font-size="118" font-weight="700"
        fill="${PALETTE.creme}" stroke="${PALETTE.brunFonce}" stroke-width="3" paint-order="stroke">Notre Histoire</text>
  <text x="${W / 2}" y="380" text-anchor="middle" font-family="${FONT_HAND}" font-size="56" fill="${PALETTE.miel}">écrite à deux, au coin du feu</text>
  ${heart(600, 640, 1.6)}${heart(560, 590, 0.7, PALETTE.rose)}${heart(648, 580, 0.5, PALETTE.miel)}
  ${bee(330, 660, 1.4)}${bee(880, 720, 1.1)}
  ${bear(400, 900, 1.05, "#D99A4E", "bonnet")}
  ${bear(800, 910, 1.0, "#E8B36A", "noeud", true)}
  ${honeyPot(600, 1205, 1.05)}
  ${holly(80, 1510, 1.4)}${holly(1120, 1510, 1.4)}
  <rect x="270" y="1440" width="660" height="100" rx="50" fill="${PALETTE.rouge}"/>
  <text x="${W / 2}" y="1508" text-anchor="middle" font-family="${FONT_HAND}" font-size="58" fill="${PALETTE.creme}">${names} · Noël ${opts.year}</text>
  ${snowflakes(90, W, H, 11)}
</svg>`;
}

// ═════════════ FONDS DE PAGES (1200 × 1600) ═════════════
export function pageSvg(variant: Variant, seed = 1) {
  const W = 1200, H = 1600;
  const frame = `<rect x="40" y="40" width="${W - 80}" height="${H - 80}" rx="36" fill="none" stroke="${PALETTE.mielFonce}" stroke-width="6"/>
    <rect x="58" y="58" width="${W - 116}" height="${H - 116}" rx="26" fill="none" stroke="${PALETTE.miel}" stroke-width="2" stroke-dasharray="10 10"/>`;
  const paper = (c: string) => `<rect width="${W}" height="${H}" fill="${c}"/>`;
  let deco = "";

  if (variant === "neige") {
    deco = `${paper("#F7FBFF")}
      <path d="M0 1420 Q300 1350 600 1420 Q900 1490 1200 1400 L1200 1600 L0 1600 Z" fill="#E3EEF8"/>
      ${tree(110, 1460, 0.8)}${tree(1090, 1470, 0.9)}${tree(980, 1500, 0.6)}
      ${snowflakes(70, W, H, seed, "#BBD3EA")}`;
  } else if (variant === "miel") {
    deco = `${paper(PALETTE.creme)}
      <defs><pattern id="hex" width="60" height="104" patternUnits="userSpaceOnUse">
        <path d="M30 0 L60 17 L60 52 L30 69 L0 52 L0 17 Z M30 69 L30 104" fill="none" stroke="${PALETTE.miel}" stroke-width="3" opacity=".35"/>
      </pattern></defs>
      <rect x="0" y="1150" width="420" height="450" fill="url(#hex)"/>
      <rect x="820" y="0" width="380" height="380" fill="url(#hex)"/>
      <path d="M0 0 H1200 V40 q-40 0 -50 60 q-10 -60 -60 -60 q-30 0 -40 90 q-12 -90 -70 -90 H0 Z" fill="${PALETTE.miel}" opacity=".9"/>
      ${honeyPot(1060, 1440, 0.7)}${bee(200, 260, 1.1)}${bee(1000, 600, 0.8)}`;
  } else if (variant === "guirlande") {
    deco = `${paper("#FFF9F2")}
      ${garland(60, W, 90)}
      ${holly(110, 1500, 1.3)}${holly(1090, 1500, 1.3)}
      ${heart(600, 1520, 0.9)}`;
  } else {
    deco = `<rect width="${W}" height="${H}" fill="${PALETTE.nuit}"/>
      ${snowflakes(140, W, H, seed, "#FFF3C4")}
      <circle cx="1040" cy="170" r="60" fill="#FFF3C4"/><circle cx="1068" cy="150" r="60" fill="${PALETTE.nuit}"/>
      ${tree(120, 1520, 0.9, true)}${tree(1080, 1530, 1.0, true)}
      <rect x="120" y="180" width="960" height="1220" rx="40" fill="${PALETTE.creme}" opacity=".96"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${deco}${frame}</svg>`;
}

export const svgToDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
