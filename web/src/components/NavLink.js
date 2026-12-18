'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** A menu link that is marked while the reader is on its page or one below it (`home`: also on the start page). */
export default function NavLink({ href, home, children }) {
  const pathname = usePathname() || '';
  const current = pathname === href || pathname.startsWith(`${href}/`) || pathname === home;
  return <Link href={href} aria-current={current ? 'page' : undefined}>{children}</Link>;
}
