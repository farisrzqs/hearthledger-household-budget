// Inline SVG icon set for Hearthledger. Stroke icons, 24x24 grid, drawn for
// this site. icon(name, size) returns an SVG string; decorative by default.

const PATHS = {
  home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.3" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none"/>',
  receipt: '<path d="M6 3h12v18l-2-1.4L14 21l-2-1.4L10 21l-2-1.4L6 21z"/><path d="M9 8h6M9 12h6"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.8-3.8"/>',
  pencil: '<path d="M16.5 4.5 19.5 7.5 9 18H6v-3z"/><path d="m14.5 6.5 3 3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13"/><path d="M10 11v5M14 11v5"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  alert: '<path d="M12 4 2.8 20h18.4z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/>',
  chevL: '<path d="m14.5 5-6 7 6 7"/>',
  chevR: '<path d="m9.5 5 6 7-6 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  download: '<path d="M12 4v11m0 0 4.5-4.5M12 15 7.5 10.5"/><path d="M4 19h16"/>',
  upload: '<path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5"/><path d="M4 19h16"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8.5" r="3.5"/><path d="M3 20c.8-3.2 3.2-4.8 6-4.8s5.2 1.6 6 4.8"/><path d="M16 5.6a3.5 3.5 0 0 1 0 6.3M18.6 15.6c1.4.7 2.2 2 2.6 4"/>',
  tag: '<path d="M3.5 12.5v-9h9L21 12l-8.5 8.5z"/><circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none"/>',
  cart: '<path d="M3 4h2.4l2.2 11.2a1.8 1.8 0 0 0 1.8 1.4h7.9a1.8 1.8 0 0 0 1.8-1.4L20.5 8H6"/><circle cx="10" cy="20.4" r="1.2" fill="currentColor" stroke="none"/><circle cx="17.5" cy="20.4" r="1.2" fill="currentColor" stroke="none"/>',
  house: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 9.5V20h12V9.5"/>',
  bolt: '<path d="M13 2.5 4.5 13.5H11L9.8 21.5 18.5 10H12z"/>',
  car: '<path d="M4 16.5 5.6 9.8A2 2 0 0 1 7.5 8.3h9a2 2 0 0 1 1.9 1.5L20 16.5"/><path d="M3.5 16.5h17V19h-2.2M3.5 19h2.2"/><circle cx="7.5" cy="19" r="1.6"/><circle cx="16.5" cy="19" r="1.6"/><path d="M9.1 19h5.8"/>',
  heart: '<path d="M12 20.3S4 15.5 4 9.8A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8 3.8c0 5.7-8 10.5-8 10.5z"/>',
  book: '<path d="M5 3.5h13.5V20H5z"/><path d="M5 17.5h13.5M9 7.5h6"/>',
  smile: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2"/><circle cx="9" cy="9.5" r="0.9" fill="currentColor" stroke="none"/><circle cx="15" cy="9.5" r="0.9" fill="currentColor" stroke="none"/>',
  shirt: '<path d="M8 4 3.5 8 6 10.5V20h12v-9.5L20.5 8 16 4a4 4 0 0 1-8 0z"/>',
  piggy: '<path d="M4 13.5c0-3.9 3.4-7 8-7 1.2 0 2.3.2 3.3.6l2.2-1.1-.5 2.4c1.9 1.2 3 3 3 5.1 0 1-.2 2-.6 2.9l.6 2.6h-2.4l-.8-1.5c-1.5.7-3.1 1-4.8 1l-.7 1.5H8.9l.6-2.1C6.2 16.4 4 15.2 4 13.5z"/><circle cx="15.5" cy="11.5" r="0.9" fill="currentColor" stroke="none"/>',
  briefcase: '<rect x="3" y="8" width="18" height="11.5" rx="2"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8M3 13h18"/>',
  gift: '<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M12 10v10M4 14.5h16"/><path d="M12 10c-4.5 0-5.5-1.8-5.5-3.2C6.5 5 8 4 9.4 4 11.5 4 12 6.5 12 10zm0 0c4.5 0 5.5-1.8 5.5-3.2C17.5 5 16 4 14.6 4 12.5 4 12 6.5 12 10z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.8 18.8h2.4"/>',
  plane: '<path d="M10.5 13.5 3 11l1.5-1.5 6 1L15 4.6c.6-.8 2-.8 2.5.1.4.7.2 1.6-.4 2.2l-4.4 4.6 1 6L12.2 19z"/>',
  shield: '<path d="M12 3 5 5.5v5c0 4.6 3 8.4 7 10 4-1.6 7-5.4 7-10v-5z"/><path d="m9 11.5 2.2 2.2L15.5 9.5"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6M20 3.5v4h-4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5 5l1.6 1.6M17.4 17.4 19 19M19 5l-1.6 1.6M6.6 17.4 5 19"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
  scale: '<path d="M12 4v13M6 20h12M12 7H6m6 0h6"/><path d="M6 7 3.5 13a2.8 2.8 0 0 0 5 0zM18 7l-2.5 6a2.8 2.8 0 0 0 5 0z"/>',
};

export function icon(name, size = 20) {
  const body = PATHS[name] ?? PATHS.tag;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}

export const CATEGORY_ICONS = [
  'cart', 'house', 'bolt', 'car', 'heart', 'book', 'smile', 'shirt',
  'piggy', 'briefcase', 'gift', 'phone', 'plane', 'shield', 'tag', 'scale',
];
