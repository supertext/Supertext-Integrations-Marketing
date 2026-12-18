import Mark from './Mark';

// Where the ten logos sit (% of the panel) and their size, five on each side of the search.
const PLACES = [[6, 26, 44], [15.5, 30, 74], [24.5, 60, 82], [6.5, 68, 56], [16, 82, 50], [94, 27, 48], [84.5, 30, 78], [75.5, 61, 80], [93, 70, 56], [84, 83, 50]];

/** The dashed line from a logo to the text block (drawn on 1000 × 340, stretched with the panel). */
function line([x, y]) {
  const end = x < 50 ? 330 : 670;
  const [fromX, fromY] = [Math.round(x * 10), Math.round(y * 3.4)];
  const bend = Math.round((fromX + end) / 2);
  return `M${fromX} ${fromY}C${bend} ${fromY} ${bend} 170 ${end} 170`;
}

/**
 * The dark panel the start page and the roadmap open with: heading, one sentence and the search
 * (children), and up to ten logos around them that a dashed line joins to it. Dots run along every
 * line the same way, each a little out of step with the next (styles/motion.css; still with reduced
 * motion). `places`: other positions and sizes for the logos.
 */
export default function SearchHero({ title, text, logos, wide, places = PLACES, heading: Heading = 'h1', children }) {
  const items = logos.slice(0, places.length);
  return (
    <section className={`hub-hero${wide ? ' wide' : ''}`}>
      <svg className="hero-lines" viewBox="0 0 1000 340" preserveAspectRatio="none" aria-hidden="true">
        {items.map((item, i) => <path key={item.slug} d={line(places[i])} style={{ '--i': i }} />)}
      </svg>
      <div aria-hidden="true">
        {items.map((item, i) => (
          <div key={item.slug} className="hero-tile" style={{ left: `${places[i][0]}%`, top: `${places[i][1]}%`, '--z': `${places[i][2]}px`, '--delay': `${-0.7 * i}s` }}>
            <Mark slug={item.slug} name={item.system} logo={item.logoUrl} />
          </div>
        ))}
      </div>
      <div className="hub-hero-text">
        <Heading>{title}</Heading>
        {text && <p>{text}</p>}
        {children}
      </div>
    </section>
  );
}
