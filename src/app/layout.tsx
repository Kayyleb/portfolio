import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kayleb Cook",
  description: "Software Engineer Portfolio",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: the intro script adds classes to <html> before React hydrates
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body>
        {/* Spider lily intro: plays once per visit, then dissolves into the page (public/lily-intro.js) */}
        <script dangerouslySetInnerHTML={{ __html: "window.LILY_INTRO={hold:1.6,once:true};" }} />
        {/* eslint-disable-next-line @next/next/no-sync-scripts -- must run before the page paints */}
        <script src="/lily-intro.js" />

        {/* Navigation Header */}
        <header className="bg-bg p-5">
          <nav className="flex gap-[15px]">
            <Link href="/">Home</Link>
            <Link href="/Projects">Projects</Link>
            <Link href="/Experience">Experience</Link>
          </nav>
        </header>

        {/* Dynamic Page Content */}
        <main className="p-5">
          {children}
        </main>
      </body>
    </html>
  );
}
