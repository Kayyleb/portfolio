"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/Projects", label: "Projects" },
  { href: "/Experience", label: "Experience" },
];

export default function NavLinks() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-5">
      {LINKS.map((link) => {
        const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 pb-0.5 transition-colors ${
              active ? "border-forest font-medium text-forest" : "border-transparent text-ink hover:text-forest"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
