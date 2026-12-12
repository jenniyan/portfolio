# portfolio

A walkable 3D portfolio: you ride an elevator between floors (a photo gallery, a project museum,
a guest room, and a subway where every job is its own station). Plain HTML + ES modules + three.js,
no build step.

## Running it

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

## Where things live

```
index.html              the page: HTML for the overlays + loads src/main.js
src/
  main.js               entry point: wires everything together, runs the frame loop
  content/              ✏️  THE WORDS — edit these to change what the site says
    content.js            jobs/stations, projects, gallery photos, about, links
    information.js        contact info
  world/                one file per floor
    elevator.js           the elevator + switching floors
    gallery.js            floor 1: about-me photo walk
    museum.js             floor 2: projects on plinths
    guestroom.js          floor 3: guestbook wall, cat
    subway.js             floor -1: one station per job (builds the shared station pieces)
    stations/             pieces only one station uses
      avision.js            robot scraper, catalog shelf, paper pile, scanner
      redesign.js           old vs new computer (Avision website)
      quota.js              live quota board + phone (CLCHC)
  player/               you
    player.js             movement, mouse look, "what am I aiming at"
    hands.js              the hands/feet you see
    items.js              everything you can pick up and carry
  ui/                   2D screens on top of the 3D world
    ui.js                 modal, toast, "press E" prompt
    exhibits.js           walk-up info cards
    metro.js              the subway route map
    desktop.js            pretend computer desktop
    corkboard.js          "the old way" corkboard close-up
    guestbook.js          leave-a-drawing screen + API client
  core/                 engine helpers (you rarely need to touch these)
    scene.js              renderer, cameras
    graphics.js           box(), label(), mat(), the toon look and outlines
    models.js, assets.js  loading the 3D models
    decor.js              reusable furniture/props
    physics.js            bouncy objects (Rapier)
    dom.js, highlight.js  tiny helpers, hover outline
  audio/                music + sound effects (all generated, no audio files)
  styles/main.css       styles for the 2D overlays
  assets/               3D models (assets/models/) and resume.pdf
photos/                 images shown in the world
  experience/<job>/       screenshots + team photos per station
  gallery/                about-me photos
api/  db/  admin/       guestbook backend: Vercel functions, Postgres schema, approval page
old/                    the previous React portfolio (kept for reference, not deployed)
_raw/                   raw asset downloads (git-ignored, not deployed)
```

## Common edits

- **Change text on a station / project / gallery photo:** `src/content/content.js`
- **Add a screenshot or team photo:** drop it in `photos/experience/<job>/` and reference it in `content.js`
- **Change how a station looks:** `src/world/subway.js` (shared) or `src/world/stations/` (one-off pieces)
- **Change a popup/overlay:** `src/ui/` + `src/styles/main.css`
