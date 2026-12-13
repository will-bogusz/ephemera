# Ephemera

A garden in nine flights. Guide a butterfly through ivy-covered ruins, from sunlight to moonrise. What one wing leaves behind, the next one carries.

[Play in a browser](https://ephemera-production.up.railway.app/)

## How to fly

- **Tap or click anywhere** to visit the glowing flower. Drag from anywhere in the direction you want to go, then release. You can also tap a bud directly, or hold on empty space to cycle the light between buds.
- **Visit every flower once.** Cross your earlier paths to make stars. After sunset, catch fireflies along the way. Each flight has an optional star goal that gilds its page in the book. Undo a turn to try another path.
- **Open the book** to revisit a flight or save a PNG of its wings. The garden keeps your current path and best flight for each species in this browser when local storage is available. Replaying an individual flight leaves your main journey intact.
- **Keyboard:** arrows select a bud, Space or Enter flies, U undoes, J opens the book, M toggles sound, Esc pauses. The pause menu also has a reduced-motion option.

## Run locally

Node 22.12 or newer. Run `npm ci` and `npm run dev`. For a production build, `npm run build` followed by `npm run preview`. The Docker image serves the static game with Caddy on `$PORT` (default 8080).

`npm test` enumerates the routes through each garden. With the preview running, `npx playwright install chromium webkit` then `npm run playtest` plays a day in Chromium. Use `MOBILE=1 ENGINE=webkit npm run playtest` for touch, `SHORT=1` for the first flight only, or set `URL` to test a deployment. `SHOTS` optionally names a screenshot directory.

The original [design sketch](spec.md) describes the earlier garden, not the current controls.
