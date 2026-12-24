"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Experience } from "../experience";

type props = {
  experiences: Experience[]; // newest first
};

// Deterministic "random" so the star field renders the same on server and client
function seeded(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = seeded(7);
const STARS = Array.from({ length: 70 }, () => ({
  x: rand() * 100,
  y: rand() * 100,
  size: rand() < 0.15 ? 2 : 1,
  delay: rand() * 6,
  duration: 3 + rand() * 4,
}));

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const X_PATTERN = [60, 30, 66, 34, 70, 26, 58, 38];

// Where each star sits on the map, in percent. Newest at the top.
function layout(n: number) {
  const nodes =
    n === 1
      ? [{ x: 50, y: 58 }]
      : Array.from({ length: n }, (_, i) => ({ x: X_PATTERN[i % X_PATTERN.length], y: 26 + (i / (n - 1)) * 54 }));
  // an unlit star for whatever comes next
  const next = { x: n === 1 ? 74 : nodes[0].x > 50 ? 82 : 20, y: 9 };
  return { nodes, next };
}

export default function ExperienceConstellation({ experiences }: props) {
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false); // opening animation starts when the map scrolls into view
  const [skipIntro, setSkipIntro] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const n = experiences.length;

  useEffect(() => {
    const el = mapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setPlaying(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPlaying(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    // On a first visit the lily intro covers the page, so wait until it starts to clear
    const html = document.documentElement;
    const covered = () => html.classList.contains("lily-intro-active") && !html.classList.contains("lily-reveal");
    const mo = new MutationObserver(() => {
      if (!covered()) {
        mo.disconnect();
        io.observe(el);
      }
    });
    if (covered()) mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    else io.observe(el);
    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  // Opening sequence: trace from the first job up to the newest, lighting each star as the line reaches it,
  // then the unlit "next" star, then the details panel.
  const STEP = 0.55;
  const lightAt = (i: number) => 0.25 + (n - 1 - i) * STEP;
  const nextAt = lightAt(0) + 0.35;
  const panelAt = lightAt(0) + 0.6;
  const choose = (i: number) => {
    setSkipIntro(true);
    setSelected(i);
  };
  const { nodes, next } = layout(n);
  const active = experiences[selected];
  const tags = active.technical ? active.languages : active.skills;
  const numeral = (i: number) => ROMAN[n - 1 - i] ?? String(n - i);

  return (
    <div className={`constellation ${playing ? "is-playing" : ""} ${skipIntro ? "intro-skip" : ""} relative overflow-hidden rounded-3xl border border-[#d9c08c]/25 bg-[#0b1029] text-[#ece6d6] shadow-[0_20px_60px_-20px_rgba(11,16,41,0.6)]`}>
      {/* nebula + star field */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 20% 15%, rgba(120,110,220,0.22), transparent 55%), radial-gradient(ellipse at 85% 80%, rgba(60,150,200,0.16), transparent 55%), radial-gradient(ellipse at 60% 40%, rgba(217,192,140,0.08), transparent 60%)",
        }}
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {STARS.map((s, i) => (
          <span
            key={i}
            className="star-twinkle absolute rounded-full bg-white"
            style={{
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: s.size,
              height: s.size,
              animationDelay: `${s.delay}s`,
              animationDuration: `${s.duration}s`,
            }}
          />
        ))}
      </div>

      <div className="relative grid gap-2 p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-6">
        {/* the map */}
        <div ref={mapRef} className="relative h-[300px] sm:h-[420px] md:self-center">
          {/* faint compass circles behind the stars */}
          <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[92%] max-w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#d9c08c]/10" />
          <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 aspect-square w-[64%] max-w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#d9c08c]/10" />

          <svg aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line
              className="c-anim c-fade"
              style={{ animationDelay: `${nextAt}s` }}
              x1={next.x} y1={next.y} x2={nodes[0].x} y2={nodes[0].y}
              stroke="#d9c08c" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="3 5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* one box per line, wiped open from the older star (bottom) to the newer one (top) */}
          {nodes.slice(0, -1).map((a, i) => {
            const b = nodes[i + 1];
            const rising = a.x > b.x;
            return (
              <div
                key={i}
                aria-hidden="true"
                className="c-anim c-line pointer-events-none absolute"
                style={{
                  left: `${Math.min(a.x, b.x)}%`,
                  top: `${a.y}%`,
                  width: `${Math.abs(a.x - b.x)}%`,
                  height: `${b.y - a.y}%`,
                  animationDelay: `${lightAt(i + 1) + 0.1}s`,
                  animationDuration: `${STEP - 0.1}s`,
                }}
              >
                <svg className="h-full w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <line x1={rising ? 0 : 100} y1={100} x2={rising ? 100 : 0} y2={0} stroke="#f3e2b8" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                </svg>
              </div>
            );
          })}

          {/* unlit star: what's next */}
          <div
            className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
            style={{ left: `${next.x}%`, top: `${next.y}%` }}
            title="Next chapter"
          >
            <span className="c-anim c-fade flex" style={{ animationDelay: `${nextAt}s` }}>
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-dashed border-[#d9c08c]/35 text-sm text-[#d9c08c]/40">✦</span>
            </span>
          </div>

          {experiences.map((experience, i) => {
            const isActive = i === selected;
            return (
              <button
                key={`${experience.company}-${experience.role}`}
                type="button"
                onClick={() => choose(i)}
                aria-pressed={isActive}
                aria-label={`${experience.role} at ${experience.company}`}
                className="group absolute flex w-max -translate-x-1/2 -translate-y-1/2 flex-col items-center outline-none"
                style={{ left: `${nodes[i].x}%`, top: `${nodes[i].y}%` }}
              >
                <span
                  className="c-anim c-node-light relative flex h-14 w-14 items-center justify-center sm:h-16 sm:w-16"
                  style={{ animationDelay: `${lightAt(i)}s` }}
                >
                  <span
                    aria-hidden="true"
                    className="c-anim c-burst pointer-events-none absolute inset-0 rounded-full border-2 border-[#f3d99a]"
                    style={{ animationDelay: `${lightAt(i)}s` }}
                  />
                  {/* glow */}
                  <span
                    className={`absolute inset-[-10px] rounded-full transition-opacity duration-500 ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-50"}`}
                    style={{ background: "radial-gradient(circle, rgba(243,217,154,0.55), rgba(243,217,154,0) 70%)" }}
                  />
                  {/* rotating rune ring */}
                  <svg viewBox="0 0 64 64" className={`absolute inset-[-6px] h-[calc(100%+12px)] w-[calc(100%+12px)] ${isActive ? "constellation-spin opacity-100" : "opacity-40"}`}>
                    <circle cx="32" cy="32" r="30" fill="none" stroke="#d9c08c" strokeWidth="0.8" strokeDasharray="2 4 10 4" />
                  </svg>
                  <span
                    className={`relative flex h-full w-full items-center justify-center rounded-full border transition-all duration-300 group-focus-visible:ring-2 group-focus-visible:ring-[#f3d99a] ${
                      isActive
                        ? "border-[#f3d99a] bg-[#f6f1e4] shadow-[0_0_18px_4px_rgba(243,217,154,0.45)]"
                        : "border-[#d9c08c]/50 bg-[#cfc8b8] grayscale-[60%] group-hover:bg-[#f6f1e4] group-hover:grayscale-0"
                    }`}
                  >
                    <Image src={experience.logo} alt="" width={40} height={40} className="h-8 w-8 object-contain sm:h-9 sm:w-9" />
                  </span>
                </span>
                <span style={{ animationDelay: `${lightAt(i) + 0.15}s` }} className={`c-anim c-fade absolute top-full left-1/2 mt-2 w-max max-w-[9rem] -translate-x-1/2 rounded-md bg-[#0b1029]/80 px-1.5 py-0.5 text-center text-[11px] leading-tight font-medium tracking-wide transition-colors sm:text-xs ${isActive ? "text-[#f3e2b8]" : "text-[#ece6d6]/55 group-hover:text-[#ece6d6]/80"}`}>
                  {experience.role}
                </span>
              </button>
            );
          })}
        </div>

        {/* details for the selected star */}
        <div
          key={selected}
          style={skipIntro ? undefined : { animationDelay: `${panelAt}s` }}
          className={`${skipIntro ? "constellation-panel" : "c-anim c-panel-intro"} relative self-start md:self-center rounded-2xl border border-[#d9c08c]/25 bg-white/[0.04] p-5 backdrop-blur-sm sm:p-7`}
        >
          <span aria-hidden="true" className="absolute top-2 left-3 text-xs text-[#d9c08c]/50">✦</span>
          <span aria-hidden="true" className="absolute right-3 bottom-2 text-xs text-[#d9c08c]/50">✦</span>

          <p className="text-[11px] font-semibold tracking-[0.25em] text-[#d9c08c] uppercase">
            Constellation {numeral(selected)}
          </p>
          <div className="mt-2 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
            <div>
              <h3 className="text-2xl font-semibold tracking-tight text-[#f6f1e4]">{active.company}</h3>
              <p className="font-medium text-[#ece6d6]/80">{active.role}</p>
              <p className="mt-0.5 text-sm text-[#ece6d6]/55">
                {active.startDate} – {active.endDate ?? "Present"}
              </p>
            </div>
            {active.projectLink && (
              <Link
                href={active.projectLink}
                className="inline-flex items-center gap-1 rounded-md border border-[#d9c08c]/60 px-3 py-1 text-sm font-medium text-[#f3e2b8] transition-colors hover:bg-[#d9c08c] hover:text-[#0b1029]"
              >
                View project →
              </Link>
            )}
          </div>

          <div aria-hidden="true" className="my-4 h-px bg-gradient-to-r from-transparent via-[#d9c08c]/40 to-transparent" />

          {active.bullets.length > 0 && (
            <ul className="space-y-2 text-[15px] leading-relaxed text-[#ece6d6]/80">
              {active.bullets.map((bullet) => (
                <li key={bullet} className="flex gap-2.5">
                  <span aria-hidden="true" className="mt-[3px] text-[10px] text-[#d9c08c]">✦</span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          )}

          <div className={`${active.bullets.length > 0 ? "mt-5" : ""} flex flex-wrap gap-1.5`}>
            {tags.map((tag) => (
              <span key={tag} className="rounded-md border border-[#d9c08c]/30 bg-[#d9c08c]/10 px-2.5 py-1 text-xs font-medium text-[#f3e2b8]">
                {tag}
              </span>
            ))}
          </div>

          {n > 1 && (
            <div className="mt-6 flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={() => choose((selected + 1) % n)}
                className="text-[#ece6d6]/60 transition-colors hover:text-[#f3e2b8]"
              >
                ← Earlier
              </button>
              <span className="text-xs tracking-widest text-[#ece6d6]/40">
                {selected + 1} / {n}
              </span>
              <button
                type="button"
                onClick={() => choose((selected - 1 + n) % n)}
                className="text-[#ece6d6]/60 transition-colors hover:text-[#f3e2b8]"
              >
                Later →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
