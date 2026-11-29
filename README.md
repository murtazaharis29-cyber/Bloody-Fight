# Wildlight — Last Stand

A no-dependency, browser-based 2D survival game prototype built with Canvas and JavaScript modules.

## Run

Install Node.js, then run `npm start` in this folder and open [http://127.0.0.1:4173](http://127.0.0.1:4173).

## Controls

- WASD: move; hold Shift to sprint
- Mouse: aim; click or hold the left button to shoot
- Escape: pause
- Fullscreen button: expand the game

The prototype includes enemy waves, camera scrolling, darkness, projectiles, portal transitions, and a victory screen. The play view grows with each level to use more of the browser window; use Fullscreen for the largest view your display allows. Each level generates a connected city-alley maze with branches, loops, and dead ends. Enemies hide in dead-end cover and ambush the player nearby. Marked lined walls break after ten player shots; plain walls stay solid. The radar shows enemies, walls, and the exit. Once alerted, enemies keep pursuing; they detect within 40m, attack within 25m, and accelerate as they get closer. Defeated enemies drop a small medkit only when player health is at or below 80%; it restores 5 health, or 10 when health is at or below 35%. Enemy hit damage is 12% in Level 2 and 15% in Levels 3–5, then rises gradually to a maximum of 20%. Start, firing, hit, kill, and wall sounds are generated locally with Web Audio.

The start screen provides New Game, Resume, and a level selector. New Game begins at Level 1; Resume continues at the saved level. The selector unlocks levels as they are completed. The player begins with an AK-47, a 26-round magazine, and 360 reserve rounds. Press R to reload. Enemies carry randomized MP5, UMP, Bizon, SPAS-12, or M1887 guns and reload when their magazines empty. Defeated enemies drop their gun; approach it and press F to pick it up or swap it. With two guns, F switches weapons when no dropped gun is nearby.
