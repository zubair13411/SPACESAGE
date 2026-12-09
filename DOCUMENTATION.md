# SPACESAGE – Documentation

NASA Space Apps Challenge 2026 · Challenge: *The Earth Information Jukebox*
Team: SPACESAGE (Md Zubair Hossain, Md Zarif Hossain) · Live site: https://spacesage.netlify.app

> Items marked *(confirm)* still need checking against the official 2026 judging guide (due around 13 November). Everything else has been checked against the sources listed in SOURCES.md. Replace every `<...>` placeholder with your final details.

---

## 1. The idea in one paragraph

NASA's Earth Information Center (EIC) shows our changing planet through beautiful visuals, but sight-only presentation excludes blind and low-vision people and limits how anyone can *feel* the data. SPACESAGE scans an EIC visual from left to right and plays it as a melody: warm colors raise the pitch, brightness sets loudness, and strong contrast adds a soft percussive tick. The result is a short soundscape that tells the story of the data, plus a written description and an automatic text summary of what the sound is doing.

## 2. Why this color-to-sound mapping (design rationale)

| Visual feature | Sound feature | Why we chose it |
|---|---|---|
| Left → right position | Time (about 9 to 20 seconds, 48 slices; length depends on the topic) | Matches reading direction and the time axis many EIC visuals use. Listeners hear "earlier → later" naturally. |
| Warmth (red minus blue) | Pitch (higher = warmer) | Most color scales in Earth science (blue → red) already mean cool → hot or low → high. Higher pitch for "more" is a common, intuitive sonification mapping. |
| Brightness | Loudness and a deep background pad | Bright areas (ice, fire, smoke) become more present; dark areas (open ocean, empty land) become quiet. Absence is audible. |
| Contrast inside a slice | Short percussive tick | Edges and sharp features (fire fronts, ice edges, pollution plumes) get a rhythmic marker without changing the melody. |
| (design) Pentatonic scale | All notes are chosen from a 5-note scale | Any combination of pentatonic notes sounds consonant, so raw data does not turn into noise and people can listen comfortably for longer. |
| (design) Normalising warmth per image | Melody uses the full pitch range | Even images with subtle color differences give an audible shape. |

Direct pixel-to-sound mapping produces chaotic noise; the pentatonic scale is our deliberate balance between data fidelity and musical pleasantness (a goal named in the challenge).

## 2b. A distinct voice for every topic

If every image used the same instrument and scale, only the melody outline would change. Each topic therefore has its own sound identity (`P` in `app.js`, `PROF` in `python/analyze.py`):

| Topic | Scale and root | Tempo | Instrument / texture | Hit sound (contrast) |
|---|---|---|---|---|
| Wildfires | Minor pentatonic, A2 | fast (0.18 s) | Filtered sawtooth, dark saw pad | Crackle |
| Air quality | Whole-tone, G2 | slow (0.32 s) | Detuned triangle, hazy long tones | Geiger-style click |
| Temperature | Major (7 notes), C3 | medium (0.26 s) | Warm triangle with vibrato | Soft tick |
| Sea ice | Lydian, C4 | slow (0.42 s) | Glassy bell (inharmonic partials), high shimmer | High ping |
| Cyclones | Phrygian, E2 | medium (0.22 s) | Trembling sawtooth, noise rumble, stereo swirl | Rain hiss |
| Greenhouse gases | Major pentatonic, F2 | steady (0.20 s) | Organ-like square, steady bass pulse | Clock tick |

The same warmth/brightness/contrast measurements drive every voice, so the data still decides the melody; the voice only decides how it sounds. Measured on the generated audio, the topics differ clearly in length, brightness of timbre (spectral centroid) and texture (zero-crossing rate).

## 2c. Audit of the sound system (what was wrong, and what changed)

A review of the whole chain found these problems. They are listed here so the judges, and we, can see exactly what changed.

