'use client';

import { useEffect, useState } from 'react';
import { Icon } from './Icons';

/** Copies `text`; with `children` (the word "Copy") the label is visible and changes to `done` for two seconds. */
export default function CopyButton({ text, label, done, className, children }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button type="button" className={className} aria-label={label} onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}>
      <Icon name={copied ? 'check' : 'copy'} />
      {children && (copied ? done : children)}
      <span className="visually-hidden" role="status">{copied ? done : ''}</span>
    </button>
  );
}
