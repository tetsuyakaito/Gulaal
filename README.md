# GULAAL — The Colours Between Worlds

*Follow the colour she left behind.*

A Holi-inspired 2.5D puzzle adventure created for **Coding in Christmas 2K26 — Round 2**, organised by the Unstop Igniters Club at SRM University-AP.

**Status:** This repository is the hackathon development preview.

## How it started

I started with a story about two siblings playing hide-and-seek during Holi. The idea was simple: what if a child went looking for his sister inside a painting, where the rules of distance and perspective no longer made sense?

I wanted colour to be part of the story, rather than just a festival-themed background. A pink handprint becomes a clue, a painted kingfisher mask opens a doorway between worlds, and changing the way you look at a painting becomes the way you move through it.

This is an AI-assisted solo project. I wrote the original story and directed the creative and technical decisions. Claude helped edit the narrative, Google's image generation helped me explore the visual direction, and Codex generated, implemented and assembled the game and its artwork under my guidance. The process involved iterating on the perspective mechanic, testing the levels and combat, reviewing visuals and giving feedback until the pieces worked together.

## The game

A boy's sister disappears into a wall painting during Holi. Wearing the kingfisher mask she painted for him, he follows her pink handprints into a world of impossible courtyards, suspended stone bridges and painted guardians.

On solid ground, turning the mask changes the perspective of the painted world. Distant ledges shift into reach, allowing the player to cross spaces that otherwise appear impossible. The same mechanic changes how the player approaches puzzles and encounters.

The current published preview moves through six rooms:

1. The Borrowed Bridge
2. The Kite Court
3. The Two Courtyards
4. The Lotus Press
5. The Falling Sky
6. The Last Mural — the Keeper of Still Things

There is also an illustrated storybook, a word-based spatial puzzle, platforming, air dashes, sword attacks, rebounding off enemies and a perspective-dependent guardian encounter.

## Art and design

The visual foundation is a painted diorama: Indian-inspired architecture, decorative stonework, marigold garlands and floating gulaal, with layered backgrounds and a side-scrolling playfield. Cut-paper-style illustrations carry the story between rooms.

I used Google image generation to explore art direction and Codex to create and integrate the final artwork, including procedural scenery, character animations, illustrated scenes and environmental effects. The soundtrack is AI-generated, alongside reactive sound effects implemented using Web Audio.

The intention was to make the festival feel inseparable from the world and the narrative, while keeping the core movement and perspective puzzles readable.

## Controls

| Action | Input |
| --- | --- |
| Move | A / D or Left / Right |
| Jump (hold for height) | Space |
| Turn the mask on a ledge | E |
| Dash | Shift |
| Slash | J |
| Downward slash / rebound | Down + J |
| Return to safety | R |
| Pause | Esc |
| Mute / fullscreen | M / F |

Touch controls are also included. Progress and mute preferences are stored locally in the browser.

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

For deployment, host the contents of `dist/` on a static HTTPS hosting service.

## Credits and AI disclosure

- **Aditya Nigam** — original story, concept, creative direction, project guidance, iteration and playtesting.
- **Claude** — narrative editing and polish.
- **Google image generation** — visual exploration and art direction assistance.
- **OpenAI Codex** — implementation, generated artwork, integration and development assistance.
- **AI-generated soundtrack** — original music generated for the project.
- **Three.js, Vite, Playwright, Fontsource** — rendering, tooling, browser test infrastructure and typography (Cinzel and Cormorant Garamond).

Gulaal is a fictional story inspired by Holi. The game was developed for the festival-based challenge with the permitted use of AI tools. The project is intentionally transparent about how it was made.

