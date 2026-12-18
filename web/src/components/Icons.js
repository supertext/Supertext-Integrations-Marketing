/** Line icons, 24 × 24, drawn in the text colour. */
const PATHS = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  close: 'm7 7 10 10M17 7 7 17',
  copy: 'M10.5 8.5h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5',
  external: 'M8 16 17 7M9.5 7H17v7.5',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3',
  menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M17.5 11a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0M20 20l-4.2-4.2',
  // Menu
  integrations: 'm12 3.5 7.5 4.2v8.6L12 20.5l-7.5-4.2V7.7zM4.5 7.7 12 12l7.5-4.3M12 12v8.5',
  sdk: 'm8.5 7-5 5 5 5M15.5 7l5 5-5 5',
  support: 'M5 5h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 17h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 5z',
  news: 'M4 5h12.5v14H6a2 2 0 0 1-2-2zM16.5 9.5H20V17a2 2 0 0 1-2 2M7 9h6.5M7 12.5h6.5M7 16h4',
  roadmap: 'M9 5 4 7v12l5-2 6 2 5-2V5l-5 2zM9 5v12M15 7v12',
  docs: 'M6.5 3.5h7l4 4v13h-11zM13.5 3.5v4h4M9.5 12.5h5M9.5 16h5',
  code: 'M9.2 6a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0M9.2 18a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0M19.2 8a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 0 1 4.4 0M7 8.2v7.6M17 10.2c0 3-3 3.8-10 4.3',
  // Categories of integrations
  featured: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.5 9.7l5.9-.8z',
  cms: 'M6 4.5h12A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5zM3.5 9.5h17M9 9.5v10',
  shop: 'M5 8.5h14l-1 11H6zM9 8.5V7a3 3 0 0 1 6 0v1.5',
  design: 'm4 20 1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5',
  ai: 'M12 4c.8 4.7 3.3 7.2 8 8-4.7.8-7.2 3.3-8 8-.8-4.7-3.3-7.2-8-8 4.7-.8 7.2-3.3 8-8z',
  clock: 'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0M12 7.5V12l3 2',
};

export function Icon({ name, className = '' }) {
  return (
    <svg className={`line-icon ${className}`.trim()} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={PATHS[name]} /></svg>
  );
}

export const Check = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8.25" fill="#78ffaf33" stroke="#288d89" strokeWidth="1" /><path d="m5.5 9.2 2.3 2.3 4.7-4.9" fill="none" stroke="#003230" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
);
export const Cross = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8.25" fill="none" stroke="#dfe1df" /><path d="m6.5 6.5 5 5m0-5-5 5" stroke="#7d8180" strokeWidth="1.3" strokeLinecap="round" /></svg>
);
