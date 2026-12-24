import type { Metadata } from "next";
import NavLinks from "./components/NavLinks";
import "./globals.css";

const description =
  "Kayleb Cook, software engineer at Harmonee AI and software engineering student at Oregon Tech. Projects include a time clock app used daily by a 12 person team, a multiplayer game on Steam, and a browser pool game.";

// Shown when the site is shared on LinkedIn, iMessage, Slack, etc.
const previewImage = { url: "/og-image.png", width: 1200, height: 630, alt: "Kayleb Cook, Software Engineer" };

export const metadata: Metadata = {
  metadataBase: new URL("https://kaylebcook.dev"),
  title: { default: "Kayleb Cook | Software Engineer", template: "%s | Kayleb Cook" },
  description,
  openGraph: { title: "Kayleb Cook | Software Engineer", description, type: "website", images: [previewImage] },
  twitter: { card: "summary_large_image", title: "Kayleb Cook | Software Engineer", description, images: [previewImage] },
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
          <NavLinks />
        </header>

        {/* Dynamic Page Content */}
        <main className="p-5">
          {children}
        </main>

        <footer className="mt-12 border-t border-border px-5 py-10 text-center">
          <p className="text-lg font-semibold tracking-tight text-forest">Want to work together?</p>
          <p className="mt-1 text-muted">
            Email me at{" "}
            <a href="mailto:KaylebJulianCook@gmail.com" className="font-medium text-forest underline underline-offset-4 hover:text-ink">
              KaylebJulianCook@gmail.com
            </a>{" "}
            or find me on{" "}
            <a href="https://www.linkedin.com/in/kaylebcook/" target="_blank" rel="noopener noreferrer" className="font-medium text-forest underline underline-offset-4 hover:text-ink">
              LinkedIn
            </a>
            .
          </p>
        </footer>
      </body>
    </html>
  );
}
