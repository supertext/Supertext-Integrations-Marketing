'use client';

import { useId, useRef, useState } from 'react';

/** Tabs for panels rendered on the server: `names`, and `children` in the same order. Arrow keys, Home and End move. */
export default function Tabs({ label, names, children }) {
  const [active, setActive] = useState(0);
  const id = useId();
  const list = useRef(null);

  function onKeyDown(event) {
    const next = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: names.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + names.length) % names.length;
    setActive(index);
    list.current.children[index].focus();
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label={label} ref={list} onKeyDown={onKeyDown}>
        {names.map((name, i) => (
          <button key={name} type="button" role="tab" id={`${id}t${i}`} aria-controls={`${id}p${i}`} aria-selected={i === active} tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}>{name}</button>
        ))}
      </div>
      {children.map((panel, i) => (
        <div key={names[i]} role="tabpanel" id={`${id}p${i}`} aria-labelledby={`${id}t${i}`} hidden={i !== active}>{panel}</div>
      ))}
    </>
  );
}
