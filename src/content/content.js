import { contact, projects } from './information.js';

export const CONTENT = {
  siteTitle: "Jennifer's Building",
  siteTagline: "Step into the elevator and pick a floor.",

  // floor -1: each job is its own subway station (a room!). Edit freely.
  //   props:      up to 4 of  desk | crates | kiosk | rocket | trophy | shelf | plant   (things standing in the station)
  //   posters:    short phrases for the posters on the walls (only shown when there are no screens); false for none
  //   highlights: { metric, unit, title, how, body } list, X-Y-Z style (metric+unit = the number, title = the result, how = how I did it): shown with the story (billboard + desk README), and on the whiteboard when there are no screens
  //   screens:    up to 5 { img, title, body }: framed screenshots on the walls (7 if there's no demo TV)
  //   stats:      [{ value:'22,000+', label:'patients' }]: big numbers painted across the track
  //   tech:       [{ name, plush, icon, color, use }]: plushies on a table that visitors can pick up
  //               plush: atom | palette | swirl | hexagon | train | elephant | flame | blob
  //   ticker:     optional text for the scrolling arrival board (default: station · role · dates)
  //   repo:       optional link, shown on the desk computer (and used for timeline PR links)
  //   toolbox:    optional [{ name, use }] for a 'toolbox' panel at toolboxX on the main wall
  //   billboardX, teamX, boardX, boardY, boardScale: optional positions (and the highlights board's size) on the main wall
  //   team:       optional { img, caption, body, more?: [{ img, caption, body, portrait?, first? }] }: corkboard polaroids, up to three
  //               (portrait: a tall polaroid · first: pin it before the main photo)
  //   timeline:   [{ when, title, body, pr?, star? }]: the "sprint line" along the right wall, oldest first
  //   story:      optional { problem, built, impact }: the billboard and desk README tell it in that order
  //   callCenter: optional true: a live quota board and a desk phone that rings with callers to book
  //   floorDecal: optional image path: painted on the platform floor (its white background is knocked out)
  //   redesign:   optional { domain, warning, pages: [{ name, old?, new?, mine? }] }: an old and a new computer on the main wall
  //               (mine: a sticky note on the new computer, for pages you built)
  //   scraper, paperPile, scanner: optional true; catalog: optional [{ sku, type: Scanner | Printer | MFP }]: the Avision pieces (world/avision.js)
  //   firstPR:    optional { num, url, title, merged, adds, dels, lines, body }: a framed PR card (world/stations/antalmanac.js)
  //   wip:        optional { feature, percent, body }: half the station is a construction site for the feature in progress
  //   before:     optional { notes: [...], lists: [...], tag }: a messy "the old way" corkboard beside the demo TV
  //   demo:       optional { youtube:'<video id>', poster:'photos/…jpg' }: a wall TV that plays the video
  //   accent, wall, dado, floor: optional colours for the station (any CSS colour or 0x hex)
  jobs: [
    { station: "AntAlmanac", role: "Full Stack Developer", dates: "Nov 2026 – Present",
      blurb: "AntAlmanac is UCI's open-source course scheduler, built by students in ICSSC. My first PR (before I'd even joined) fixed when enrollment changes close: Friday at 5:00 PM, per UCI policy. Now I'm on the team building a friends feature, so half of this station is still under construction.",
      repo: "https://github.com/icssc/AntAlmanac",
      team: { img: 'photos/experience/antalmanac/team.jpg', caption: 'the AntAlmanac team 🐜', body: "The team that maintains and adds features to AntAlmanac, UCI's course scheduler.",
        more: [{ img: 'photos/experience/antalmanac/icssc-internal.JPG', caption: 'ICSSC internal 🩷', body: 'The internal members of ICSSC, the student club behind AntAlmanac.' }] },
      billboardX: -5.7, teamX: -11.9,   // the right half is a construction site, so the billboard sits nearer the door to leave room for two polaroids
      highlights: [
        { metric: '20K+', unit: 'UCI students', title: 'Leading the friends & schedule-sharing feature', how: 'building it with React, tRPC and PostgreSQL (in progress!)',
          body: "Leading AntAlmanac's friends / schedule-sharing feature for its 20K+ UCI student users, built with React, tRPC and PostgreSQL. In progress!" },
        { metric: 'Fri 5 PM', unit: 'enrollment cutoff', title: 'Fixed when enrollment changes close', how: 'by matching canTermEnrollmentChange to UCI policy, with unit tests',
          body: "My first PR (before I joined): canTermEnrollmentChange now closes enrollment changes at Friday 5:00 PM, matching UCI's add/drop policy, with new unit tests." },
      ],
      props: ['desk'], posters: false,
      // the AntAlmanac pieces (see world/stations/antalmanac.js)
      firstPR: { num: 1926, url: 'https://github.com/icssc/AntAlmanac/pull/1926', title: 'fix: canTermEnrollmentChange', merged: 'merged Aug 2026', adds: 134, dels: 11,
        lines: ['Enrollment changes now close at Friday 5:00 PM,', 'matching UCI policy.', 'Added unit tests in termHelpers.test.ts.'],
        body: "My first AntAlmanac PR, before I joined the team: canTermEnrollmentChange now closes enrollment changes at Friday 5:00 PM, matching UCI's add/drop policy, and I wrote unit tests for it." },
      wip: { feature: 'friends feature', percent: 25,
        body: "I just joined the AntAlmanac team and I'm building a friends feature. This half of the station gets built as I ship PRs, so check back soon!" },
      accent: '#d6457f', wall: '#f7a8c8', dado: '#b8336b', floor: '#fbdbe8' },
    { station: "Archwest Capital", role: "Software Engineer Intern", dates: "Sept 2026 – Present",
      blurb: "I build internal tools for Archwest Capital's $2B loan portfolio: cleaning up its data so every tool agrees, and automating loan maturity campaign reports. Built with SQL Server, Retool and Azure.",
      stats: [{ value: '$2B', label: 'loan portfolio, one source of truth' }, { value: '29', label: 'column reports, automated' }],
      props: [], posters: false,
      // the hands-on pieces (see world/stations/archwest.js); everything in them is a made-up stand-in
      picklistMachine: true, reportMailer: true, house: true,
      // main wall, left to right: (the house) → billboard → door → highlights → toolbox
      billboardX: 5.8, boardX: -5.6, boardY: 3.2, boardScale: 1.08, toolboxX: -11.3,
      toolbox: [
        { name: 'SQL Server', use: 'the loan data and the reference tables I normalized' },
        { name: 'Retool', use: 'internal tools, and the Workflow behind the reports' },
        { name: 'Azure Logic Apps', use: 'emails each finished report to stakeholders' },
        { name: 'Excel', use: 'the 29-column campaign report itself' },
      ],
      highlights: [
        { metric: '$2B', unit: 'loan portfolio', title: 'Gave Retool, the API and SSMS one source of truth', how: 'by normalizing picklist data into a relational model with foreign keys',
          body: 'Normalized and standardized picklist data for a $2B loan portfolio into a relational reference-data model, enforcing valid values with foreign keys so Retool, the API and SSMS all draw from one source of truth.' },
        { metric: '29', unit: 'column report, automated', title: 'Automated loan maturity campaign reports', how: 'with a Retool Workflow, SQL Server and Azure Logic Apps',
          body: "Built a Retool Workflow that queries each campaign's loans from SQL Server, generates a 29-column Excel report, and emails it to stakeholders through Azure Logic Apps." },
      ],
      accent:'#4aa3a2', wall: '#4a66a3', dado: '#4a66a3', floor: 'rgb(63, 99, 162)' },
    { station: "ITTIA", role: "Software Engineer Intern", dates: "May 2026 – Aug 2026",
      blurb: "A remote internship on ITTIA's frontend. I got the Cypress end-to-end tests passing again (from 2 of 13 to 12 of 13), made query errors say what actually went wrong, and redesigned the dashboard home page, which leadership approved for production. We had standups three times a week.",
      stats: [{ value: '2 → 12', label: 'of 13 Cypress tests passing' }, { value: '29', label: 'Figma screens, approved for production' }],
      highlights: [
        { metric: '2 → 12', unit: 'of 13 tests passing', title: 'Made the Cypress E2E suite reliable', how: 'by fixing stale selectors and race conditions',
          body: "The tests still pointed at frontend elements that had been renamed, and some clicked before the data loaded. I fixed the selectors and the timing: 2 of 13 passing became 12 of 13." },
        { metric: '1 → many', unit: 'specific error messages', title: 'Made query errors say what went wrong', how: 'by naming the error in the toast and underlining it in the editor',
          body: "Every failed query used to show the same \"executed with errors\" toast. Now the toast names the error and where it is, and the query editor underlines the spot." },
        { metric: '29', unit: 'screens · 58 components', title: 'Got the dashboard redesign approved', how: 'by benchmarking 2 competitors and iterating with leadership for 6 weeks',
          body: 'Redesigned the dashboard home page across 29 Figma screens and 58 components, benchmarked against 2 competitors, and iterated with leadership over 6 weeks until it was approved for production.' },
      ],
      props: [], posters: false,
      // the hands-on pieces (see world/stations/ittia.js)
      testWall: true,
      // main wall, left to right: billboard → highlights → door → query playground → toolbox
      billboardX: 10.6, boardX: 5.0, boardY: 3.2, toolboxX: -11.4,
      toolbox: [
        { name: 'Cypress', use: 'the end-to-end tests I got passing again' },
        { name: 'React', use: 'the frontend, where I reworked error handling' },
        { name: 'Figma', use: 'the dashboard redesign: 29 screens, 58 components' },
      ],
      designWall: { before: 'photos/experience/ittia/home-before.jpg' },   // the home page as it is on ittia.com, shown before the redesign weeks
      // a made-up re-creation of the error-reporting work (no real screenshots): the same broken query, the old way and the new way
      queryPlayground: { x: -5.8 },
      accent: '#b8322f', wall: '#ef8a84', dado: '#8f1f22', floor: '#f6c9c4' },
    { station: "Avision", role: "Contract Software Developer", dates: "Mar 2026 – Jul 2026",
      blurb: "Avision Labs makes scanners and printers, and its website hadn't changed in years (it didn't even support HTTPS). I rebuilt it: a product catalog for 150+ SKUs with search and filters, an admin dashboard to manage it, and a scraper that keeps it in sync with Avision's global site every week.",
      stats: [{ value: '150+', label: 'products in the catalog' }, { value: '~95%', label: 'less manual data entry' }],
      props: [], posters: false,
      // the hands-on pieces (see world/avision.js)
      scraper: true, paperPile: true, scanner: true,
      // main wall, left to right: billboard → highlights → door → the old and new site computers
      billboardX: 9.6, boardX: 4.4, boardY: 3.1,
      catalog: [   // boxes on the catalog rack, bottom shelf first (AV122, AV176U and AD230 are from the old lease page; the rest are placeholders)
        { sku: 'AV122', type: 'Scanner' }, { sku: 'AV176U', type: 'Scanner' }, { sku: 'AD230', type: 'Scanner' }, { sku: 'AD240U', type: 'Scanner' }, { sku: 'AD280F', type: 'Scanner' },
        { sku: 'FB1200', type: 'Scanner' }, { sku: 'FB2280E', type: 'Scanner' }, { sku: 'AV332U', type: 'Scanner' }, { sku: 'AP30A', type: 'Printer' }, { sku: 'AP40', type: 'Printer' },
        { sku: 'AP60', type: 'Printer' }, { sku: 'AM30A', type: 'MFP' }, { sku: 'AM40', type: 'MFP' }, { sku: 'AM5640', type: 'MFP' }, { sku: 'AM7630', type: 'MFP' },
      ],
      // the website redesign: an old computer showing the old site beside a new one showing the new site (see redesign.js).
      // The CRT and the monitor step through the pages that have a new version; the CRT shows a 404 when the old site had none.
      redesign: {
        domain: 'avision-labs.com',
        warning: 'photos/experience/avision/web/old-1.jpg',                          // what visiting the old site looked like first
        pages: [
          { name: 'Home',           old: 'photos/experience/avision/web/old-2.jpg', new: 'photos/experience/avision/web/new-1.jpg' },
          { name: 'About',          old: 'photos/experience/avision/web/old-3.jpg', new: 'photos/experience/avision/web/new-2.jpg', mine: 'I built this page!' },
          { name: 'Products',       old: 'photos/experience/avision/web/old-4.jpg', new: 'photos/experience/avision/web/new-8.jpg', mine: 'I built the debounced search!' },
          { name: 'Sustainability', new: 'photos/experience/avision/web/new-3.jpg', mine: 'I built this page!' },
          { name: 'Support',        old: 'photos/experience/avision/web/old-5.jpg', new: 'photos/experience/avision/web/new-4.jpg', mine: 'I built this page, and its Web3Forms form!' },
          { name: 'Downloads',      old: 'photos/experience/avision/web/old-5.jpg', new: 'photos/experience/avision/web/new-5.jpg' },
          { name: 'Admin login',    new: 'photos/experience/avision/web/new-6.jpg' },
          { name: 'Admin',          new: 'photos/experience/avision/web/new-7.jpg' },
          { name: 'Lease',          old: 'photos/experience/avision/web/old-6.jpg' },
        ],
      },
      highlights: [
        { metric: '150+', unit: 'SKUs', title: 'Shipped a searchable product catalog', how: 'with React + TypeScript, Node.js and an admin dashboard for full CRUD',
          body: 'A product catalog for 150+ SKUs with search, filtering and an admin dashboard with full create/edit/delete, built with React + TypeScript, Tailwind, Node.js, NeonDB and Drizzle, deployed on Vercel and Railway.' },
        { metric: '~95%', unit: 'less manual data entry', title: 'Automated the weekly product sync', how: 'with a Cheerio scraper, PostgreSQL and GitHub Actions',
          body: "A Cheerio scraper syncs product data from Avision's global site into PostgreSQL every week through GitHub Actions, and emails a report with the Resend API." },
        { metric: '3', unit: 'pages + search', title: 'Built the About, Support and Sustainability pages', how: "plus the Web3Forms contact form and the catalog's debounced search",
          body: "The About, Support (with a Web3Forms contact form) and Sustainability pages, and the catalog's debounced search. Look for the sticky notes on the new computer." },
        { metric: 'HTTP → HTTPS', unit: 'old site to new', title: 'Replaced a legacy site, page by page', how: 'compare them on the two computers by the elevator',
          body: "The new site replaced a legacy one that didn't support HTTPS. Compare them on the two computers by the elevator." },
      ],
      // Avision blues: a pale sky wall, their navy along the bottom
      accent: '#2347a8', wall: '#5f97f0', dado: '#1d3a8f', floor: '#9cc0f5' },
    { station: "Commit the Change", role: "Full Stack Developer", dates: "Oct 2025 – Jun 2026",
      blurb: "Celebrating Life Community Health Center (CLCHC) is a non-profit that gives affordable healthcare to 22,000+ patients across Orange County. Its call center was tracking every provider's daily appointment goals by hand, across lists, chat messages and separate docs. We replaced all of that with one live dashboard.",
      // the problem → what we built → why it matters, from the project's requirements doc (billboard + desk README)
      story: {
        problem: "CLCHC's call center books appointments for providers across several clinic locations, and every provider has a daily appointment goal. Those goals lived in static lists, team chat messages and separate documents. There was no single up-to-date view, so providers got overbooked, updates got lost between locations, and the staff had to keep a lot of it in their heads.",
        built: "One shared dashboard. Managers set each provider's daily quota, staff tick progress up or down as they book, every change is logged, and each role (master, manager, staff, viewer) can only see and do what it should.",
        impact: "Fewer scheduling mistakes and less busywork, so staff can spend that time on patients. New staff get one standard place to learn, and the system is built to keep up as the clinic grows.",
      },
      // the "old way" corkboard by the demo TV: the scraps the dashboard replaced
      before: {
        // sticky notes: flip one over (on the board up close) to see what in the dashboard replaced it
        notes: [
          { text: 'overbooked again??', fix: "Live quota tracking: every provider's goal and progress for the day on one screen, and only managers can book past a quota." },
          { text: 'which list is the current one', fix: "There's only one list now: a shared dashboard that's always up to date." },
          { text: 'who changed this??', fix: 'The version log (my PR #105): every +1 and −1 with a name and a time on it.' },
          { text: 'is the 2pm still open?', fix: 'Progress updates live, so everyone sees the same count the moment someone books.' },
          { text: 'check the other doc', fix: "The provider directory: languages, accessibility and notes for every provider, all in one searchable place." },
          { text: 'goal: 14? or 12?', fix: "Quotas are worked out automatically from a provider's hours, and managers can still override them." },
        ],
        lists: [
          { text: 'provider list (FINAL) (2)', fix: 'Became the provider directory.' },
          { text: 'goals_monday_v3', fix: 'Became daily quota tracking.' },
        ],
        tag: 'static lists, team chats and separate docs',
      },
      ticker: "NOW ARRIVING:  COMMIT THE CHANGE   ✦   from scattered lists and chat threads to one live dashboard   ✦   built for Celebrating Life Community Health Center   ✦   Oct 2025 – Jun 2026   ✦   ",
      repo: "https://github.com/ctc-uci/clchc",
      demo: { youtube: '7NqFim_ag9o', poster: 'photos/experience/ctc/ctc.png', logo: true, title: 'CLCHC appointment dashboard', blurb: 'A walkthrough of the appointment platform we built for Celebrating Life Community Health Center.' },
      stats: [{ value: '22,000+', label: 'patients served by CLCHC' }, { value: '3 → 1', label: 'lists, chats & docs → one dashboard' }, { value: '9 months', label: 'Oct 2025 – Jun 2026' }],
      screens: [
        { img: 'photos/experience/ctc/quota-tracking.png', title: 'Quota tracking', body: "The home screen: each provider's appointment quota for the day, with live progress bars and notes for the front desk." },
        { img: 'photos/experience/ctc/audit-log.png', title: 'Audit log', body: 'Every +1 and −1 to a quota, with who made it and when.' },
        { img: 'photos/experience/ctc/provider-directory.png', title: 'Provider directory', body: 'Languages, accessibility, wellness visits and prescribing notes for every provider, so schedulers can match patients to the right one.' },
        { img: 'photos/experience/ctc/user-directory-redacted.png', title: 'User directory', body: 'Where managers approve new accounts and change roles. Each role (master, manager, staff, viewer) only sees and does what it should. (Names and emails blurred.)' },
        { img: 'photos/experience/ctc/settings-redacted.png', title: 'Settings', body: "Your account, plus the quota calculation factor managers use to work out each provider's daily goal automatically." },
      ],
      highlights: [
        { metric: '22K+', unit: 'patients served', title: 'Built an appointment management platform', how: 'with React and Chakra UI, on an Agile team of 15 engineers',
          body: 'Built a responsive React + JavaScript appointment management platform with Chakra UI for a nonprofit serving 22K+ patients, turning stakeholder requirements into accessible, production-ready interfaces on an Agile team of 15 engineers.' },
        { metric: '30%', unit: 'less backend fetching', title: 'Cut unnecessary data fetching', how: 'by caching server data with TanStack Query',
          body: "TanStack Query caches server data, so pages don't refetch what they already have: about 30% less unnecessary backend fetching." },
        { metric: '4', unit: 'roles, each with a portal', title: 'Locked down who can change what', how: 'with Firebase Auth middleware and role-based access control',
          body: 'REST endpoints in Node.js/Express on PostgreSQL with parameterized queries, and a central Axios client with Firebase Authentication middleware for role-based access. Four roles (master, manager, staff and viewer) each get their own portal, and an audit log records who changed which quota and when.' },
      ],
      tech: [
        { name: 'React', plush: 'atom', color: 0x61dafb, use: 'Every screen of the dashboard.' },
        { name: 'Chakra UI', plush: 'palette', color: 0x319795, use: 'The component library behind the tables, forms and modals.' },
        { name: 'TanStack Query', plush: 'swirl', color: 0xff4154, use: "Caches server data so pages don't refetch what they already have." },
        { name: 'Node.js', plush: 'hexagon', color: 0x5fa04e, use: 'Runs the API server.' },
        { name: 'Express', plush: 'train', color: 0x3a3a3a, use: 'API routes for quotas, providers, users and the audit log.' },
        { name: 'PostgreSQL', plush: 'elephant', color: 0x336791, use: 'Stores quotas, providers, users and every logged change.' },
        { name: 'Firebase Auth', plush: 'flame', color: 0xffca28, use: 'Sign-in, account requests and role-based access.' },
      ],
      team: { img: 'photos/experience/ctc/clchc.png', caption: 'the CLCHC team 💜', body: 'My team who worked to deliver software to our nonprofit, CLCHC, from 2025 to 2026!',
        more: [{ img: 'photos/experience/ctc/clchc-3.jpg', portrait: true, first: true, caption: 'our first photo together 📸', body: 'Our very first photo together as the CLCHC team!' },
               { img: 'photos/experience/ctc/clchc-2.jpg', caption: 'out in the dunes ☀️', body: 'Some of the CLCHC team out on the sand dunes.' }] },
      timeline: [
        { when: 'Nov 2025', pr: 12, title: 'Quota schema', body: 'My first PR: the database table for daily appointment quotas, which the rest of the dashboard is built on.' },
        { when: 'Jan 2026', pr: 30, title: 'Quota API routes', body: 'The Express routes the dashboard uses to create and update quotas.' },
        { when: 'Feb 2026', pr: 105, title: 'Version log', body: 'Built and mounted the version log table, searchable by editor or by provider. Before, nobody could tell who had changed a number; now every +1 and −1 has a name and a time on it.' },
        { when: 'Feb 2026', pr: 121, title: 'Edit user roles', body: "A modal for changing someone's role in the user directory. The table refetches after a change, so it updates right away." },
        { when: 'Feb 2026', pr: 102, star: true, title: 'Caching with React Query', body: 'As tech lead shadow, I moved quota tracking, the provider directory and the user directory from useEffect fetching to TanStack Query caching: a one-minute background refresh, searches that always pull fresh results, and a debounced user search backed by new filtering routes. +816 / −431 lines across 24 files.' },
        { when: 'Feb 2026', pr: 137, title: 'Loading skeletons', body: "Skeleton loaders for every page, plus fixed column widths so the tables don't jump around when the data arrives." },
        { when: 'Apr 2026', pr: 200, title: 'Master role handoff', body: 'The call center manager holds the one master role, and the plan was always that they could pass it on someday. This is that flow: a step-by-step handoff to another user, with a debounced user search and loading skeletons.' },
      ],
      props: ['desk'],
      callCenter: true,                                  // the quota board + ringing phone corner (see quota.js)
      floorDecal: 'photos/experience/ctc/ctc.png',      // painted on the platform floor
      accent: 'rgb(136, 100, 190)', wall: 'rgb(70, 29, 132)', dado: 'rgb(70, 29, 132)', floor: 'rgb(54, 25, 98)' },
  ],
  // floor 1: gallery
  gallery: [
    { title: "💜 clchc", caption: "💜 clchc", body: "my team who worked to deliver software to our nonprofit CLCHC from 25-26!!!", c1: "#a5a1f2", c2: "#6c63c9", img: "photos/gallery/clchc.jpg" },
    { title: "🐜 antalmanac", caption: "🐜 antalmanac",   body: "my team (26-27) who works to maintain and add features to UCI's course scheduling platform AntAlmanac scheduler!", c1: "#70a1e9", c2: "#3d71be", img: "photos/experience/antalmanac/team.jpg" },
    // { title: "malatang", caption: "favorite food", body: "malatang is my all time favorite food", c1: "#ffd166", c2: "#ef8354", img: "photos/gallery/malatang.jpg" },
    { title: "📍 nara", caption: "📍 nara", body: "june 16, 2025",  c1: "#e9c46a", c2: "#e76f51", img: "photos/gallery/nara.jpg" },
    { title: "📍 tanaka farms", caption: "📍 tanaka farms", body: "oct. 24, 2026", c1: "#84dcc6", c2: "#4aa3a2", img: "photos/gallery/bf.jpg" },
    { title: "me", caption: "self portrait",   body: "this is me!.", c1: "#f7b267", c2: "#f4845f", img: "photos/gallery/me.jpg" },
    { title: "📍 la jolla",    caption: "📍 la jolla",       body: "i love hiking!!! this is at ho chi minh trail", c1: "#ef959d", c2: "#b5446e", img: "photos/gallery/sd.jpg" },
    { title: "梦梦", caption: "meng meng",       body: "my dog", c1: "#9bc1bc", c2: "#5d7f86", img: "photos/gallery/mengmeng.jpg"},
    { title: "mom and dad", caption: "my parents", body: "my super duper supportive parents who are always rooting for me", c1: "#bddbb4", c2: "#80b06f", img: "photos/gallery/parents.jpg" },
    { title: "peak", caption: "favorite game",   body: "my favorite game is Peak!! (still working on ascent 4..)", c1: "#cdb4db", c2: "#8f6fb0", img: "photos/gallery/peak.jpg" },
  ],

  // Floor 1: little contact posters on the side walls (click one to open it).
  //   glyph: big symbol on the poster.  handle: the small line under the title.  resume: true => opens the résumé.
  contacts: [
    { title: "Email",    glyph: "@",   handle: contact.email,     link: `mailto:${contact.email}`, linkLabel: "Send an email ↗", color: "#ff8fab", note: "say hi!" },
    { title: "GitHub",   glyph: "</>", handle: "@jenniyan",       link: contact.github,            linkLabel: "Open GitHub ↗",   color: "#a5a1f2", note: "peek at my code" },
    { title: "LinkedIn", glyph: "in",  handle: "in/jenniyan",     link: contact.linkedin,          linkLabel: "Open LinkedIn ↗", color: "#7fd1c1", note: "let's connect" },
    { title: "Résumé",   glyph: "CV",  handle: "one page, PDF",   resume: true,                                                   color: "#ffc857", note: "the short version" },
  ],

  // Floor 1: favorite things standing around the room. They land in a different spot each visit.
  //   name: shown when you look at it.   line: what pops up when you say hi. Make these yours!
  favorites: {
    wooloo:     { name: "Wooloo",      line: "Wooloo: one of my favorite things." },
    bennett:    { name: "Bennett",     line: "Bennett: one of my favorite things." },
    furina:     { name: "Furina",      line: "Furina: one of my favorite things." },
    bingbong:   { name: "Bing Bong",   line: "Bing Bong: one of my favorite things." },
    wingman:    { name: "Wingman",     line: "Wingman: one of my favorite things." },
    lunarpiper: { name: "Lunar Piper", line: "Lunar Piper: one of my favorite things." },
    absol:      { name: "Absol",       line: "Absol: one of my favorite things." },
    navia:      { name: "Navia",       line: "Navia: one of my favorite things." },
    minipekka:  { name: "Mini P.E.K.K.A", line: "Mini P.E.K.K.A: one of my favorite things." },
    sylveon:    { name: "Sylveon",     line: "Sylveon: one of my favorite things." },
    giratina:   { name: "Giratina",    line: "Giratina: one of my favorite things." },
    peakChef:   { name: "Peak Chef",   line: "Peak Chef: one of my favorite things." },
    peakCrab:   { name: "Peak Crab",   line: "Peak Crab: one of my favorite things." },
    peakOrange: { name: "Peak Orange", line: "Peak Orange: one of my favorite things." },
  },

  // The résumé: a folder on a little stand in the elevator. Pick it up (E), press F to read it.
  resume: {
    name: "Jennifer's Résumé", 
    pdf: "./src/assets/resume.pdf", downloadName: "JenniferYan_Resume.pdf",
    desc: "Everything on one page. Open it full size or download a copy.",
    pickupLine: "Got the résumé! Press F to read it.",
    catLine: "The cat skims it and says you're hired. (The cat cannot hire you.)",
  },

  // Things visitors can pick up, inspect, throw, and give to the cat on floor 3.
  // shape: plush | ramen | fish | yarn | star | book | mug   (swap in your own later)
  // floor: -1 subway, 1 gallery, 2 museum, 3 guest room.  at: [x, z] on that floor.  y: optional height.
  // catLikes: true => the cat accepts it as a gift (and keeps it in a pile that is remembered).
  artifacts: [
    { id: "plush",   name: "Bedroom Plushie",  shape: "plush",   color: 0xc89b7b, floor: 3,  at: [2.2, -8.9], catLikes: true,  catLine: "The cat adopts the plushie immediately.", desc: "Placeholder: the story of this plushie — where it came from, why it matters." },
    { id: "noodles", name: "Bowl of Noodles",  shape: "ramen",   color: 0xff8fab, floor: -1, at: [6.5, -3.4],         catLikes: true,  catLine: "The cat has opinions about noodles. Positive ones.", desc: "Placeholder: your go-to comfort food. Throw it if you must." },
    { id: "fish",    name: "Toy Fish",         shape: "fish",    color: 0x4aa3a2, floor: 1,  at: [7.4, -3.7],         catLikes: true,  catLine: "A perfect fish. The cat does a little hop.", desc: "Placeholder: a toy fish. Obviously for the cat." },
    { id: "yarn",    name: "Ball of Yarn",     shape: "yarn",    color: 0xff8fab, floor: 1,  at: [-6.4, -14.2],       catLikes: true,  catLine: "Yarn! The cat is already plotting.", desc: "Placeholder: something you knit, or meant to." },
    { id: "star",    name: "Lucky Star",       shape: "star",    color: 0xffd166, floor: 2,  at: [-1.4, -3.6],        catLikes: true,  catLine: "The cat bats the star around gleefully.", desc: "Placeholder: a small good-luck charm." },
    { id: "book",    name: "Favorite Book",    shape: "book",    color: 0x5b8def, floor: 2,  at: [7.4, -3.3],         catLikes: false, catLine: "The cat sniffs the book, then sits on it.", desc: "Placeholder: a book you keep coming back to." },
    { id: "mug",     name: "Coffee Mug",       shape: "mug",     color: 0xffc857, floor: -1, at: [29.4, -4.2],       catLikes: false, catLine: "The cat is not a coffee person.", desc: "Placeholder: your mug, your drink, your ritual." },
  ],

  // Floor 2: museum. shape: knot | ico | octa | dodeca | torus | cone
  // projects come from information.js (jobs with a subway station are left out there).
  // museum-only extras per title: short plinth name, shape (knot | ico | octa | dodeca | torus | cone), color
  projects: projects.map(p => {
    const look = {
      'Kinnect':                       ['Kinnect',      'knot',   0xff7a45],
      'Fair&':                         ['Fair&',        'ico',    0x4aa3a2],
      'Envoy: AI Postgres Client':     ['Envoy',        'octa',   0xf2b84b],
      'Minecraft Portfolio':           ['Minecraft Portfolio','torus', 0xa5a1f2],
      'Saucynator':                    ['Saucynator',   'dodeca', 0xef959d],
    }[p.title] || [p.title.startsWith('ML ') ? 'Pneumonia ML' : p.title, 'cone', 0x84dcc6];
    const links = [/^https?:/.test(p.demo || '') && `Demo: ${p.demo}`, p.devpost && `Devpost: ${p.devpost}`, p.repo && `Repo: ${p.repo}`].filter(Boolean);
    return {
      title: p.title, short: look[0], tag: p.tag, shape: look[1], color: look[2], cover: p.cover,
      youtube: (p.demo || '').match(/(?:youtu\.be\/|[?&]v=)([\w-]{11})/)?.[1] || '',   // a YouTube demo plays right in the card
      blurb: [p.date, p.description, p.award, `Built with ${p.tech.join(', ')}.`, links.join('\n')].filter(Boolean).join('\n\n'),
      link: p.demo || p.devpost || p.repo || '',
      linkLabel: p.demoLabel || (/youtu/.test(p.demo || '') ? 'Open on YouTube ↗' : p.demo ? 'Read the report ↗' : p.devpost ? 'Open on Devpost ↗' : 'Open the repo ↗'),
    };
  }),
};

// Immediate, dependency-free DOM wiring: the title/tagline should appear the
// instant this file loads, without waiting on three.js, fonts, or anything else.
document.getElementById('siteTitle').textContent = CONTENT.siteTitle;
document.getElementById('siteTagline').textContent = CONTENT.siteTagline;
