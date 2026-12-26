'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CampusIcon,
  ChatsIcon,
  MovingIcon,
  NearbyIcon,
} from '@/components/icons';
import { cn } from '@/lib/cn';

// Bottom tab bar (PRD §6.1). Active tab in brand purple, inactive gray.
const TABS = [
  { href: '/campus', label: 'Campus', icon: CampusIcon },
  { href: '/nearby', label: 'Nearby', icon: NearbyIcon },
  { href: '/moving', label: 'Moving', icon: MovingIcon },
  { href: '/chats', label: 'Chats', icon: ChatsIcon },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-md items-stretch border-t border-hairline bg-surface pb-[env(safe-area-inset-bottom)]"
    >
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex flex-1 flex-col items-center gap-0.5 py-2 text-xs font-medium transition-colors',
              active ? 'text-brand' : 'text-muted',
            )}
          >
            <Icon className="h-6 w-6" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
