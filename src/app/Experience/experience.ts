// Technical jobs list languages, non-technical jobs list skills
  export type Experience = {
    company: string;
    role: string;
    logo: string;
    startDate: string;
    endDate?: string; // leave out for a job you still have
    bullets: string[];
    current?: boolean;
    projectLink?: string;
  } & (
    | { technical: true; languages: string[] }
    | { technical: false; skills: string[] }
  );

  export const experiences: Experience[] = [
    {
      company: "Harmonee AI",
      role: "Software Engineer",
      logo: "/harmonee.png",
      startDate: "Nov 2026",
      bullets: [
        "Shipped two staff dashboards for a local government client to staging and production: single sign-on portals in Python and Flask, packaged as Docker images with GitLab CI deploys.",
        "Built the MCP server for the company's Rust and WebAssembly dashboard platform: tool discovery, org-scoped authorization, and a bridge for users' own AI agents, all test-first.",
        "Ported a Rust usage monitor for AI subscriptions from Windows to Linux and macOS: GTK top-bar widget, keyring storage, settings page, and installer.",
        "Integrated an AI email agent with the dashboards: shared login, account sync, and per-department Docker deployment.",
        "Wrote an Obsidian plugin in TypeScript that adds a chat sidebar for local AI coding agents, with a provider-adapter design for Claude Code, Codex, and other CLIs.",
        "Built a zero-dependency Node.js dashboard that estimates project progress from notes and git history and tracks Claude Code token usage live.",
        "Maintain the Claude Code side of the company's internal engineering plugin.",
      ],
      languages: ["Python", "Rust", "TypeScript", "Flask", "Docker", "GitLab CI", "MCP"],
      technical: true,
      current: true,
    },
    {
      company: "Harmonee AI",
      role: "Software Engineer Intern",
      logo: "/harmonee.png",
      startDate: "Aug 2026",
      endDate: "Oct 2026",
      bullets: [
        "Built a staff dashboard in Python, Flask, and SQLAlchemy that puts a local government client's phone and email agents behind one login.",
        "Designed an onboarding agent as a portable Claude Code plugin on top of the company's internal knowledge-retrieval server.",
        "Developed internal tooling and AI systems in Python, Rust, and Claude Code plugins to automate team workflows.",
      ],
      languages: ["Python", "Flask", "SQLAlchemy", "Rust"],
      technical: true,
    },
    {
      company: "Basin Family Janitorial",
      role: "Freelance Software Engineer",
      logo: "/basin.png",
      startDate: "Aug 2026",
      bullets: [
        "Designed, built, and deployed a time tracking web app for Basin Family Janitorial, now used daily by the full 12 person team.",
        "Replaced manual hour tracking and text message pay period submissions.",
        "Built an admin dashboard that can export punches directly to Gusto for payroll.",
      ],
      languages: ["Next.js", "TypeScript", "Supabase", "Vercel"],
      technical: true,
      projectLink: "/Projects/basin-time-tracker",
    },
    {
      company: "Basin Family Janitorial",
      role: "Cleaner",
      logo: "/basin.png",
      startDate: "Jul 2026",
      bullets: [
        "Part-time cleaner for local medical businesses across Klamath Falls.",
        "Independently built and maintain the company's time tracking web app.",
      ],
      skills: ["Time Management", "Reliability", "Attention to Detail"],
      technical: false,
    },
    {
      company: "Starbucks Coffee Company",
      role: "Shift Supervisor",
      logo: "/starbucks.png",
      startDate: "Sep 2025",
      bullets: [
        "Lead the team during shifts, delegating tasks to partners and making key operational decisions.",
        "Handle and par store cash deposits and registers.",
        "Maintain a clean, organized cafe while making sure every customer has a great experience.",
        "Train and coach new partners to uphold Starbucks standards and service quality.",
        "Resolve customer issues quickly and positively.",
      ],
      skills: ["Team Leadership", "Team Coordination", "Cash Handling", "Training", "Problem Solving"],
      technical: false,
    },
    {
      company: "Starbucks Coffee Company",
      role: "Barista",
      logo: "/starbucks.png",
      startDate: "Jul 2022",
      endDate: "Sep 2025",
      bullets: [],
      skills: ["Teamwork", "Adaptability", "Customer Service"],
      technical: false,
    },
  ];
