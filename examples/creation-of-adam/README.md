# The Creation of Adam 創造亞當

**Live:** https://mossy-comet-m4pc.here.now/ · **Offline:** download [`index.html`](index.html) and open it in a browser.

Made with the finished `noraneko` skill from Michelangelo's *The Creation of Adam* (public domain). The prompt was just the picture plus `/noraneko`.

![Fresco and picture book](comparison.jpg)

## What the skill did

- **Kept:** the narrow gap between the two fingertips, the red cloak, the green cloth and the blue-green hillside.
- **Changed:** everyone has the sausage lips and dot eyes.
- **Simplified:** the attendants' poses and the folds of the cloth.
- **Added:** an ochre loincloth for Adam.
- **Faded:** outside the fresco, the watercolour fades to pencil and then to white paper.

The first version looked flat, and the author asked for depth. The second version added a stone ledge in front, ridges behind and figures that hide one another as the view moves:

![Front view before (left) and after (right) the depth change](screenshots/depth-before-after.jpg)

Tested with desktop dragging, phone gestures, offline loading, the face check and the brightness check. All four shots and the warm look ran at 60 fps on an Apple M1 Pro (Metal).

## Files

- `index.html`: the published world, one self-contained file
- `src/scene.js` and `src/sheets.json`: the scene written for this world. The engine comes from the skill.
- `sheets/`: the sheets painted for this world (turnarounds, poses, attendants, drapery, fresco and relief)
- `screenshots/`: the four shots. `shot-4-filled.jpg` shows the page with the paper fade switched off.

| | |
|---|---|
| ![](screenshots/shot-1.jpg) | ![](screenshots/shot-2.jpg) |
| ![](screenshots/shot-3.jpg) | ![](screenshots/shot-4.jpg) |