| # | Problem found | Effect | Fix |
|---|---|---|---|
| 1 | The melody used one average per time slice over the **whole height** of the image. | Two pictures that differ only top-to-bottom (a temperature map turned upside down) sounded **identical**. Tested: 0 differing slices. | Each slice is now split into three bands (top, middle, bottom). Middle = melody, bottom = bass layer, top = high shimmer layer. Tested: a flipped picture now differs in 48 of 48 bass and shimmer slices. |
| 2 | Choosing **My own image** after a NASA image re-analysed the last NASA image, not your upload. | Your temperature photo sounded like whatever preset you had clicked last. Reproduced in a click-sequence test: old code `false`, new code `true`. | The uploaded picture is kept in memory and re-measured every time it is selected. |
| 3 | Picking the **same file again** does not fire a change event in browsers. | Re-uploading the same photo did nothing. | The file input is cleared after each pick, so any pick is a fresh event. |
| 4 | Uploads and NASA images were normalised differently. | The same colour could sound different depending on the source. | One shared rule set (`analyze()` in `app.js`, `analyze()` in `analyze.py`). Checked against each other: identical to 1e-13. |
| 5 | The audio box used `preload="none"`, so the "pre-made audio" panel might never appear. | Listeners might not find the WAV files. | The player loads metadata on purpose, and the panel appears when it is ready. |
| 6 | Chip buttons and the pre-made audio panel stayed visible after an upload. | Confusing, and the audio panel could play the wrong topic. | Both are hidden when an upload is shown. |

Design limit that stays: a melody is still generated from colour, and colour is a proxy for the physical quantity. The auto voice (fire, air, warm, ice, storm, climate) is a rule of thumb. It picks one of six instruments from the image's overall warmth, brightness and busyness.

## 3. How climate change is expressed in sound

Intended design, and what was measured on the real NASA pictures (pitch and loudness change, last third minus first third):

| Visual | What changes in the data | Intended sound | Measured on the NASA picture |
|---|---|---|---|
| Sea ice | Bright ice shrinks over the years | Melody falls and fades | Little change (pitch +0.03, loudness -0.01): the scan reads colour, not the plotted line |
| Wildfires | Acres burned rise (bar chart) | Melody rises and thickens | Rises (pitch +0.36, loudness +0.09) |
| Air quality | Pollution hotspots (map) | Pitch climbs, denser sound | Little change (pitch +0.04): a map is scanned by geography, not time |
| Temperature | Warming shows as red spreading (map) | Pitch rises | Little change (pitch +0.05): same reason |
| Greenhouse gases | Stacked bars grow every year | Rising staircase | Rises (pitch +0.35, loudness +0.16) |

Honest reading: the sound follows change clearly for charts that change over time. For maps it follows how colour varies across the picture, which is a different story. The website says this in its Science section and in the card for each topic.

## 4. Scientific approach and validity

- **Question:** can a simple, transparent mapping from image color to sound let a listener recover the main trend of an Earth science visual?
- **Method:** deterministic algorithm (same input → same output). The website (JavaScript) and the offline generator (Python) use the same rules, so results are reproducible and checkable.
- **Check we ran:** a synthetic test image that goes smoothly from blue to red produced a melody whose warmth value rises from about 0.00 to 1.00 across the 48 slices (rising pitch), as expected. For the real NASA pictures the measured changes are in the table in section 3 (the map pictures move less, as explained there).
- **Measured on the 11 real NASA images** (last third minus first third; pitch = middle-band warmth, loudness = brightness; positive = rises). Produced by `python/analyze.py`:

| Image | Pitch | Loudness |
|---|---|---|
| wildfire-1 (acres burned per year) | +0.35 | +0.09 |
| wildfire-2 (Palisades plume, logo cropped) | +0.01 | +0.09 |
| ghg-1 (greenhouse gas index, bar chart only) | +0.36 | +0.17 |
| temp-2 (2018 to 2022 anomaly) | +0.21 | -0.05 |
| ice-1 (Arctic, 2020) | +0.03 | -0.01 |
| ice-2 (sea-ice minimum graph) | +0.02 | -0.02 |
| air-2 (NO2, north-east USA) | -0.57 | -0.23 |

  Reading these numbers: for charts that grow over time the scan follows the trend; for maps the left-to-right scan follows geography, not time; for graph images of a line (sea ice) the scan reads colours, not the plotted values. Each image's text description says what the scan means.
- **Honest limitations:**
  - Color is a proxy. Our "warmth" is red minus blue in the picture, not the physical quantity. Different visuals use different color scales, so the same color can mean different things; the text description states what each color means for each visual.
  - The sound tells the *shape* and *direction* of change, not exact values.
  - Left-to-right is time only for visuals designed that way; for maps it is a spatial scan.
  - We have not yet tested with blind or low-vision users. A short listening test (can you tell whether the ice grew or shrank?) with consent and feedback.

## 5. Data and imagery

All imagery comes from NASA's Earth Information Center / Scientific Visualization Studio (earth.gov, svs.gsfc.nasa.gov). Exact page, credit and date for every image: see `SOURCES.md`. We use no NASA logos and make no claim of NASA endorsement. The synthetic sample scenes shown when an image is missing are clearly labelled as illustrations, not data.

## 6. Technology

