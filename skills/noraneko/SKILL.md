---
name: noraneko
description: "Turn any reference picture, video or link into an explorable,
  interactive picture book world in the user's approved noraneko style:
  hand-painted watercolour with grainy crayon lines, where every person, animal
  and robot has two fat white lips like sausages and two tiny black dot eyes,
  and places the reference never shows fade into pencil and bare paper. Use when
  the user sends a picture, video or link and wants it in this style, or asks
  for \"noraneko\", \"野貓軍團風格\", \"野猫军团风格\", \"香腸嘴\", \"繪本世界\", \"繪本風\" or a
  picture book version of something."
---

# Noraneko picture book world

Turn reference pictures or videos into a picture book you can walk into: hand-painted watercolour, grainy crayon lines, sunny colours. Every person, animal and robot gets the same face: two fat white lips like two sausages and two tiny black dots for eyes. The reference decides what is in the world: place, layout, camera, people, clothes, time of day, weather. It never decides the style, which the user approved and which is locked. What the reference shows is painted. What it never shows dissolves into pencil and then bare paper. Deliver one offline HTML file.

Read `references/style.md` first, `references/sheets.md` before painting, `references/scene-format.md` before writing a scene.

## Rules

1. The face rule has no exceptions, whatever the reference looks like: fat white sausage lips, two tiny black dot eyes, no nose. It covers animals, robots, statues and people far away.
2. Keep everybody recognisable. Hair, hat, clothes, colours, accessories, pose, age and company come from the reference. Only build and face change.
3. Characters and things are painted with an image tool and cut out. Never model them or draw them with code.
4. The page stays light and clear even when the reference is dark, grey or yellowed.
5. No writing anywhere in the pictures: no letters, numbers, signs or signatures. Leave out text from the reference, and let a shop show what it sells.
6. Follow the reference's time of day and weather with the matching look. Do not invent people or landmarks inside the reference's view. Small additions are fine when the final reply lists them.
7. Learn from the style, never copy the books behind it: no characters of Noraneko Gundan, no artist or series name in a prompt, no style samples in the world or in this skill.
8. Work in `src/scene.js` and `art/`. Change `src/engine/` only for a real fault or a missing ability. Afterwards build `grande-jatte` with the old and the new engine and run `node $NN same <old.html> <new.html>`: it must say THE SAME.
9. If you can view images, look at the reference, at every sheet and at your renders. If not, work from the text maps and reports below and say so. Never claim to have seen a picture you only measured.
10. Work in the task folder, never inside the skill folder. Do not put reference media into the published file. If the reference has a known author, suggest naming them. Ask before publishing a world that shows recognisable private people.
11. Deliver locally, then ask whether to publish. Publish only after a clear yes for this world.
12. Reply in the user's language and write every text on the page (`ui`, `looks`, shot names, `title`) in it too.

## Requirements

Node 20+, ffmpeg with ffprobe, cwebp (`brew install ffmpeg webp`), Google Chrome, and an image generation tool. `new` downloads three, esbuild and playwright-core from npm. If something is missing, say which. Without an image tool you can still build a world from the ready-made cast (`borrow`), but not the user's own people: say so and ask before going on.

## Workflow

Set `NN=<skill folder>/scripts/noraneko.mjs`. Run everything after step 1 inside the world folder.

1. **Create**: `node $NN new <folder>`. It starts from `starter`, a short scene to copy and replace. Closer examples: `--example grande-jatte` (park, river, many people), `paris-street` (city, painted floors, house fronts), `cosy-room` (interior).
2. **Study**: `node $NN refs <files>` imports pictures, splits videos at cuts and prints colour maps. For a link, download it first (yt-dlp skill if available). Zoom with `node $NN map <still> --crop w:h:x:y`. Note the horizon, every person and animal with place, size, clothes and pose, the main things, ground, light and weather.
3. **Plan the sheets**: list who gets five views (everybody in front), who gets one, which things and floors are new. Three to six pictures are normal. Tell the user the cast in one or two lines.
4. **Paint and check**: use the prompts in `references/sheets.md` word for word around your descriptions. Save each picture in the world folder and add it: `node $NN sheet <image> <name> folk "mother*5" "girl*5"`. Redraw what the report or your eyes reject before going on.
5. **Write** `src/scene.js`: camera first, then ground, people by `at` and `tall`, things, trees, sky, lamps. Remove the sheets of the starter you do not use.
6. **Build and refine**: `node $NN build --who`, `node $NN shoot`, then `node $NN faces` and `node $NN compare --maps`. Fix in this order: camera and horizon, places and sizes of people, hidden faces, large shapes, brightness, small things. Usually 3 to 5 rounds. Judge the filled page with `shoot --fill`.
7. **Check**: `node $NN check` and `node $NN text`. Fix every failure.
8. **Deliver** `outputs/index.html` and `outputs/comparison.jpg`. Make a video with `node $NN film` when asked, or when the reference is a video.

`build`, `shoot`, `faces`, `text`, `check` and `film` take from a few seconds to several minutes. If your terminal has a short limit, run them in the background and write to a log. After a lost connection look at the outputs before starting them again.

## Ready to deliver when

- `faces` prints ALL AS DRAWN and no main character has a hidden face in a reference shot.
- Horizon, people and main things sit within about 5% of the picture from the reference.
- Every shot prints `light ok`. A close-up of dark clothes may miss it, a whole view may not.
- Reference shots are painted 95% or more, and at least one view shows the paper edge.
- `text` finds no writing.
- `check` prints ALL PASSED. It covers controls, clicking a face, looks, the fade, phone layout, offline use and at least 40 frames a second.

## Final reply

Link the world and show the comparison. Say who and what was matched, what was simplified, added or left out, which places fade because the reference never showed them, what was tested and the measured frame rate, and whether you looked at the pictures or only measured them. Finish by asking whether to publish it.

