# 🌍 SPACESAGE – The Earth Jukebox

NASA Space Apps Challenge 2026 · Challenge: *The Earth Information Jukebox*

SPACESAGE turns NASA Earth Information Center pictures into music. Each picture is read from left to right and played as a melody, so people who cannot read a chart can still hear how our planet is changing.

**Live site:** [spacesage.netlify.app](https://spacesage.netlify.app)

**Team SPACESAGE:** Md Zubair Hossain · Md Zarif Hossain

[![Tests](https://img.shields.io/badge/tests-21%20passing-4FD1C5)](tests/run.js)
[![License: MIT](https://img.shields.io/badge/license-MIT-FB923C)](LICENSE)

---

## What you can do

- **Jukebox:** choose one of six climate topics, or your own picture, and press play.
- **Story mode:** one button plays all six topics in order, with a caption for each.
- **Signal view:** the three sound layers drawn as lines, with a playhead that moves with the sound.
- **Export as WAV:** download the melody of any topic, or of your own picture, as a sound file.
- **Describe aloud:** reads the description and the sound summary (where the browser supports speech).
- **Feel the melody:** vibrates with the melody on Android Chrome (feature-detected, off by default).
- **Keyboard:** Space plays or pauses; Tab reaches every control.

## How it works

1. The picture is cut into **48 time slices**, read left to right.
2. Each slice is split into **three bands** (top, middle, bottom). Warmth (red minus blue) and brightness are measured in each band; contrast is measured in the whole slice.
3. The **middle band** sets the lead melody (warmer = higher). The **bottom band** sets a deep bass and the **top band** a high shimmer. Brightness sets loudness; sharp contrast adds a short tick.
4. Each topic has its own voice: scale, instrument, rhythm and tick sound.
5. Playback uses a **lookahead scheduler**: a timer runs every 25 ms and schedules every note that starts within the next 120 ms. The timer cannot drift the sound.

The analysis is the same in the page (`js/analysis.js`) and in Python (`python/analyze.py`). On the same test picture the two agree to within 10⁻¹³.

## Project structure

```
index.html            the page
style.css             the look (light and dark themes)
js/boot.js            marks that JavaScript is on (content stays visible without it)
js/analysis.js        measures a picture: 48 slices × 3 bands (pure functions, no page code)
js/engine.js          the sound: voices, one scheduling function, live player, offline render, WAV writer
js/app.js             the page logic: topics, uploads, story mode, signal view, export, speech
js/site.js            the page behaviour: navigation, reveal, hero animation, download button
images/               the 11 NASA pictures (800 px wide)
audio/  data/         pre-made audio and measurements from the Python pipeline
python/analyze.py     the same analysis in Python, to make audio and data files
tests/run.js          21 automated checks (no browser needed)
tests/fixtures/       reference numbers from the Python pipeline
tools/build.py        builds spacesage.zip and spacesage-preview.html
netlify.toml          Netlify settings and security headers
vercel.json           Vercel settings and security headers
logo/                 the SPACESAGE logo (SVG and PNG)
SOURCES.md            where each picture came from, and the facts quoted on the page
```

## Run it

```bash
python -m http.server 8000      # then open http://localhost:8000
```

Do not double-click `index.html`: the browser needs a web server to read picture pixels.

Tests (Node 18 or newer, no install needed):

```bash
npm test        # or: node tests/run.js
```

The same tests run automatically on every push (see `.github/workflows/tests.yml`).

Pre-made audio and data (Python 3, `pip install pillow numpy`):

```bash
python python/analyze.py --all
```

Packages (zip for GitHub, Netlify or Vercel, and the single-file preview):

```bash
python3 tools/build.py
```

## Deploy

- **Netlify:** Add new site → Import from Git → choose the repository. Build command: empty. Publish directory: `.`. Settings are in `netlify.toml`.
- **Vercel:** New project → Import the repository. Framework: Other. Settings are in `vercel.json`.
- **GitHub Pages:** Settings → Pages → Branch `main`, folder `/ (root)`. `.nojekyll` is already there.

After publishing, paste the live link into `REPO` at the top of the download section in `js/site.js`, so the "View on GitHub" button works.

## Speed and safety

- **First screen:** 28 KB gzip for the page, its style and its scripts (measured by `tests/run.js`). No external requests, no web fonts.
- **Pictures and audio load only when a topic is chosen.** The largest picture is 58 KB; all 11 together are about 492 KB.
- **Preview file:** 1.5 MB, with everything inside.
- **Click:** after a topic's first visit, a click takes about 1.5 ms of script time (measured in the test sandbox).
- **Security headers** (Netlify and Vercel): a Content-Security-Policy that allows only the site's own scripts and styles, no external resources, and no framing.
- **Without JavaScript** the whole content is visible (reveal animations only run with JavaScript).

## Accessibility and browser support

- Labels on every control, live status messages, a written description of every picture, and a text summary of where the melody goes.
- Reduced-motion setting respected: no moving graphics.
- Speech output works where the browser provides speech synthesis.
- Vibration works on Android Chrome only. Safari on iOS has never implemented the Vibration API, so the control is hidden there.

**If the vibration does not work:**
1. Open the website itself (the Netlify or Vercel link) in Android Chrome. Preview windows inside other pages often block vibration.
2. Turn on touch vibration in the phone's settings (Sound or Haptics) and keep battery saver off.
3. Tick "Feel the melody". The phone should buzz at once. If it does not, the message under the box says why.
4. Keep the tab in front; browsers stop vibration in background tabs.
- WAV export needs the Web Audio offline rendering support found in current Chrome, Edge, Firefox and Safari.

## Checks made before publishing

- 21 automated checks pass (`node tests/run.js`): analysis against the Python numbers, the scheduler against a fake audio clock (order, timing, pause, resume, stop), WAV header and peak level, uploads, the story from start to finish, interruption, export, missing features, links, translations, security headers and speed.
- An upside-down picture now changes the bass and shimmer layers (48 of 48 slices).
- The earlier bug where "My own image" showed the last topic instead of the upload is covered by a test.

## Not done yet

- A test on real browsers and phones (this project was checked with a fake browser and a fake audio clock).
- Listening tests with blind and low-vision people, which are the next step for the claims about accessibility.

## Credits and licence

Imagery: NASA, NASA Scientific Visualization Studio, Earth Information Center, NOAA and the National Interagency Fire Center, as listed in SOURCES.md. NASA imagery follows NASA's media usage guidelines. Code: MIT licence (see LICENSE). This project is not endorsed by NASA and uses no NASA logo.
