# Kayleb Cook — Portfolio

My personal portfolio: projects, experience, and a few things you can try right on the page.

**Highlights**
- **Punch** — a time clock web app built for Basin Family Janitorial, used daily by their 12 person team, with a manager dashboard that exports hours to Gusto.
- **Depths** — a co-op multiplayer cave-diving game on Steam, built in Unity.
- **Web Billiards** — 8-ball pool with a custom physics engine and computer opponent, playable on the project page.
- A spider lily intro animation (`public/lily-intro.js`) that grows, blooms, and dissolves into the site.

## Built with

Next.js (App Router), React, TypeScript, Tailwind CSS. Deployed on Vercel.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things live

| What | Where |
| --- | --- |
| Projects (cards and detail pages) | `src/app/Projects/projects.ts` |
| Work history | `src/app/Experience/experience.ts` |
| Home page | `src/app/page.tsx` |
| Billiards game | `src/games/billiards/` |
| Intro animation | `public/lily-intro.js` |
| Link preview image | `src/app/opengraph-image.tsx` |

To add a project, add an entry to `projects.ts` and drop its images in `public/`. Set `featured: true` to show it on the home page.
