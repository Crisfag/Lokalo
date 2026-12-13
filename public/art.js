// Icônes au trait (24 px, trait 2) et illustrations de catégories en ligne claire (64 px, trait noir, aplats).
(() => {
const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  heart: '<path d="M12 20s-7.2-4.5-9.3-8.8A4.9 4.9 0 0 1 12 6.4a4.9 4.9 0 0 1 9.3 4.8C19.2 15.5 12 20 12 20z"/>',
  bag: '<path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.6 2.2H4.4z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  large: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  compact: '<rect x="3.5" y="3.5" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="3.5" width="4.5" height="4.5" rx="1"/><rect x="16" y="3.5" width="4.5" height="4.5" rx="1"/><rect x="3.5" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="16" y="9.75" width="4.5" height="4.5" rx="1"/><rect x="3.5" y="16" width="4.5" height="4.5" rx="1"/><rect x="9.75" y="16" width="4.5" height="4.5" rx="1"/><rect x="16" y="16" width="4.5" height="4.5" rx="1"/>',
  list: '<rect x="3.5" y="4.5" width="5" height="5" rx="1.2"/><rect x="3.5" y="14.5" width="5" height="5" rx="1.2"/><path d="M11.5 6h9M11.5 9h6M11.5 16h9M11.5 19h6"/>',
  filter: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  chat: '<path d="M4.5 5.5h15a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-5.5 4v-4h0a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  star: '<path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  bolt: '<path d="M13.5 3 5 14h6.2L10.5 21 19 10h-6.2z"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  tag: '<path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8.4 8.4a1 1 0 0 1 0 1.4l-7.7 7.7a1 1 0 0 1-1.4 0z"/><circle cx="8.3" cy="8.3" r="1.4"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.3 3 7.6 7 9.5 4-1.9 7-5.2 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6.5"/>',
  left: '<path d="m15 5-7 7 7 7"/>', right: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m5 9 7 7 7-7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  home: '<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
  box: '<path d="M4 8 12 4l8 4v8.5L12 20.5 4 16.5z"/><path d="m4 8 8 4 8-4M12 12v8.5"/>',
  euro: '<path d="M17.5 6.6A7 7 0 1 0 17.5 17.4"/><path d="M4.5 10h9M4.5 14h9"/>',
  inbox: '<path d="M4 13.5 6.5 5h11l2.5 8.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 13.5h4.5l1.2 2.5h4.6l1.2-2.5H20"/>',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M6.5 7l.9 12.2a1 1 0 0 0 1 .8h7.2a1 1 0 0 0 1-.8L17.5 7"/>',
  camera: '<path d="M4 8.5h3.2L9 6h6l1.8 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.5" r="3.4"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.4 2.4 3.5 5.3 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.3-3.5-8.5S9.6 5.9 12 3.5z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .9-1 1.6v.4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  piggy: '<path d="M4.6 13a7 5.6 0 0 1 12.6-3.4h1.3l-.4 2h1.4v3.4h-1.6a7 5.6 0 0 1-2.4 2.3V20h-2.6v-1.4h-3V20H7.3v-2.4A5.6 5.6 0 0 1 4.6 13z"/><path d="M9.5 8.6l-.6-3 2.6 1.8M10.2 10.5h3"/><circle cx="15.2" cy="12" r=".7" fill="currentColor" stroke="none"/>',
  bank: '<path d="M3.5 9.5 12 4l8.5 5.5z"/><path d="M5.5 10v7M10 10v7M14 10v7M18.5 10v7M3.5 20h17"/>',
};
window.icon = (name, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;

// Ligne claire : trait #141414 de 2.5, aplats francs, pas de dégradé.
const K = 'stroke="#141414" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';
const A = {
  piggy: `<circle ${K} fill="#FFD21A" cx="33" cy="10" r="6.5"/><path ${K} fill="none" d="M31 10h4"/><path ${K} fill="#FF8FB1" d="M8 36c0-10 10-17 23-17 8 0 14 2.6 18 7h5l-1 5h5v10h-5c-2 3-4.6 5-8 6.4V55h-8v-4h-12v4h-8v-6.5C11 46 8 41.5 8 36z"/><path ${K} fill="#FF8FB1" d="M22 20.5 20 12l9 6"/><path ${K} fill="none" d="M27 25h11"/><circle cx="46" cy="33" r="2" fill="#141414"/><path ${K} fill="none" d="M8 34c-3 0-5-2-4-5"/>`,
  diy: `<path ${K} fill="#FFD21A" d="M8 20h30a7 7 0 0 1 0 14H26l-4 20H11l4-20h-7z"/><path ${K} fill="#141414" d="M12 42h9l-1.6 8h-9z"/><path ${K} fill="#C9CED6" d="M45 23h7v8h-7z"/><path ${K} fill="#fff" d="M52 25.5h7v3h-7z"/><circle ${K} fill="#E5372A" cx="22" cy="27" r="2.5"/>`,
  garden: `<path ${K} fill="#3DBE6E" d="M12 30h26v20a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5z"/><path ${K} fill="#3DBE6E" d="m38 36 15-13 4.5 4.5L42 41z"/><path ${K} fill="#fff" d="m52.5 20.5 7 7-3 2-6-6z"/><path ${K} fill="none" d="M17 30c0-9 16-9 16 0"/><path ${K} fill="#9BE06E" d="M6 16c7-9 17-8 19-5-3 8-13 9-19 5z"/><path ${K} fill="none" d="M9 15c5-1 9-2 13-4"/>`,
  cleaning: `<path ${K} fill="#5AA9FF" d="M20 26h20l3.5 27a4 4 0 0 1-4 4.5H20.5a4 4 0 0 1-4-4.5z"/><path ${K} fill="#fff" d="M23 14h15v12H23z"/><path ${K} fill="#E5372A" d="M38 16h11l-4.5 7H38z"/><path ${K} fill="#FFD21A" d="M23 37h17v9H23z"/><circle ${K} fill="#fff" cx="54" cy="11" r="3"/><circle ${K} fill="#fff" cx="58" cy="21" r="2"/>`,
  moving: `<path ${K} fill="#E8B36A" d="M8 24 32 13l24 11v26L32 61 8 50z"/><path ${K} fill="#D49A4E" d="M32 35v26L8 50V24z"/><path ${K} fill="none" d="m8 24 24 11 24-11"/><path ${K} fill="#FFD21A" d="m20 18.5 24 11v8l-5 2.3v-8L15 21z"/>`,
  party: `<path ${K} fill="none" d="M4 12c18 10 38 10 56 0"/><path ${K} fill="#E5372A" d="m10 15 5 11 4-9z"/><path ${K} fill="#FFD21A" d="m24 19 4 11 5-10z"/><path ${K} fill="#5AA9FF" d="m38 19 4 11 5-11z"/><ellipse ${K} fill="#E5372A" cx="22" cy="44" rx="8" ry="10"/><path ${K} fill="none" d="M22 54c-2 4 2 6 0 9"/><ellipse ${K} fill="#3DBE6E" cx="44" cy="43" rx="7" ry="9"/><path ${K} fill="none" d="M44 52c2 4-2 6 0 10"/>`,
  sport: `<circle ${K} fill="#fff" cx="16" cy="44" r="11"/><circle ${K} fill="#fff" cx="49" cy="44" r="11"/><path ${K} fill="none" d="m16 44 10-17h17l6 17M26 27l9 17h-19M35 44l8-17M23 21h8M43 27l-2-7h6"/><circle ${K} fill="#FFD21A" cx="35" cy="44" r="3"/>`,
  photo: `<path ${K} fill="#FFD21A" d="M7 22h12l4-6h18l4 6h12a3 3 0 0 1 3 3v26a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V25a3 3 0 0 1 3-3z"/><circle ${K} fill="#fff" cx="32" cy="37" r="12"/><circle ${K} fill="#5AA9FF" cx="32" cy="37" r="6.5"/><path ${K} fill="#E5372A" d="M10 26h6v4h-6z"/>`,
  camping: `<path ${K} fill="#3DBE6E" d="M32 10 6 54h52z"/><path ${K} fill="#2A8F52" d="M32 10 22 54h20z"/><path ${K} fill="#141414" d="M32 32 26 54h12z"/><path ${K} fill="none" d="M2 54h60"/><circle ${K} fill="#FFD21A" cx="53" cy="14" r="5"/>`,
  kids: `<path ${K} fill="#FF8FB1" d="M14 34a18 18 0 0 1 18-18v18z"/><path ${K} fill="#5AA9FF" d="M14 34h34a4 4 0 0 1-4 9H20a6 6 0 0 1-6-6z"/><path ${K} fill="none" d="M48 34l6-14h5"/><circle ${K} fill="#fff" cx="22" cy="51" r="5"/><circle ${K} fill="#fff" cx="42" cy="51" r="5"/>`,
  heart: `<path ${K} fill="#E5372A" d="M32 54S10 41 8 27a11 11 0 0 1 24-6 11 11 0 0 1 24 6c-2 14-24 27-24 27z"/><path ${K} fill="none" d="M17 25a5 5 0 0 1 6-4"/><path ${K} fill="#FFD21A" d="m52 8 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z"/>`,
  other: `<path ${K} fill="#E5372A" d="M6 26h52v26a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z"/><path ${K} fill="#C42A1F" d="M6 26h52v9H6z"/><path ${K} fill="none" d="M24 26v-6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6"/><path ${K} fill="#FFD21A" d="M28 31h8v8h-8z"/>`,
};

// Scène d'accueil : deux voisins se passent une perceuse devant leurs maisons.
const fig = (x, skin, top, pants, hair, hx, hy, longHair) => {
  const m = (v) => v; // coordonnées pensées pour une silhouette tournée vers la droite, centrée en x
  return `<g transform="translate(${x} 0)">
    <path ${K} fill="${pants}" d="M-14 196h28l-2 54h-9l-3-36-3 36h-9z"/>
    <path ${K} fill="#141414" d="M-13 250h11v-6h-9zM2 250h12l-1-6h-9z"/>
    <path ${K} fill="${top}" d="M-18 158q0-16 16-16h4q16 0 16 16v42h-36z"/>
    <path ${K} fill="${top}" d="M8 152 ${hx - 4} ${hy - 6}l3 10L6 168z"/>
    <circle ${K} fill="${skin}" cx="${hx}" cy="${hy}" r="6"/>
    <path ${K} fill="${top}" d="M-16 158-24 196h9l5-24z"/>
    <circle ${K} fill="${skin}" cx="0" cy="118" r="17"/>
    ${longHair
      ? `<path ${K} fill="${hair}" d="M-18 124q-6-30 18-30q22 0 20 22q-14-2-22-12q-4 10-10 12l2 22q-8-4-8-14z"/>`
      : `<path ${K} fill="${hair}" d="M-17 116q0-20 19-20q16 0 17 14q-14-6-36 6z"/>`}
    <circle fill="#141414" cx="8" cy="118" r="1.8"/>
    <path ${K} fill="none" d="M6 127q4 2 8-1"/>
  </g>`;
};
window.heroScene = (cls = "") => `<svg class="${cls}" viewBox="0 0 360 270" aria-hidden="true">
  <path ${K} fill="#fff" d="M6 250V128l46-38 46 38v122z"/>
  <path ${K} fill="#E5372A" d="M0 132 52 86l52 46-8 6-44-38-44 38z"/>
  <path ${K} fill="#5AA9FF" d="M22 150h22v22H22z"/><path ${K} fill="none" d="M33 150v22M22 161h22"/>
  <path ${K} fill="#E8B36A" d="M58 196h24v54H58z"/>
  <path ${K} fill="#fff" d="M262 250V140l46-34 46 34v110z"/>
  <path ${K} fill="#3DBE6E" d="M256 144 308 100l52 44-8 6-44-36-44 36z"/>
  <path ${K} fill="#FFD21A" d="M280 162h22v22h-22z"/><path ${K} fill="none" d="M291 162v22M280 173h22"/>
  <path ${K} fill="#E5372A" d="M318 196h22v54h-22z"/>
  <path ${K} fill="none" d="M2 250h356"/>
  ${fig(142, "#F6D3B3", "#3DBE6E", "#2B3A67", "#141414", 52, 166, false)}
  <g transform="translate(250 0) scale(-1 1)">${fig(0, "#E9B48A", "#5AA9FF", "#141414", "#C46A2B", 26, 152, true)}</g>
  <g transform="translate(176 126) scale(.86)">${A.diy}</g>
</svg>`;
window.illo = (cat, cls = "") => `<svg class="illo ${cls}" viewBox="0 0 64 64" aria-hidden="true">${A[cat] || A.other}</svg>`;
window.ILLO_BG = { diy: "#FFF4C2", garden: "#DDF5E3", cleaning: "#E1EFFF", moving: "#F8EBD8", party: "#FFE4E1", sport: "#EEF0F3", photo: "#FFF4C2", camping: "#DDF5E3", kids: "#FFE6EF", other: "#FFE4E1" };
})();