- **Web Audio API** (JavaScript): live synthesis in the browser, no server and no external libraries, so it works offline-friendly and loads fast.
- **Canvas pixel analysis**: color, brightness and contrast per slice.
- **Python (Pillow, NumPy)**: batch analysis; creates `data/*.json` and `audio/*.wav` so results can also be used as a playlist or in other tools.
- **Static hosting** (GitHub + Netlify): zero backend, easy to reproduce.
- **Accessibility engineering**: keyboard control, ARIA live region, skip link, visible focus, text description for every visual, light/dark mode, reduced-motion respect.

## 7. How the project meets each award category

> Category names as listed by our team from the Space Apps awards. *(confirm)* them against the official 2026 judging guide (published around Nov 13).

**Best Use of Science** – Transparent, reproducible mapping from real scientific visuals to sound; each mapping is justified (section 2); validity checks and limitations are stated openly (section 4).

**Best Use of Data** – Makes NASA EIC data accessible to people who cannot use visuals and re-uses it in a new way (sound). Works with any EIC image: choose one of four, or upload your own.

**Best Use of Technology** – Real-time audio synthesis directly in the browser with no backend, combined with an offline Python pipeline that outputs ready-made audio and data.

**Galactic Impact** – Opens Earth science to blind and low-vision people and to anyone who prefers listening, and lets the same method describe any image-based data (including other planets and missions in future).

**Best Mission Concept** – A realistic path to deployment: EIC pages could embed an "SPACESAGE" player beside each visual, fed by the same image frames; the algorithm is lightweight, open source and needs no special hardware. (a proposal, not built yet)

**Most Inspirational** – People can *hear* a glacier disappear or a fire spread. Emotional connection to our home planet is the goal, not only information.

**Best Use of Storytelling** – Each visual has an audible story arc (fading melody for lost ice; rising, thickening sound for fire and pollution) with a short text narration beside it. The demo video follows that arc from problem to sound to impact.

**Global Connection (connecting people through technology)** – an English interface, a free open web app with no sign-up, works in ordinary browsers on phones and computers, and is easy to translate (all text lives in one dictionary in `js/app.js`).

**Art & Technology** – Engineering (computer vision-style analysis, audio synthesis) meets creative decisions (scale choice, timbres, pacing) so the output is music, not noise.

**Local Impact (Bangladesh)** – Air pollution is a daily reality here. The World Bank puts Dhaka's annual average PM2.5 at 90 to 100 µg/m³, far above the WHO guideline, and estimates 78,145 to 88,229 air-pollution deaths in Bangladesh in 2019 (World Bank, Breathing Heavy, 2022). A listenable pollution map makes the problem tangible for people who cannot see charts. The interface is in English; a Bangla version is a possible next step.

## 8. Limitations and future work

- Test with blind and low-vision users and improve the mapping from their feedback.
- Add stereo placement (for example latitude → left/right), more instruments and user-adjustable mapping.
- Read real EIC dashboards and time-series directly instead of single frames.
- Add haptic or tactile output and more languages.
- Offer an embeddable widget for EIC and educators.

## 9. Credits

Imagery and data: NASA / NASA Scientific Visualization Studio / Earth Information Center. Code: our team (HTML, CSS, JavaScript, Python). Context facts: see `SOURCES.md`. This project is not endorsed by NASA.

## 10. Fact log (checked 3 November 2026)

Every number and dated claim on the website is listed in **SOURCES.md** with its source and a note on how it was checked. Two points to remember:

- Claims read from charts (sea-ice minimum, wildfire totals, carbon dioxide share) are reading of the picture, not new data.
- The NASA and NOAA statements from 2026 come from the agency pages and coverage of them. Re-open the pages before submitting, because newer reports may be published.

Changes in this version: the judging-category cards were removed from the website and kept here; the impact text on the site now uses only checked sources; the air-1 picture is described without naming a pollutant it does not show; the cyclone picture's left half is described as it looks.

## 11. Round 2: research, engineering fixes and new features

### 11.1 Research: what is hard in this kind of project, and how it was handled

