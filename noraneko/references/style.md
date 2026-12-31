# The locked style

A painted Japanese picture book you can walk into: loose watercolour, grainy crayon outlines, sunny colours, and a cast in which everybody has the same absurd mouth. The user approved it on `grande-jatte`, and the rules below come from that. Every number was measured on the approved pages.

## The face rule
It holds for every person, animal, robot, monster or statue, in every view that shows a face, whatever the reference looks like.

- **Lips**: two very fat, pure white sausages, one on top of the other, with round ends and a dark crayon outline. Soft and slightly irregular: a shallow dip in the middle of the upper lip, a wavy line between the two. In profile they stick out like a duck's bill.
- **Size**: from the front about 30% to 44% of the head's width and 18% to 30% of it in height. The user asked for lips as thick as two sausages, so thin ones are a fault. More than about half of the head looks like a mask.
- **Eyes**: two tiny solid black dots, 3% to 5% of the head's width, a little apart, just above the lips with a small gap. One dot in profile.
- **Nothing else**: no nose, beak, snout, eyebrows, eyelashes or teeth. Beards and moustaches go under the lips. Glasses are thin crayon circles around the dots.
- **Build**: a huge squashed head like a steamed bun, wider than the shoulders and nearly half of the height, a small pear-shaped body, stubby arms with mitten hands, very short legs.

Everything that makes somebody recognisable is kept: hair, hat, clothes, colours, accessories, pose, age, what they hold and whom they are with. The user wants to see at once who it is.

## Paint and line
- Characters, animals, trees, flowers, furniture, vehicles and houses are painted pictures, made with an image tool and cut out. Never build them from geometry or draw them with code: the user turned down a first version made that way, because its people, trees and grass were too far from hand-drawn pictures. Only ground, water, blankets, plain boxes and strings are geometry.
- Outlines are soft dark-brown wax crayon, 1% to 2% of the figure's height, uneven and slightly broken. The engine keeps the crayon as its own layer and rubs it over the paper, so it stays grainy when the viewer walks up close.
- Paint is flat and transparent, with pooled edges and visible brush marks. No shading into the round, no gradients, no gloss.
- Paper shows: slivers of white around things, dry spots in washes, a rough white border.

## Colour and light
The page is light and clear, whatever the reference looks like. A dark, grey or yellowed photo decides what is in the picture and what time and weather it is, never how dull it is.

| Brightness: dark end / middle / light end | Day | Evening | Night |
|---|---|---|---|
| Approved pages | 104-174 / 202-229 / 249-254 | 108 / 194 / 243 | 102-126 / 169-194 / 236-253 |
| Colour of the painted part (0 to 1) | 0.23-0.38 | 0.32 | 0.31-0.33 |

- `shoot` prints these numbers with a verdict, whose limits are a little wider. If a page is too dull or too grey, look for the largest dark or grey area first and repaint or recolour it.
- Black is never black: the darkest cloth is a washed ink blue, `#525b68`. `build` lifts harder blacks to it and says so, but clear colours chosen while painting look better.
- In a scene without grass or water the colour must come from somewhere else: clothes, umbrellas, awnings, doors, flower boxes, a lavender road beside a cream pavement.
- Shade is one more transparent wash, cool blue or lilac, never grey or brown.
- Night is a clear blue with yellow lamps, not darkness. Everybody can still be recognised.

## Plants
Ready to use in every world and already approved: 12 clumps of leaves, 6 trunks, 12 kinds of grass and flowers, a painted lawn and a river. Use them before painting new ones. Trees are built from many clumps in three tones, light on the sunny side. A lawn needs strokes, tufts and a few flowers, denser towards the reader, with some rest in between.

## The fade
Places the reference shows are painted. What it never shows dissolves: first a thin wash, then pencil, then bare paper, with a loose edge. The viewer can switch to the whole page (button or F) and change the reach.

- `dream.from` lists the shots that come from the reference. The engine looks through those cameras and measures what they can see, so match their framing before judging the fade.
- The opening is a page being drawn. Keep it.

## Movement
Drawn things move on twelves (12 steps a second), the camera stays smooth. People breathe, blink and chew a little. Whoever is clicked pouts and gets a heart. Characters with five views turn as the reader walks round them, which shows as a change of drawing, like turning a page.

## Looks
`day`, `evening` and `night` are approved. `rain` (puddles on painted floors, crayon strokes) and `snow` (white ground and tree tops) follow the same recipe, but the user has not judged them yet: say so when you use them.

Change single values in the scene, for example `lookOverrides: { day: { az: 246, el: 52 }, night: { fall: 'rain', wet: 1 } }`, or derive one: `{ dawn: { from: 'evening', az: 80 } }`.

| Value | Effect |
|---|---|
| `az`, `el` | Sun direction in degrees, 0 is -z, 90 is +x |
| `env`, `folk`, `leaf`, `lawn`, `floor` | Tint of things, characters, plants, lawn, painted floors |
| `shade`, `soft`, `foot` | Colour of shadows on the ground, their strength (0 to 1), the small patch under characters |
| `sky` (horizon to top), `water` (glint to deep) | Four colours each |
| `gap`, `hatch`, `clouds`, `cloud` | Bare paper in the sky, pencil hatching, opacity and tint of clouds |
| `wet`, `snow`, `fall` | Puddles on floors, white cover, falling `'rain'` or `'snow'` |
| `disc` | Sun or moon low in the picture: `{ az, el, r, c, glow, reach }` |

## Not allowed
- Writing of any kind: letters, numbers, shop names, signatures. A shop shows what it sells as a picture. Text in the reference is left out.
- Copies of the books that inspired the look. The style is a way of painting. Never draw the characters of Noraneko Gundan (Noriko Kudoh, Hakusensha), never name the artist or the series in a prompt, never put the user's style samples into a world or into this skill.
