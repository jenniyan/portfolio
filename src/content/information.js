/* ==========================================================================
   Portfolio information: about, contact, experiences, projects, skills.
   Pulled from the old React portfolio (old/src/components/modals/* and
   old/src/components/common/portfolioData.js). Plain ES module, no build step:
     import { contact } from './information.js';
   Image paths are relative to the repo root.
   ========================================================================== */

export const about = {
  name: "Jennifer Yan",
  headline: "Full stack developer · Computer Science @ UC Irvine",
  bio: [
    "Hi! My name is Jennifer Yan.",
    "I am a full stack developer studying computer science at UC Irvine.",
    "I am most passionate about creating tech that makes a difference. Currently, I am most interested in AI/ML in automotive/healthcare industries and cybersecurity.",
    "Outside of tech, I love artsy activities such as painting, scrapbooking, and crocheting.",
  ],
};

export const contact = {
  email: "jenniy16@uci.edu",
  github: "https://github.com/jenniyan",
  linkedin: "https://www.linkedin.com/in/jenniyan/",
};

export const resume = {
  pdf: "src/assets/resume.pdf",
  downloadName: "JenniferYan_Resume.pdf",
};

// Newest first.
export const experiences = [
  {
    title: "Software Engineering Intern",
    company: "Archwest Capital",
    date: "Sep 2026 – Present",
    description:
      "Building and validating internal tools to improve financial reporting accuracy and speed up cross-team workflows.",
    tech: ["Retool", "SQL", "Microsoft Azure"],
    cover: "old/src/assets/archwest-cover.jpg",
  },
  {
    title: "Software Engineering Intern",
    company: "Ittia",
    date: "May 2026 – Aug 2026",
    description:
      "Improved Cypress E2E test reliability from 2/13 to 12/13 passing, added row/column-level SQL error markers to close a UX gap, and led a Figma redesign of the dashboard home page (29 screens across 6 weeks of leadership reviews) that was approved for production.",
    highlights: [
      "Cypress E2E tests: 2/13 → 12/13 passing",
      "Row/column-level SQL error markers",
      "Led a 29-screen Figma dashboard redesign, approved for production",
    ],
    tech: ["React", "Tailwind CSS", "Node.js", "Express", "PostgreSQL (Neon)", "Cypress", "Figma"],
    cover: "old/src/assets/ittia-cover.png",
  },
  {
    title: "Full Stack Developer",
    company: "Commit the Change",
    date: "Oct 2025 – Jun 2026",
    description:
      "Built a centralized appointment management platform for non-profit Celebrating Life Community Health Center (CLCHC), which provides affordable healthcare to 22,000+ patients in Orange County. Features daily appointment quota creation, live quota-progress tracking, version logs, and tiered permission portals. Implemented a data caching solution with TanStack Query (react-query), reducing unnecessary backend fetching.",
    highlights: [
      "Serves a clinic with 22,000+ patients",
      "Quota creation, live progress tracking, version logs, tiered permissions",
      "TanStack Query caching to cut unnecessary backend fetches",
    ],
    tech: ["React", "Chakra UI", "HTML/CSS", "Node.js", "Express", "PostgreSQL", "Firebase Auth", "TanStack Query"],
    repo: "https://github.com/ctc-uci/clchc",
    cover: "old/src/assets/clchc-cover.png",
  },
];

