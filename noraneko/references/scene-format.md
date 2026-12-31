# scene.js

Units are metres: x to the right, y up, z towards the reader, who looks along -z. Angles of things (`yaw`) are radians: 0 faces the reader, `-1.57` looks to the left edge of the picture, `1.57` to the right, `3.14` away. Angles in looks and clouds are degrees with 0 at -z and 90 at +x.

Examples in `assets/examples/`:
- `starter`: the shortest complete world. `new` begins with it. Copy, then replace everything.
- `grande-jatte`: the approved benchmark. Park, river, 39 characters, three times of day.
- `paris-street`: a rainy city built from a painting, with painted floors, house fronts and lamps.
- `cosy-room`: an interior with walls, floor boards, furniture and a rug.

The user has seen and approved `grande-jatte`. The other two were only checked by measurement.

## Default export

| Key | Meaning |
|---|---|
| `title`, `lang`, `ui` | Page title, language code, every text on the page. Copy `ui` from `starter` and translate all of it |
| `looks` | `{ day: 'Day', evening: 'Evening' }`: look and button text. The first is the start |
| `lookOverrides` | Changed or new looks, see `style.md` |
| `height(x, z)` | Ground height, a pure function. `() => 0` for streets and rooms |
| `reference` | The camera of the reference: `{ n: name, p: [x, y, z], t: [x, y, z] looked at, f: vertical field of view, a: width / height, move }`. All `at` and `tall` values are measured through it. Default: the first shot |
| `shots` | Up to 9 cameras of the same form, the reference first. `move` is the camera travel while playing |
| `dream` | `{ from: [0] }`: shots that come from the reference. Everything they do not show fades into bare paper. Extra cameras `{ p, t, f, a }` along the path of a moving camera are allowed, 12 at most |
| `bounds` | Walking limits `[x0, x1, z0, z1]`. Leave room to step out of the picture |
| `focus` | `{ at: [x, z], size }`: area that casts shadows, size is half its width |
| `kit` | `{ area: [x0, x1, z0, z1], near: [x, z], level }`: size of the ground, where it is finest, water level |
| `floors` | `{ floor: { size: [metres across, metres deep], mixed: 1 }, floor2: {...} }`: how much ground one painted floor covers. `mixed: 0` for boards, tiles and slabs, 1 for cobbles, sand and asphalt |
| `indoor` | `true` for a room: paper instead of sky |
| `floor` | Lowest height the walker can stand on, for example just above a river |
| `build(kit)` | Builds the world, see below. May return `{ step(st, dt), actions: [{ label, run(st) }], onFilm(st) }` |

## The reference as a ruler
Set the camera first. Eye height is about 1.6 for a standing photographer. With the horizon at `h` (share from the top) look at `t = [p.x, p.y + 20 * (h - 0.5) * tan(f / 2), p.z - 10]`. A phone photo has `f` near 50 (upright 65), a painting or a longer lens 30 to 40.

- `kit.at(u, v)` gives the place on the ground that shows at `u` from the left and `v` from the top, both 0 to 1. A third value is a height to use instead of the ground, for example the water level.
- `kit.tall(place, share)` turns a share of the picture height into metres at that place.
- `node $NN locate 0.4,0.86` prints the same without a browser.

So read positions off the picture: where somebody's feet are, and how much of the picture they fill, hat and umbrella included.

## Kit
Order inside `build`: ground, water, people, things and houses, trees, plants, clouds, lamps.

**Ground**: `land((x, z) => ({ shade, path, paper, floor, floor2, tint }))`. Numbers from 0 to 1: `shade` a painted shadow, `path` sand, `floor` and `floor2` the two painted floors, `paper: true` bare paper. `tint` colours the painted floors only. What is left is lawn. `water(y, [x0, x1, z0, z1])`. `line([[x, z], ...], colour, width)` draws a crayon line on the ground: kerbs, rails, the foot of a wall. `slab(x, z, { w, d, h, y, yaw, color })` is a plain box: a step, a platform, a counter. `lay(art, x, z, width, { yaw })` puts a drawing flat on the ground: rug, puddle, crossing. `blanket(x, z, w, d, yaw, colour)` is a checked cloth.

**People and animals**: `person({ art, at, tall, yaw, ... })`, or `x, z, h` in metres instead of `at` and `tall`.
- `art: 'mother'` for five views, `art: 'maid'` for a single drawing. For a single one say which side it shows: `turned: 0` front, `45` three-quarter left, `90` side facing left, `180` back.
- `sit: true` for people on the ground, `chew: 1` for somebody who chews a lot, `stage: true` on bare paper.
- `walk: kit.stroll([x, z], [x, z], speed, headStart)` walks to and fro. Any function `t => [x, y, z, yaw]` works, so people in a video can follow their real path.
- Vehicles and other things painted from five sides also go through `person` with `still: true, chew: 0`.

**Things**: `thing(art, x, z, height, { w, flip, y, mode, foot })` always faces the reader. `w` sets the width instead of the height, `mode: 0` casts no shadow, `foot` is the radius of the soft patch under it. For boats add `y: water level, sink: .05, footOn: 2`.

**Houses and walls** stand still: `flat(art, x, z, height, { w, yaw, y })` is one painted front with its foot centred on x, z. `block(x, z, { front, side, w, d, h, yaw, roof })` makes a box from fronts, x, z is the middle of the front. Line a street with flats edge to edge: at `yaw: -1.57` a front on the right side of the street looks at it, `1.57` for the left side. Distant houses can be `thing`.

**Trees and plants**: `tree(x, z, { h, crown: [half width, half height, half depth], n: clumps, size, trunk: 0..5, set: 'aqua', open })`, `grove([[x, z, size], ...], { n })` for woods, `plant(art, x, z, height, { flip })` with `tuft blades strokes bamboo daisy dahlia lupin buttercup hydrangea shrub clover hosta`. Keep plants from growing in front of faces: see `free` in `grande-jatte`.

**Sky and light**: `cloud(azimuth, elevation, size, { n: 0..4 })`. `lanterns(from, to, count, sag)` hang only at night. `lamp(x, y, z, radius, glow)` lights the ground at night and shines, 12 at a time; radius `.1` gives only the shine, for windows.

**Strings**: `wire(from, to, sag, colour, width)` for leashes, ropes, washing lines, tram wires.

**Helpers**: `H(x, z)` ground height, `rnd(a, b)`, `seed(n)`, `mix`, `sm(a, b, x)` smoothstep.

## Kinds of places
- **Street**: `height: () => 0`, road as `floor`, pavement as `floor2`, a `line` for the kerb, rows of `flat`, lamps. Two pale colours for road and pavement.
- **Room**: `indoor: true`, floor boards or tiles as `floor`, one `flat` per wall, furniture as `thing`, rug with `lay`. The side where the camera stands stays open, like a doll's house. Keep the walls a few centimetres apart from furniture.
- **Beach, snow, sand**: paint a floor for it and mix it with `path` and water.
- **Video**: each shot becomes a camera and goes into `dream.from`. Give people who move a `walk`. Offer `node $NN film`.

## Budget
One world takes 40 to 60 characters and about 1,000 drawings at 60 frames a second on an M1 Pro. The atlas must stay under 8192 pixels high, about 25 sheets. `build` stops when it does not fit.
