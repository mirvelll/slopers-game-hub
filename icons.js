'use strict';

// All interface icons share a 24px view box, with no external font dependency.
const paths = {
  home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z',
  library:'M3 4v16M7 4v16M11 4v16m4-15 5 14',
  grid:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  list:'M8 5h13M8 12h13M8 19h13M3 5h.6M3 12h.6M3 19h.6',
  compact:'M3 4h18M3 9h18M3 14h18M3 19h18',
  updates:'M3 11V8a1.5 1.5 0 0 1 1.5-1.5H9L19 3v15L9 14.5H4.5A1.5 1.5 0 0 1 3 13v-2Zm6-4.5v8m-3 0 1 5.3c.2 1 1 1.4 1.8 1.2l2.3-.6L10 15m12-6v3',
  users:'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-7.7a4 4 0 0 1 0 7.4m1 4.3a5 5 0 0 1 4.5 4.5V21',
  heart:'M20.7 5.4a5.6 5.6 0 0 0-8 0l-.7.7-.7-.7a5.6 5.6 0 0 0-8 8L12 21l8.7-7.6a5.8 5.8 0 0 0 0-8Z',
  history:'M3 4v5h5M3.2 9A9 9 0 1 1 4 16m8-9v5l3 2',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  upload:'M12 15V3M7 8l5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  settings:'m9.5 3 .5-1h4l.8 2.6 2 .9 2.6-1.2 2.1 3.6-1.9 2.1v4l1.9 2.1-2.1 3.6-2.6-1.2-2 .9L14 22h-4l-.8-2.6-2-.9-2.6 1.2-2.1-3.6L4.4 14v-4L2.5 7.9l2.1-3.6 2.6 1.2 2-.9ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  palette:'M12 2a10 10 0 0 0 0 20c2 0 3-1.6 2-3.5-1-2 0-3.5 2-3.5h1a5 5 0 0 0 5-5c0-4.6-5-8-10-8ZM7 10h.3M11 6.8h.3m4.7 1h.3M6.5 14.5h.3',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  menu:'M3 5h18M3 12h18M3 19h18',
  close:'M5 5l14 14M5 19 19 5',
  prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
  bell:'M18.5 9a6.5 6.5 0 0 0-13 0c0 6-3 6-3 8h19c0-2-3-2-3-8ZM10 20a2.2 2.2 0 0 0 4 0',
  star:'m12 2 3.1 6.5 7.1 1-5.1 5 1.2 7L12 18l-6.3 3.5 1.2-7-5.1-5 7.1-1Z',
  dice:'M10 3a2.8 2.8 0 0 1 4 0l7 7a2.8 2.8 0 0 1 0 4l-7 7a2.8 2.8 0 0 1-4 0l-7-7a2.8 2.8 0 0 1 0-4ZM12 7.5v.3m0 4v.3m0 4v.3',
  game:'M7.5 6h9c2 0 3.1 1.1 3.6 3.2l1.7 7.2c.7 3.4-2.5 4.6-4.4 2.1L15.2 16H8.8l-2.2 2.5c-1.9 2.5-5.1 1.3-4.4-2.1l1.7-7.2C4.4 7.1 5.5 6 7.5 6ZM6 11h4M8 9v4m7-1.2h.3M17.5 10h.3',
  windows:'M2 4.5 10.5 3.3v8H2Zm10-1.4L22 1.8v9.5h-10ZM2 12.7h8.5v8L2 19.5Zm10 0h10v9.5L12 20.9Z',
  roblox:'M5.8 1 23 5.8 18.2 23 1 18.2ZM10.2 8.8l-1.4 5 5 1.4 1.4-5Z',
  cube:'m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  monitor:'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5q0-2 2-2ZM12 17v4m-4 0h8',
  filter:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  check:'m4 12 5 5L20 6',plus:'M5 12h14M12 5v14',
  link:'M10 13.8a5 5 0 0 0 7.5.7l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 10a5 5 0 0 0-7.5-.7l-3 3a5 5 0 0 0 7 7l1.8-1.8',
  archive:'M3 4h18v5H3ZM5 9v11h14V9M10 13h4',
  photo:'M3 4h18v16H3zm0 11 5-5 6 6 3-3 4 4M15.4 8h.2',
  edit:'M4 16 17 3a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1Zm10-10 4 4',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 11v5m0-9v.2'
};
function icon(name,size=20) {
  const solid=['windows','roblox','star'].includes(name);
  return `<svg class="icon i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="${solid?'currentColor':'none'}" stroke="${solid?'none':'currentColor'}" stroke-width="${name==='dice'?2.2:1.85}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||paths.game}"/></svg>`;
}
const logo = `<svg class="brand-mark" aria-hidden="true" viewBox="0 0 42 38" fill="currentColor"><path d="M12 2h30l-6 8H15l-2 3h16l-6 7H2l-1-4z"/><path d="M30 36H0l6-8h21l2-3H13l6-7h21l1 4z"/></svg>`;
function robot(color) {
  return `<svg class="robot" viewBox="0 0 40 40" aria-hidden="true" shape-rendering="crispEdges" style="color:${color}"><circle cx="20" cy="20" r="20" fill="currentColor" opacity=".24"/><path fill="#192136" d="M7 12h26v20H7Z"/><path fill="currentColor" d="M10 7h4v5h12V7h4v5h3v4h2v12h-4v4H9v-4H5V16h2v-4h3Z"/><path fill="#151829" d="M10 17h20v10H10Z"/><path fill="white" d="M14 19h3v5h-3Zm9 0h3v5h-3Z"/><path fill="#fff" opacity=".64" d="M8 13h22v2H8Z"/><path fill="#12182c" opacity=".3" d="M6 27h28v2H6Z"/></svg>`;
}
