SPACESAGE transforms NASA Earth Information Center images into melodies. Explore six climate topics or upload your own image, listen to the result, follow its sound layers, and export the melody as a WAV file. Built for NASA Space Apps Challenge 2026.

# 🌍 SPACESAGE – The Earth Jukebox

NASA Space Apps Challenge 2026 · Challenge: *The Earth Information Jukebox*

SPACESAGE turns NASA Earth Information Center pictures into music. Each picture is read from left to right and played as a melody, so people who cannot read a chart can still hear how our planet is changing.

**Live site:** [spacesage.netlify.app](https://spacesage.netlify.app)

**Team SPACESAGE:** Md Zubair Hossain · Md Zarif Hossain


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

SPACESAGE présentation : https://drive.google.com/file/d/1o2a5kY4N11CbRq52AI0fSClJMgjtAG_C/view?usp=sharing
