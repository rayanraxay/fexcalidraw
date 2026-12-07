# Fexcalidraw — an Excalidraw clone

Fexcalidraw is an open-source clone of [Excalidraw](https://excalidraw.com) — the virtual
whiteboard for sketching hand-drawn diagrams — rebuilt from scratch with plain HTML, CSS and
JavaScript. It focuses on the core front-end features people actually use: no framework, no
build step, no dependencies installed — open `index.html` in a browser.

![Fexcalidraw welcome screen](docs/screenshot.png)

> An independent study project and clone. Not affiliated with Excalidraw Inc. `.excalidraw` files
> are still read and written so drawings interchange with the original app.

## Run

```
# just open it
start index.html

# or serve it (needed for fonts in some browsers)
npx serve .
```

## What's implemented

### Canvas & rendering
- Retina-aware canvas with pan (`Space`/middle-drag/`H`) and zoom (`Ctrl`+wheel, `+`/`-`, zoom menu)
- **Hand-drawn look via rough.js** — every shape gets seeded roughness so it wobbles like a sketch
- 3 roughness levels (architect / artist / cartoonist), 3 fill styles (hachure / cross-hatch / solid)
- 3 stroke widths, 3 stroke styles (solid / dashed / dotted), opacity 0–100
- Rotation with shift-snapping to 15°, 8-way resize handles, aspect-ratio lock with `Shift`
- The **Virgil** handwriting font, plus normal and monospace families

### Tools
| Tool | Key | Notes |
|---|---|---|
| Selection | `V` / `1` | move, marquee, resize, rotate, multi-select |
| Rectangle | `R` / `2` | sharp or rounded edges |
| Diamond | `D` / `3` | |
| Ellipse | `O` / `4` | |
| Arrow | `A` / `5` | 4 arrowhead styles, binds to shapes |
| Line | `L` / `6` | |
| Draw | `P` / `7` | freehand stroke |
| Text | `T` / `8` | standalone, or bound inside a container |
| Image | `9` | paste or pick a file |
| Eraser | `0` | |
| Hand | `H` | |

**Lock mode** keeps the current tool active after each shape (like Excalidraw's padlock).

### Selection & editing
- **Alignment guides** — snaps edges and centers to other elements with orange guide lines
- **Arrow binding** — arrows attach to shapes and stay attached when you move the shape
- **Bound text** — double-click any rectangle/ellipse/diamond to type a label that stays centered
- **Alt-drag to duplicate** — hold `Alt` while dragging a selection
- Group / ungroup (`Ctrl+G`), lock, z-order (front/back/forward/backward), align (6 axes)
- Shift-click to add/remove from selection; groups are selected as a unit
- Arrow keys nudge (1px, or 10px with `Shift`)

### Properties panel
Appears on the left whenever something is selected or a drawing tool is active:
stroke, background, fill style, stroke width/style, sloppiness, edges, arrowheads,
font family/size/alignment, opacity slider, layers, align, actions.

### Press `?` to find everything, or `Ctrl+K` for the command palette.

### Other
- **Undo/redo** with a 120-step history
- **Export** PNG (1–4x scale, optional background/selection) or SVG, copy PNG to clipboard
- **Save/Open** `.excalidraw` JSON files
- **Command palette** (`Ctrl+K` or `/`) with 20 commands
- **Dark mode**, zen mode (`Ctrl+E`), snap-to-grid toggle
- **Context menu** on right-click, main menu, keyboard-shortcuts dialog
- **Mobile layout** — toolbar docks to the bottom, panel reflows, safe-area aware
- **Welcome screen** with the hand-drawn arrows and logo

## Credits

- **[AICodeKing](https://github.com/aicodeking)** — this clone was reverse engineered and studied
  with the **`leanrea`** skill by AICodeKing. Credit for that tooling belongs to him.
- **[Excalidraw](https://excalidraw.com)** — the original whiteboard this project clones. The design,
  interaction model and `.excalidraw` file format are the Excalidraw team's work.
- **[rough.js](https://roughjs.com)** — the hand-drawn rendering engine.
- **Virgil** — the handwriting font used by the editor.

Fexcalidraw is an independent study project and is not affiliated with or endorsed by Excalidraw Inc.

## Files

```
index.html        markup and script order
css/app.css       design tokens, islands, panel, menus, responsive
js/engine.js      element model, geometry, rough.js rendering, history
js/edit.js        pointer tools, selection, transform, text editing
js/ui.js          toolbar, properties panel, menus, palette, export
js/app.js         boot, demo scene
vendor/rough.js   rough.js 4.6.6 (UMD)
fonts/Virgil.woff2
```

## Known gaps

Real-time collaboration needs a backend, so the Share dialog generates a link but doesn't
sync. Frames, laser pointer, and web embeds aren't built. Shape libraries aren't included.

## License

[MIT](LICENSE)
