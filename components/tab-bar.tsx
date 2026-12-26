"use client";

import { MapPin, MessageCircle, Store, Truck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UnreadBadge } from "@/components/unread-badge";
import { unreadQuery } from "@/lib/chats";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/campus", label: "Campus", Icon: Store },
  { href: "/nearby", label: "Nearby", Icon: MapPin },
  { href: "/moving", label: "Moving", Icon: Truck },
  { href: "/chats", label: "Chats", Icon: MessageCircle },
] as const;

export function TabBar() {
  const pathname = usePathname();
  const { data: unread = {} } = useQuery(unreadQuery(createClient));
  const total = Object.values(unread).reduce((sum, count) => sum + count, 0);
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto flex h-16 max-w-md">
        {TABS.map(({ href, label, Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-full flex-col items-center justify-center gap-1 text-xs font-medium",
                  active ? "text-brand" : "text-muted-foreground",
                )}
              >
                <span className="relative">
                  <Icon aria-hidden className="size-6" />
                  {href === "/chats" && <UnreadBadge count={total} className="absolute -top-1.5 left-3.5" />}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
