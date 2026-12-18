export default function SectionHead({ title, subtitle }) {
  if (!title && !subtitle) return null;
  return (
    <div className="section-head">
      {title && <h2>{title}</h2>}
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}