// Newest first.
export const projects = [
  {
    title: "Kinnect",
    date: "Jan 2026 – Jun 2026",
    tag: "Best project · IN4MATX 43",
    description:
      "A location-based social prototype that helps people discover and connect with nearby users using tags, live video, and chat. It's designed to make meeting and talking with new people feel easy and natural.",
    award: "Won best project in UCI's IN4MATX 43 Spring '26 cohort (293 students, ~60 projects).",
    tech: ["React Native", "Expo", "Node.js", "Express", "Redis"],
    demo: "https://www.youtube.com/watch?v=w8Q-sfP9mt8",
    repo: "https://github.com/jenniyan/kinnect",
    cover: "photos/projects/kinnect.jpg",
  },
  {
    title: "Fair&",
    date: "May 2026",
    tag: "VenusHacks",
    description:
      "Women are disproportionately assigned non-promotable tasks (NPTs) in the workplace. Fair& is an AI-powered Slack tool that detects and tracks NPTs in workplace conversations to uncover invisible labor imbalances. It analyzes messages in real time and visualizes workload equity through interactive analytics dashboards.",
    tech: ["JavaScript", "React", "Node.js", "Express", "Slack Bolt SDK", "Claude API", "Supabase"],
    repo: "https://github.com/jenniyan/fairand",
    devpost: "https://devpost.com/software/fair-le4gy0",
    cover: "photos/projects/fairand.jpg",
  },
  {
    title: "Envoy: AI Postgres Client",
    date: "Mar 2026",
    tag: "IrvineHacks",
    description:
      "An AI-powered Postgres client that lets you query any PostgreSQL database using natural language. Envoy translates your request to SQL, shows exactly which rows will change, tells you the risk level, and asks for approval before a single row is touched.",
    tech: ["TypeScript", "Next.js", "Claude API", "Postgres MCP", "shadcn", "Tailwind CSS", "Vercel AI SDK"],
    demo: "https://youtu.be/aV2i10SZUNM",
    repo: "https://github.com/Satchel05/IrvineHacks2026",
    devpost: "https://devpost.com/software/envoy-ai-postgres-client",
    cover: "photos/projects/envoy.jpg",
  },
  {
    title: "Minecraft Portfolio",
    date: "Dec 2025 – Dec 2026",
    tag: "My old portfolio",
    description:
      "My first portfolio: an interactive Minecraft-themed room built in React, where clicking objects in the room opens modals about my experience and projects. It's still online if you want to look around.",
    tech: ["React", "JavaScript", "HTML/CSS"],
    demo: "/old/",
    demoLabel: "Visit the old portfolio ↗",
    repo: "https://github.com/jenniyan/jenyanportfolio",
    cover: "photos/projects/portfolio.jpg",
  },
  {
    title: "Saucynator",
    date: "Jun 2024 – Aug 2024",
    tag: "Chatbot",
    description:
      "A simple, fun chatbot built with OpenAI's GPT-3.5 that suggests recipes based on ingredients users already have. An exploratory project to learn prompt design and long-term memory, and to make cooking feel more approachable for beginners.",
    tech: ["Python", "Flask", "Google Colab", "OpenAI API", "HTML/CSS/JS"],
    demo: "https://youtu.be/btvi3-Ft-s4",
    repo: "https://github.com/jenniyan/saucynator",
    cover: "photos/projects/saucynator.jpg",
  },
  {
    title: "ML for Pediatric Pneumonia Detection from X-rays",
    date: "Apr 2024 – Jul 2024",
    tag: "Research",
    description:
      "Research paper, completed with 1-on-1 mentor guidance, analyzing machine learning models for classifying lung X-ray images for pneumonia. Trained and tested three models (a custom scikit-learn model, an OpenAI zero-shot classifier, and a pretrained pneumonia detection model) and compared their accuracy, efficiency, and potential improvements.",
    tech: ["Python", "NumPy", "Matplotlib", "scikit-learn", "TensorFlow"],
    demo: "https://docs.google.com/document/d/1lzkesxp3Uh44X8hECLNe2RMTWxz470mHqzMn6l8UUuo/edit?tab=t.0#heading=h.32d7h9xrbifb",
    repo: "https://github.com/jenniyan/machine_learning",
    cover: "photos/projects/ml.jpg",
  },
];

// level: Advanced | Intermediate | Familiar
export const skills = [
  {
    category: "Languages",
    items: [
      { name: "Python", level: "Advanced" },
      { name: "HTML/CSS", level: "Intermediate" },
      { name: "JavaScript", level: "Intermediate" },
      { name: "SQL", level: "Intermediate" },
      { name: "TypeScript", level: "Familiar" },
      { name: "Java", level: "Familiar" },
    ],
  },
  {
    category: "Web Development",
    items: [
      { name: "HTML/CSS", level: "Advanced" },
      { name: "Tailwind CSS", level: "Intermediate" },
      { name: "JavaScript", level: "Intermediate" },
      { name: "React", level: "Intermediate" },
      { name: "TypeScript", level: "Familiar" },
      { name: "Next.js", level: "Familiar" },
      { name: "PostgreSQL", level: "Familiar" },
      { name: "Node.js", level: "Familiar" },
      { name: "Express", level: "Familiar" },
      { name: "Firebase", level: "Familiar" },
    ],
  },
  {
    category: "Developer Tools",
    items: [
      { name: "Git", level: "Advanced" },
      { name: "GitHub", level: "Advanced" },
      { name: "VS Code", level: "Advanced" },
      { name: "Slack", level: "Advanced" },
      { name: "pgAdmin", level: "Intermediate" },
      { name: "npm / yarn", level: "Intermediate" },
      { name: "Docker", level: "Familiar" },
      { name: "Postman", level: "Familiar" },
    ],
  },
  {
    category: "Python Libraries",
    items: [
      { name: "NumPy", level: "Advanced" },
      { name: "urllib", level: "Intermediate" },
      { name: "Matplotlib", level: "Intermediate" },
      { name: "Pandas", level: "Familiar" },
      { name: "Plotly", level: "Familiar" },
      { name: "PyTorch", level: "Familiar" },
      { name: "Flask", level: "Familiar" },
      { name: "pytest", level: "Familiar" },
      { name: "scikit-learn", level: "Familiar" },
      { name: "TensorFlow", level: "Familiar" },
    ],
  },
];
