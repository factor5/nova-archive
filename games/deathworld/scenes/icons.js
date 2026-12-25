/* Deadly Zone: the order, light and repair icons as filled SVG paths in a 24 × 24 box, used by the HTML buttons and painted on
   the canvas beside each gate, so both always match. */
export const ICON = {
  kill: 'M11 1h2v5.1A6 6 0 0 1 17.9 11H23v2h-5.1A6 6 0 0 1 13 17.9V23h-2v-5.1A6 6 0 0 1 6.1 13H1v-2h5.1A6 6 0 0 1 11 6.1zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z',
  guard: 'M12 1.5c3 2 6 2.8 9 3v6.7c0 5.300-3.600 9.300-9 11.300-5.400-2-9-6-9-11.300V4.500c3-.2 6-1 9-3z',
  burn: 'M13 1c1 4 6 6.500 6 13a7 7 0 0 1-14 0c0-3 1.500-4.800 3-6.500.3 1.800 1 2.800 2 3.300C9.500 7 11 4 13 1zM12.200 13c-1.600 1.600-2.700 2.700-2.700 4.500a2.600 2.600 0 0 0 5.200 0c0-1.800-1.300-2.800-2.500-4.500z',
  siren: 'M3 9h4l6-5v16l-6-5H3zM15.500 8.200c2 1.800 2 5.800 0 7.600l1.300 1.500c3-2.700 3-7.900 0-10.600zM18.700 4.900c4.200 3.700 4.200 10.500 0 14.200l1.300 1.500c5.200-4.500 5.200-12.700 0-17.200z',
  light: 'M12 2a7 7 0 0 1 4.200 12.600c-.8.700-1.200 1.500-1.200 2.400H9c0-.9-.4-1.700-1.200-2.400A7 7 0 0 1 12 2zM9 18.500h6V20a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z',
  repair: 'M21.500 6.500a6 6 0 0 1-7.900 7.200L6.300 21a2.300 2.300 0 0 1-3.300-3.300l7.300-7.300a6 6 0 0 1 7.200-7.900L14 6l.8 3.200L18 10z',
};
export const svg = name => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${ICON[name]}"/></svg>`;
