"use client";

import { usePathname } from "next/navigation";

const navItems = [
  { label: "ホーム", href: "/dashboard" },
  { label: "クライアント", href: "/clients" },
  { label: "タスク", href: "/tasks" },
  { label: "請求", href: "/documents" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-zinc-200 bg-white/95 backdrop-blur">
      <ul className="mx-auto grid max-w-lg grid-cols-4">
        {navItems.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.label}>
              <a
                href={item.href}
                className={`flex flex-col items-center px-2 py-3 text-xs ${
                  active ? "font-semibold text-zinc-900" : "text-zinc-400"
                }`}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