| Problem | Why it is hard | What was done | Source |
|---|---|---|---|
| Sound must keep a steady rhythm | JavaScript timers are delayed when the page is busy. The previous build scheduled one note per timer tick, only 0.02 s ahead, so the timing could drift. | Lookahead scheduler: a timer runs every 25 ms and schedules all notes that start within the next 120 ms. | Chris Wilson, "A Tale of Two Clocks: Scheduling web audio with precision", web.dev/audio-scheduling |
| Give listeners a file of the sound | Live audio cannot be saved directly. | Offline rendering: the same note-scheduling function runs faster than real time and is written as a 16-bit stereo WAV file. | Web Audio API (OfflineAudioContext) |
| Feel the sound through touch | The Vibration API is not on iOS: Safari has never implemented it. Firefox removed it on desktop in version 129. | Feature-detected, off by default, shown only where vibration exists (Android Chrome). | W3C Vibration API implementation report; caniuse (navigator.vibrate) |
| Understand the sound without sight | Sound alone is hard to interpret, and a screen reader cannot read a melody. | Written description, a summary of the melody's direction, speech on request, and story captions. Sighted users also get the signal view. | Project design |
| Open fast on a phone | Large embedded data slows the first screen. | Only about 28 KB is needed for the first screen; pictures and audio load on demand; the preview is 1.5 MB. | Measured with `tests/run.js` |

### 11.2 Errors found and fixed in this round

Some of these were in the released version; the others were found by the new tests before release. They are marked.

1. **Timing drift (released version):** the scheduler placed notes only 0.02 s ahead, on a timer that could be delayed. Fixed with the lookahead scheduler (11.1).
2. **Content hidden without JavaScript (released version):** the reveal animation started invisible. Now content is hidden only when the `js` class is present, which a small script sets before the page is drawn.
3. **Pre-made audio requested at page open (released version):** the page asked for the first WAV file as soon as it opened. Now audio is requested only when a topic is chosen.
4. **"Finished" announced too early (released version):** changing the topic announced the melody as finished. The message now appears only when the melody really ends.
5. **Uploaded picture addresses left open (released version):** every upload's temporary address was kept. The previous one is now released when a new picture is loaded.
6. **Quiet WAV exports (found by the new tests):** the export writer only reduced loud melodies and never raised quiet ones. Every export is now scaled to a healthy peak level.
7. **Speed slider read as text (found by the new tests):** a non-number value would have produced NaN timing and silenced playback. The page's own slider always has a valid value, so this is a safeguard: the sliders are read defensively.
8. **Scripts mixed in one file:** the analysis, the sound and the page logic were in one file. They are now four separate files, each with its own test.
9. **Picture size:** pictures were 1024 px wide. They are now 800 px, enough for the stage at its largest size on a desktop, and smaller to download.
10. **Preview size:** the single-file preview embedded the complete zip, so it was 5.8 MB. It now embeds the source without the audio files, and is 1.5 MB.

### 11.3 New features

- **Story mode:** plays the six topics in order, shows a caption for each, and ends with a message.
- **Export as WAV:** renders the current melody (topic or own picture) to a 22 kHz, 16-bit stereo file.
- **Signal view:** draws the three layers and a playhead, so you can see the sound's shape while it plays.
- **Describe aloud** (speech, where supported) and **Feel the melody** (Android vibration, where supported).

### 11.4 Tests

`node tests/run.js` runs 21 checks in a sandbox with a fake DOM, a fake audio clock and fake timers. Results: all 21 pass. The checks cover:

- analysis compared with the Python numbers (difference below 10⁻⁶);
- an upside-down picture changes the bass and shimmer in at least 40 of 48 slices;
- playback of all 48 slices in order, on time, with one end message; pause and resume continue from the same place; stop halts at once;
- the WAV file header (RIFF/WAVE, 2 channels, 22050 Hz, 16 bits), data size and peak level;
- an uploaded picture is kept through topic changes; re-picking the same file gives the same result;
- story mode: six captions in order, then the end message;
- choosing a topic during the story stops the story;
- export offers a file named after the topic;
- features are hidden when the browser lacks them;
- every link, script, id and translation key resolves; no inline handlers and no external resources; security headers present;
- content is visible without JavaScript;
- every topic has a caption, a voice and a picture;
- first-screen size (28 KB gzip), picture sizes, and start-up time.

### 11.5 Limits, stated plainly

- The tests use a fake browser and a fake audio clock. They do not replace a test on real phones and browsers, which has not been done.
- Vibration works only on Android Chrome. Speech depends on the voices installed on the device.
- On the map pictures the left-to-right scan follows geography, so the melody changes less than it does on a chart (see section 3).
- Listening tests with blind and low-vision people have not been carried out yet.

### 11.6 Vibration fix (later in Round 2)

Problems found by reading the code: every slice pulsed for only 6 to 30 ms, which many phones do not turn into a felt pulse; ticking the box gave no feedback; and when the browser refused a request, nothing was reported and the page kept asking. The fix uses 25 to 60 ms pulses (longer for brighter slices), a test buzz when the box is ticked, a message that says whether it worked, and it stops asking after a refusal until the box is ticked again. Tests cover all four parts. Real phone testing still needs to be done on Android Chrome.
