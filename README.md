# noraneko · 野貓軍團風格繪本世界

An agent skill that turns any reference picture, video or link into an **explorable, interactive picture book world**. The style is hand-painted watercolour with grainy crayon lines. Every person, animal and robot gets the same face: **two fat white lips like sausages and two tiny black dot eyes**. Places the reference never shows dissolve into pencil and then bare paper.

The result is one offline HTML file you can walk into, on desktop or phone. Click a character and it pouts at you.

**Live example:** [The Creation of Adam 創造亞當](https://mossy-comet-m4pc.here.now/), made from Michelangelo's fresco.

![Michelangelo's fresco (left) and the picture book world (right)](examples/creation-of-adam/comparison.jpg)

## What's in this repo

| Folder | What it is |
|---|---|
| [`noraneko/`](noraneko/) | The skill itself: `SKILL.md`, style, prompt and scene references, CLI scripts, the engine and a ready-made painted cast |
| [`process/`](process/PROCESS.md) | How the skill was made: the request, the rejected first version, the approved approach, with renders |
| [`examples/creation-of-adam/`](examples/creation-of-adam/) | A world made with the finished skill, published on here.now. Includes the built HTML, its scene source, the painted sheets and screenshots |

## How it works

1. **Study** the reference: pictures are imported, videos are split at cuts, and every shot gets a colour map.
2. **Plan the sheets:** decide who gets five views (everyone in front), who gets one, and which things and floors are new. Three to six pictures are normal.
3. **Paint and check:** an image model paints the sheets with the fixed prompts in [`references/sheets.md`](noraneko/references/sheets.md). The script cuts each sheet into a colour layer and a crayon-line layer, finds the face, and rejects drawings that break the face rule.
4. **Write** `src/scene.js`: camera, ground, people by position and height, things, trees, sky and lamps. Everything is a painted card. Nothing is modelled or drawn with code.
5. **Refine** with `shoot`, `faces` and `compare` until people, horizon and main shapes sit within about 5% of the reference.
6. **Check** controls, clicking faces, the looks, the paper fade, the phone layout, offline use and frame rate (40 fps or more), and OCR the renders to prove there is no writing anywhere.

The style is locked. The reference decides the place, layout, camera, people, clothes, time of day and weather. Only build and face change.

## Using the skill

The skill follows the common `SKILL.md` format used by Claude Code and similar agents. Copy the folder into your skills directory, for example:

```sh
cp -R noraneko ~/.claude/skills/
```

Then send the agent a picture, video or link and ask for "noraneko", "野貓軍團風格", "香腸嘴" or "繪本世界".

**Requirements:** Node 20+, ffmpeg with ffprobe, cwebp (`brew install ffmpeg webp`), Google Chrome and an image generation tool. `new` downloads `three`, `esbuild` and `playwright-core` from npm. Without an image tool you can still build a world from the ready-made cast (`borrow`), but not from your own people. The text check uses macOS Vision through `scripts/ocr.swift`.

The scripts were written inside the Alpha Bro agent app and mention it in a few places (an optional shared browser launcher). Everywhere else they fall back to a local Google Chrome.

## About the style and copyright

The look is inspired by the *Noraneko Gundan* (ノラネコぐんだん) picture books by Noriko Kudoh, published by Hakusensha. This project is not affiliated with them.

The skill learns a way of painting. It never copies the books:

- No pages, characters or style samples from the books are in this repository or in the skill.
- The prompts never name the artist or the series.
- The skill is told never to draw the books' characters.
- Every painted asset in `noraneko/assets/art/` and in the examples was generated for this project.
- The test references used during development (Seurat, Caillebotte, Michelangelo) are in the public domain.

Built with Claude and GPT agents in Alpha Bro, December 2026.
