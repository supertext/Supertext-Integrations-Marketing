'use client';

import { Children, useEffect, useRef, useState } from 'react';

/** A list that starts with `initial` items; the button shows `step` more and moves on to the first new one. */
export default function ShowMore({ className, initial, step, label, children }) {
  const items = Children.toArray(children);
  const list = useRef(null);
  const [shown, setShown] = useState(initial);
  useEffect(() => {
    if (shown > initial) list.current.children[shown - step]?.querySelector('a')?.focus({ preventScroll: true });
  }, [shown, initial, step]);
  return (
    <>
      <ul className={className} ref={list}>
        {items.map((item, i) => <li key={item.key} hidden={i >= shown}>{item}</li>)}
      </ul>
      {items.length > shown && (
        <p className="show-more"><button type="button" className="btn btn-secondary" onClick={() => setShown(shown + step)}>{label}</button></p>
      )}
    </>
  );
}
