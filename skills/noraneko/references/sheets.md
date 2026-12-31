# Painting the sheets

Everything with a character of its own is painted on sheets by an image tool: several drawings on one white picture. `node $NN sheet` cuts them out, finds the lips and eyes, and warns when something is wrong.

## Which sheets
Go through the reference and list who and what is in it. Then plan the fewest sheets:

| Sheet | Holds | Text for `sheet` |
|---|---|---|
| Main characters | 2 characters, 5 views each. Everybody the reader can walk around, in front | `"mother*5" "girl*5"` |
| Extras | 10 different characters, one view each: background, crowd | `"walker maid kid baker pigeon" "..."` |
| Things | 6 to 10 objects, vehicles, houses, furniture | `"lamp bench cab" "house-a house-b"` |
| Floor | one picture, full bleed: cobbles, boards, tiles, sand, asphalt | kind `wash`, `--as floor` or `--as floor2` |

Three to six pictures are normal for one world. Trees, flowers, grass, river, lawn, clouds and lanterns are already there. `node $NN borrow` lists ready-made people, animals and things for backgrounds. In Alpha Bro the pictures land in `generated-images-*/` in the task folder, and only the first 16 of a turn are saved: plan for 12 and keep the rest for redraws.

Views, left to right: 1 front, 2 three-quarter, 3 side, 4 from behind and a little from the side, 5 back. **Everybody is turned to the left edge of the page.** The engine mirrors them for the other side. Someone lying down gets four views (`"sleeper*4"`: front, from the feet, from behind, from behind the head).

## The prompt
Three parts: what is on the sheet, the face block (only when somebody has a face), the style block. Copy the two blocks word for word. They were tuned until several sheets in a row came out alike. Ask for one landscape picture of 1536x1024.

**What is on the sheet, main characters**

> A character sheet with two rows of five full-length drawings, all at the same scale, evenly spaced with wide white gaps. Nothing touches or overlaps, nothing comes near the edge of the picture.
> Top row, the same character five times: [who, age, hair, hat, every piece of clothing with its colour, accessories, what they hold, pose].
> Bottom row, the same character five times: [...].
> In each row, from left to right: 1 from the front; 2 turned three-quarters to the LEFT; 3 exact side view facing LEFT; 4 seen from behind and a little from the side, turned to the LEFT, so that only a sliver of cheek, one eye dot and the tips of the two white lips still show at the left edge of the head; 5 exactly from behind, no face visible. Same clothes, colours and props in every view.

**What is on the sheet, extras**

> Ten different characters on one sheet, two rows of five, one full-length drawing each, all at the same scale, evenly spaced with wide white gaps. Nothing touches or overlaps, nothing comes near the edge of the picture.
> Top row: 1 [who, clothes, colours], from the front; 2 [...], exact side view facing LEFT; 3 [...], turned three-quarters to the LEFT; 4 ...; 5 ...
> Bottom row: 6 ...

**What is on the sheet, things**

> A sheet of [number] separate things, two rows, evenly spaced with wide white gaps. Nothing touches or overlaps, nothing is cut off by the edge. Top row: 1 ...

House fronts and walls for `kit.flat`: "drawn exactly straight from the front as a flat upright rectangle with vertical sides and a level bottom edge". Rugs, puddles and crossings for `kit.lay`: "seen exactly from above". An animal or face among the things gets one sentence of the face block.

**Floor**

> A full-bleed painted ground texture: [cobblestones, floor boards, tiles, sand] seen exactly from straight above, filling the whole picture from edge to edge. [Size of one stone or board, colours: pale and mixed]. Even light and even density everywhere, so that it can be repeated as a pattern: no focal point, no darker corners, no border, no perspective, no objects, no shadows.

and the style block without its last paragraph, but with "No letters or numbers anywhere".

**Face block**

