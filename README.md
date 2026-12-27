# GULAAL — The Colours Between Worlds

*Follow the colour she left behind.*

A Holi-inspired 2.5D puzzle adventure created for **Coding in Christmas 2K26 — Round 2**, organised by the Unstop Igniters Club at SRM University-AP.

**[Play GULAAL in your browser](https://tetsuyakaito.github.io/Gulaal/)** · 22 handcrafted rooms, six chapters · keyboard and touch controls

## How it started

I started with a story about two siblings playing hide-and-seek during Holi. The idea was simple: what if a child went looking for his sister inside a painting, where the rules of distance and perspective no longer made sense?

I wanted colour to be part of the story, rather than just a festival-themed background. A pink handprint becomes a clue, a painted kingfisher mask opens a doorway between worlds, and changing the way you look at a painting becomes the way you move through it.

This is an AI-assisted solo project. I wrote the original story and directed the creative and technical decisions. Claude helped edit the narrative, Google's image generation helped me explore the visual direction, and Codex generated, implemented and assembled the game and its artwork under my guidance. The process involved iterating on the perspective mechanic, testing the levels and combat, reviewing visuals and giving feedback until the pieces worked together.

## The game

A boy's sister disappears into a wall painting during Holi. Wearing the kingfisher mask she painted for him, he follows her pink handprints into a world of impossible courtyards, suspended stone bridges and painted guardians.

On solid ground, turning the mask changes the perspective of the painted world. Distant ledges shift into reach, allowing the player to cross spaces that otherwise appear impossible. The same mechanic changes how the player approaches puzzles and encounters.

The adventure spans **22 rooms across six chapters**: A Third Shadow, The Dyers’ Quarter, Two Sides of the Wall, The Stolen Morning, Her Side of the Story, and A Hundred and One. Alongside perspective-shifting platforms, you'll encounter moving and crumbling platforms, linked lanterns, cooperative sister echoes, three linked bell patterns, eleven mirror layouts and a flame relay, and guardian encounters. The storybook includes an interactive word puzzle.

The mask is the core spatial mechanic: stand on a painted ledge, turn the perspective, and ride it into a different position. Dash, strike and rebound in the air to traverse the painted world. Clues and safe respawns let you learn by experimenting.

### The Last Colour

The storybook opens into the playable courtyard. Follow the pink handprints and listen for the two taps. In later rooms, red hunters give chase and turquoise kites dive before pausing to recover. Watch for the Keeper’s shield and jump over the waves of paint. Save a pinch of pink for the rain.

## Screenshots

![Illustrated opening storybook](docs/screenshots/storybook.jpg)

![The Mirror Walk, Chapter III](docs/screenshots/mirror-walk.jpg)

![The Night Parade, Chapter V](docs/screenshots/night-parade.jpg)

## Art and design

The visual foundation is a painted diorama: Indian-inspired architecture, decorative stonework, marigold garlands and floating gulaal, with layered backgrounds and a side-scrolling playfield. Cut-paper-style illustrations carry the story between rooms.

I used Google image generation to explore art direction and Codex to create and integrate the final artwork, including procedural scenery, character animations, illustrated scenes and environmental effects. The soundtrack is AI-generated, alongside reactive sound effects implemented using Web Audio.

The intention was to make the festival feel inseparable from the world and the narrative, while keeping the core movement and perspective puzzles readable.

## Controls

| Action | Default input |
| --- | --- |
| Move | Left / Right arrows |
| Jump (hold for height) | Up arrow |
| Strike | Z |
| Shift pink platforms on a ledge | X |
| Dash | C |
| Downward strike / rebound | Down + Z |
| Ask for a clue | H |
| Return to safety | R |
| Pause / remap controls | Esc |
| Mute / fullscreen | M / F |
| Turn story page | Enter or click |

The opening courtyard shows live key prompts. Dotted lines show where the pink stone will move. Press X again to break the Keeper’s blue shield. Touch controls and remappable keys are included. Room progress, keybindings and mute preferences are stored locally in the browser.

## Implementation

Gulaal runs in the browser using **JavaScript, Three.js and Vite**, with WebGL 2 for rendering. The gameplay simulation updates at a fixed 120 Hz, separately from drawing frames. The perspective transformation translates selected platforms and carries grounded characters with them, while airborne movement is governed by the game physics.

The project separates game-state logic, rendering, character and enemy visuals, storybook interactions, audio and the Lotus Press puzzle. Tests cover room routes and perspective puzzle behavior; browser and offline checks are provided separately.

```text
src/
  game.js       Core physics, player state, room logic and combat
  paradox.js    Lotus Press puzzle and its visual assets
  view.js       Three.js scene rendering
  actor.js      Player visuals and animation
  foes.js       Enemy visuals
  stone.js      Architectural scenery
  festival.js   Festival decorations and colour effects
  book.js       Storybook illustrations and interactive narrative
  main.js       Game loop, input, progression and UI
  campaign.js   Six-chapter room order and clues
  controls.js   Key remapping and persistence
  tale.js       Chapter story and narrative
  lanterns.js, expedition.js, steps.js, garlands.js, echoes.js, duels.js
                Puzzle, platform, echo and encounter systems
  audio.js      Music playback and sound effects
public/
  art/          Environment and cover artwork
  holi.mp3      AI-generated soundtrack
tests/          Route, puzzle, browser and offline tests
scripts/        Offline release packaging
```

## Run locally

Use a recent Node.js version compatible with Vite and a WebGL 2-capable browser.

```sh
git clone https://github.com/tetsuyakaito/Gulaal.git
cd Gulaal
npm ci
npm run dev
```

Open the local URL printed by Vite.

```sh
npm test          # Logic and puzzle tests
npm run build    # Static production build in dist/
npm run preview  # Preview the production build
npm run release  # Package an offline HTML release
```

For deployment, host the contents of `dist/` on a static HTTPS hosting service. The live build is hosted on GitHub Pages.

### Verification

The Last Colour edition includes 49 logic tests. With Chromium installed (`npx playwright install chromium`), run `npm run browser` for real keyboard interactions and `node tests/campaign.mjs` for accelerated input replay from the opening through every room and the reunion. The 30–45 minute first-run target still needs human timing.

After `npm run release`, open `release/Gulaal.html` offline or run `node tests/offline.mjs`. In the development workspace, `python3 scripts/archive.py` creates Source and private Transfer archives. Run `node tests/browser-extra.mjs` after packaging to verify the archives and production browser behaviour.

## Credits and AI disclosure

- **Aditya Nigam** — original story, concept, creative direction, project guidance, iteration and playtesting.
- **Claude** — narrative editing and polish.
- **Google image generation** — visual exploration and art direction assistance.
- **OpenAI Codex and Kimi K3.1 Pro** — AI-assisted implementation, testing, integration and development under my direction.
- **OpenAI ImageGen and Sound** — original generated visual assets and instrumental score. See `ART.md` and `public/NOTICES.txt` for art provenance and third-party notices.
- **AI-generated soundtrack** — original music generated for the project.
- **Three.js, Vite, Playwright, Fontsource** — rendering, tooling, browser test infrastructure and typography (Cinzel and Cormorant Garamond).

Gulaal is a fictional story inspired by Holi. The game was developed for the festival-based challenge with the permitted use of AI tools. The project is intentionally transparent about how it was made.

