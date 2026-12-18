import { ICON_SPRITE } from '@/lib/icon-sprite';
import { SYSTEM_ICONS } from '@/lib/system-icons';

/** Light brand colours (Mailchimp's yellow) get a dark logo on a tile of that colour; the rest are drawn in their colour on white. */
const isLight = (hex) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6;
};

const initialsOf = (name) =>
  (name || '?')
    .replace(/\(.*?\)/g, '')
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/** Integration logo: an uploaded one, else the system's icon (lib/system-icons.js, drawn from the shared icon file), else its initials. */
export default function Mark({ name, logo, slug }) {
  const icon = !logo && slug ? SYSTEM_ICONS[slug] : null;
  if (icon) {
    // The drawing comes from the shared icon file (scripts/icon-sprite.mjs), in the text colour set here.
    return (
      <span className="mark" aria-hidden="true" style={isLight(icon.hex) ? { background: `#${icon.hex}`, color: '#15171a' } : { color: `#${icon.hex}` }}>
        <svg viewBox="0 0 24 24" fill="currentColor" focusable="false">
          <use href={`${ICON_SPRITE}#${slug}`} />
        </svg>
      </span>
    );
  }
  if (!logo) return <span className="mark letters" aria-hidden="true">{initialsOf(name)}</span>;
  return (
    <span className="mark" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="" width={40} height={40} loading="lazy" decoding="async" />
    </span>
  );
}
