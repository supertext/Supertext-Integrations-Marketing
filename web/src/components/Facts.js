/** Short facts side by side under a page's dark panel: [name, value]; empty ones are left out. */
export default function Facts({ items }) {
  return (
    <dl className="facts">
      {items.filter((item) => item && item[1]).map(([name, value]) => (
        <div key={name}><dt>{name}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}
