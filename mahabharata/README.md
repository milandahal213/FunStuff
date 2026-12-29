# Picturing the Mahabharata

Linked views that help readers grasp the Mahabharata's geography and timescale: five or six generations, journeys across the whole subcontinent, and a climax squeezed into eighteen days.

**Live site:** https://milandahal213.github.io/FunStuff/mahabharata/

| Page | What it shows |
| --- | --- |
| `index.html` | Overview and links to the other pages |
| `map.html` | The living map: ten chapters, each flying to its region and drawing its journeys with straight-line distances |
| `lifelines.html` | One lane per character from birth to death, with events across all lanes; zooms from six generations to the exile years, the 18 days (split by Kaurava commander) and real-world dating |
| `story.html` | Scrollytelling: the retelling beside a small map, a family tree that greys out the fallen, and battlefield sketches for the war |
| `family.html` | Everyone: a pannable family tree of 179 people, from Yayati to Janamejaya plus gods, sages, narrators and the characters of the inner stories; click a circle for a one-line summary |
| `text.html` | The text: all 18 books in Sanskrit with M. N. Dutt's English under each passage, by book, sub-book and chapter, plus a literal English line under every Sanskrit line of the Bhagavad Gita |

## Files

```
mahabharata/
  index.html, map.html, lifelines.html, story.html, family.html
  css/style.css    shared tokens (light and dark), fonts and layout
  js/data.js       places, chapters, war steps, characters, events, history: the single source of truth
  js/people.js     the full cast for the Everyone tree, with family links and one-line descriptions
  js/geo.js        projection, coastline, rivers, mountains, camera, markers, journey legs
  js/common.js     embed mode, reduced motion, story-time wording, deep links
  js/map.js, js/lifelines.js, js/story.js, js/family.js, js/text.js, js/voice.js
  text/            generated: index.js (books, sub-books, chapters) and one small script per chapter (37 MB in all)
  tools/build_text.py       makes text/ from the source data
  tools/gita_literal.txt    the literal Gita, one entry per verse; edit this, then rebuild
```

Plain classic scripts, no build step and no dependencies beyond Google Fonts (and the optional natural voices on the Text page) (Yatra One and Hind), so every page also opens straight from disk.

## Time

All times are story-relative years, with **year 0 the game of dice**; war days run 1–18. The epic gives few dates and traditions disagree, so ages and spans are approximate reconstructions, and the pages say so.

## The text

Story view runs Dutt's English together as paragraphs. Listen reads it aloud with the browser's own voices (Web Speech API), so the voices depend on the device and some browsers may send the text to an online speech service. In browsers with WebGPU it also offers natural voices (`js/voice.js`): the [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) speech model (Apache 2.0) through [kokoro-js](https://www.npmjs.com/package/kokoro-js), running on the reader's own computer. The library and model (325 MB) are fetched from jsDelivr and Hugging Face only when a natural voice is chosen.

Each chapter is a small script loaded when it is opened, so the page still works from disk. To rebuild, download the two source files named at the top of `tools/build_text.py` and run:

```
python3 tools/build_text.py mahabharata.json gita_verse.json
```

- **Sanskrit and Dutt's English:** the [Itihāsa corpus](https://github.com/rahular/itihasa) (Aralikatte et al., 2021), scanned from a printed edition of M. N. Dutt's 1895–1905 translation. Its Hugging Face page gives the licence as Apache 2.0; the GitHub repository has no licence file.
- **Gita Sanskrit:** [gita/gita](https://github.com/gita/gita) (Unlicense), matched to the scanned passages line by line.
- **Literal Gita:** translated by Claude (AI), not reviewed by a Sanskrit scholar.
- The build fixes only mechanical scan errors, so others remain. Passage numbers are positions in the source, not verse numbers, except in the Gita. The source's chapter numbers skip 62, 72, 162, 179 and 180 in the Udyoga Parva and 121 in the Bhishma Parva, and use 177 twice in the Udyoga (shown as "177, part 2"). A partial duplicate of Bhishma 16 is left out.

## Deep links and embedding

- `map.html#chapter-5`, `story.html#chapter-9`, `lifelines.html#war` (also `#generations`, `#exile`, `#history`, or a character id such as `#karna`), `family.html#draupadi`, `text.html#6.26` (book.chapter), `text.html#6.26.50` (passage), `text.html#gita-2.47` (Gita verse).
- Each view fills its container and scrolls internally, so it works inside an `<iframe>`. Inside a frame, or with `?embed` in the URL, the site navigation is hidden.

## Caveats kept on the pages

- Several sites are traditional identifications. Ekachakra is disputed (Chakarnagar near Etawah is shown; Ekchakra in Birbhum is the other main candidate), and Kamyaka's location is traditional.
- The Pandavas' final journey circles east, south and west before turning north; the map simplifies it.
- Versions of the epic differ. The map, lifelines, story and family pages are original retelling, not quoted from any translation; the Text page credits its translations.
