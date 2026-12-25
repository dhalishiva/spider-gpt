# Silk Rush

A 3D endless runner for mobile and desktop browsers. Play as Kestrel, a courier with a silk launcher, on the elevated rail line through a city at sunset.

## Play

Swipe left or right to switch tracks, swipe up to jump and swipe down to slide or dive. Hold the web button to attach to a building, then release to drop onto a train or the track. Steer while airborne. Collect gold rings and see how far you can get.

On a keyboard, use the arrows or WASD, hold Space to swing, and press Escape to pause.

## Build

Use Node.js 20 or newer. Run `npm ci` and `npm run build`. Open `dist/index.html` in a modern browser or serve the dist directory on any static host. The build embeds all art, fonts and game code. No runtime network access or server is required.

The game uses Three.js (MIT), Anton and Barlow (SIL OFL). License notices are embedded in the build. The cover and facade artwork are AI-generated. The character, trains, rail structures and movement are built in code.

WebGL 2 is recommended. Browsers without it use a lighter Canvas 2D renderer with the same simulation. Use `npm test` to run the gameplay checks.