> EVERYBODY, people, animals and machines alike, HAS THE SAME BUILD AND FACE.
> Build: a huge head, wide and squashed like a steamed bun, clearly wider than the shoulders and nearly half of the whole height; small soft pear-shaped body, short stubby arms with plain mitten hands, two very short legs. Human skin is pale apricot; animals and machines keep their own colour all over the face.
> Eyes: two tiny solid black dots, perfectly round, each about one twenty-fifth as wide as the head, a little apart, floating just above the mouth with a small gap, never touching it. No nose at all, no beak, no snout, no eyebrows, no eyelashes, no teeth.
> THE MOUTH IS THE JOKE: two very FAT, swollen, pure white lips like two plump sausages lying one on top of the other. Each single lip is as thick as the character's arm. They are soft and a bit irregular, never ruler-straight: the upper one has a shallow dip in the middle, the lower one sags a little, the line between them is gently wavy, both have round ends and a dark crayon outline. Together they are about two fifths as wide as the head and two thirds as tall as they are wide, with plenty of cheek left on both sides. In the side view they stick out far in front of the face like a duck's bill. A beard or moustache is drawn under the lips and never covers them. Blank, deadpan expression.

**Style block**

> STYLE: hand-painted picture book art. Loose transparent watercolour with a little gouache in soft, clear, sunny colours, pigment pooling at the edges, visible brush marks and paper grain. Black is never black: dark cloth is a thin wash of ink blue-grey with the paper shining through. Every form is drawn with a soft, grainy, uneven dark-brown wax-crayon outline, slightly broken and wobbly. Flat, naive and humorous. No 3D shading, no gradients, no digital gloss, no photo look.
> Pure white background with nothing on it: no ground, no shadows, no frame. No letters, numbers, labels or signatures anywhere.

White things without an outline (clouds, smoke) are painted on a flat even sky blue ground (#6ca5e4) instead of white, and their line in `sheets.json` gets `"kind": "sky", "paper": [108, 165, 228]`.

## Colours
Keep the colours people wear in the reference when they identify somebody. Move everything else towards clear and light: slate blue, moss green, plum, russet, honey, lilac, yellow. A crowd in black coats makes a dull page.

## Judge every sheet
Look at the picture if you can, otherwise read the report. `outputs/sheets/<name>.png` shows the sheet with the finds marked. Redraw when:

- a warning says the lips are too thin, or lips or eyes were not found
- the lips are straight bars, the eyes sit on the lips, or somebody has a nose
- the five views are not the same person, or somebody faces right
- drawings touch each other or the edge
- it looks shaded, glossy or three-dimensional

Change one sentence in the prompt for each fault, not the whole prompt. When the image tool accepts pictures, hand it the first good character sheet as the example for all later ones, or `assets/art/lady-gent.webp` from this skill for the first. Never hand it the picture books behind the style.

## When the cutting goes wrong
The tool tries several distances by itself. Then set these in `art/sheets.json`, one line per sheet, and run `node $NN sheets`:

| Key | Use |
|---|---|
| `rows` | Names in reading order, `"a*5"` means a.0 to a.4 |
| `join` | Strokes closer than this many pixels belong together. Lower it when neighbours stick together, raise it when a drawing falls apart |
| `T` | Background tolerance, 6 for clean white, up to 20 for off-white paper |
| `behind` | Single drawings seen from behind, so nobody looks for a face |
| `lips`, `eyes`, `lipBox` | By name: `[x, y]`, `[x, y, x, y]`, `[x, y, half width, half height]` in pixels of the sheet, when the finder is wrong |
| `whole` | Drawings whose enclosed white areas are paint, not holes: houses with white walls, paper, plates |
| `gap` | By name: enclosed white areas larger than this many pixels are holes (85 by default) |
| `open` | Drawings without an outline: grass, smoke, leaves |
| `light` | Washes: brightness floors are raised to, 214 by default |
| `skip` | Keep the sheet but leave it out of the page |

Remove sheets the world does not use, or mark them `"skip": true`: every sheet adds about 150 KB to the page.
