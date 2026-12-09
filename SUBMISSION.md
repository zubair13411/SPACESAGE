# Project page text (paste into the Space Apps Project tab; edit to match your final work)

**Project name:** SPACESAGE

**One-line summary:** Hear our planet: SPACESAGE turns NASA Earth Information Center visuals into music, making Earth science accessible to blind and low-vision users.

**Challenge:** The Earth Information Jukebox

**What it does**
Pick an EIC visual (wildfires, air quality, temperature, sea ice, cyclones, greenhouse gases) or upload your own. The image is scanned left to right and played as a melody: warm colors raise the pitch, brightness controls loudness and a deep background tone, and strong contrast adds a soft tick. Notes follow a pentatonic scale so the result is pleasant, not noise. A text description and an automatic summary explain what the sound is doing.

**Why it matters**
Most Earth science is shown only visually. Sound opens it to blind and low-vision people and gives everyone an emotional way to feel change: a melody that fades as sea ice shrinks, or thickens as fires and pollution grow.
Local relevance: air pollution is a daily reality in Bangladesh. World Bank analysis puts Dhaka's annual average PM2.5 at roughly 90–100 µg/m³ (World Bank blog, Clearing the Air; see SOURCES.md). Hearing a map of pollution makes this visible to people who cannot see it.

**How we built it**
- HTML, CSS and JavaScript (Web Audio API) for the live jukebox
- Python (Pillow, NumPy) to analyse images and generate WAV files and JSON
- Accessible by design: keyboard control, ARIA live regions, text descriptions, English interface, light/dark mode

**NASA data and imagery used**
List the exact EIC / SVS pages (copy from SOURCES.md).

**Links**
- Live site: https://spacesage.netlify.app
- Source code: https://github.com/<your-username>/spacesage
- Demo video: <paste the YouTube link here>

**What's next**
Real-time frames from EIC dashboards, user-adjustable instruments, stereo position by latitude, tactile/haptic output.

**Round 2 additions:** story mode (all six topics in order, with captions), export of any melody as a WAV file, a signal view that shows the three sound layers and a moving playhead, spoken description, and Android vibration. The scheduler uses a lookahead design, so timing does not drift. All 21 automated checks pass, and the first screen is about 27 KB.
