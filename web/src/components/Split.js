import { Fragment, isValidElement } from 'react';

/** A section of a page: heading (and a line or two) on the left, content on the right. */
export default function Split({ id, title, text, aside, children }) {
  return (
    <section className="split" id={id}>
      <div className="split-head">
        {title && <h2>{title}</h2>}
        {text && (isValidElement(text) && text.type !== Fragment ? text : <p>{text}</p>)}
        {aside}
      </div>
      <div>{children}</div>
    </section>
  );
}
