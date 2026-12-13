'use strict';
const A = window.Adventure;
const $ = id => document.getElementById(id);
const assetRoot = '../2.0/app/assets/images/';
let scene = A.level(0), position = [...scene.start], current = '0';
let custom = {map: Array(25).fill(0), start: [4, 0], goal: [0, 4], hero: 'dog', target: 'dogbowl', setting: 'forest'};
let blockly = null, timer = null, running = false, focusCell = 0;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function say(message) { $('status').textContent = message; }
function label(value) { return value.replaceAll('_', ' ').replace(/^./, x => x.toUpperCase()); }
function imageFor(kind, value) {
  if (value === 'roxie') return assetRoot + 'robot_dog.png';
  if (['cockpit', 'engine', 'wing'].includes(value)) return assetRoot + 'tutorial/' + value + '.png';
  return assetRoot + (kind === 'hero' ? 'heroes/' : 'goals/') + value + '.png';
}
function controls() {
  $('run').disabled = !blockly || running;
  $('clear').disabled = !blockly || running;
  $('example').disabled = !blockly || running;
  $('adventure').disabled = running;
  $('builder').querySelectorAll('button, select, input').forEach(el => { el.disabled = running; });
}
function stop() {
  clearTimeout(timer); timer = null; running = false; controls();
}
function reset(message = 'Hero reset. Change your blocks, then run again.') {
  stop(); position = [...scene.start]; $('next').hidden = true; draw(); say(message);
}
function draw() {
  const board = $('board');
  board.classList.toggle('editable', current === 'custom');
  board.replaceChildren();
  scene.map.forEach((wall, index) => {
    const row = Math.floor(index / 5), col = index % 5;
    const hero = position[0] === row && position[1] === col;
    const goal = scene.goal[0] === row && scene.goal[1] === col;
    const button = document.createElement('button');
    button.type = 'button'; button.dataset.cell = index; button.tabIndex = index === focusCell ? 0 : -1;
    button.className = wall ? 'wall' : 'path';
    button.setAttribute('aria-label', `Row ${row + 1}, column ${col + 1}: ${hero ? label(scene.hero) + (goal ? ' at the goal' : '') : goal ? label(scene.target) : wall ? 'wall' : 'path'}`);
    if (wall) button.style.backgroundImage = `url("${assetRoot}settings/${scene.setting}.png")`;
    if (hero || goal) {
      const img = document.createElement('img'); img.src = imageFor(hero ? 'hero' : 'goal', hero ? scene.hero : scene.target); img.alt = ''; button.append(img);
    }
    button.addEventListener('click', () => edit(index));
    button.addEventListener('focus', () => { focusCell = index; });
    button.addEventListener('keydown', event => {
      const offsets = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: 5, ArrowUp: -5};
      if (!Object.hasOwn(offsets, event.key)) return;
      event.preventDefault();
      let next = index + offsets[event.key];
      if (next < 0 || next > 24 || (event.key === 'ArrowRight' && col === 4) || (event.key === 'ArrowLeft' && col === 0)) return;
      board.children[index].tabIndex = -1; board.children[next].tabIndex = 0; board.children[next].focus();
    });
    board.append(button);
  });
}
function edit(index) {
  if (current !== 'custom' || running) return;
  const tool = document.querySelector('input[name="tool"]:checked').value;
  const point = [Math.floor(index / 5), index % 5];
  const same = p => p[0] === point[0] && p[1] === point[1];
  if ((tool === 'wall' && (same(scene.start) || same(scene.goal))) || (tool === 'start' && same(scene.goal)) || (tool === 'goal' && same(scene.start))) {
    say('Keep the hero and goal on separate path squares.'); return;
  }
  if (tool === 'start') scene.start = point;
  else if (tool === 'goal') scene.goal = point;
  scene.map[index] = tool === 'wall' ? 1 : 0;
  custom = A.validate(scene); focusCell = index;
  reset('Maze updated. Build instructions to reach the goal.');
  $('board').children[index].focus();
}
function readStack(first, depth = 0, seen = new Set()) {
  if (depth > 12) throw new Error('Use fewer nested repeat blocks.');
  const result = [];
  for (let block = first; block; block = block.getNextBlock()) {
    if (seen.has(block.id) || seen.size > 200) throw new Error('Use 200 blocks or fewer.');
    seen.add(block.id);
    if (block.type.startsWith('move_') && ['north', 'south', 'east', 'west'].includes(block.type.slice(5))) result.push({direction: block.type.slice(5)});
    else if (block.type === 'loop_n_times') result.push({repeat: block.getFieldValue('n'), body: readStack(block.getInputTargetBlock('loop'), depth + 1, seen)});
    else throw new Error('Use movement and repeat blocks.');
  }
  return result;
}
function readProgram() {
  const tops = blockly.mainWorkspace.getTopBlocks(true);
  if (tops.length !== 1) throw new Error(tops.length ? 'Connect your blocks into one program before running.' : 'Drag an arrow into the workspace to begin.');
  const moves = A.expand(readStack(tops[0]));
  if (!moves.length) throw new Error('Put movement blocks inside the repeat block.');
  return moves;
}
function run() {
  if (!blockly || running) return;
  let moves;
  try { A.validate(scene); moves = readProgram(); }
  catch (error) { say(error.message); return; }
  reset('Following your instructions…'); running = true; controls();
  let step = 0;
  function tick() {
    const direction = moves[step++];
    const result = A.move(scene, position, direction);
    if (result.blocked) { stop(); say(`Stopped at ${result.blocked === 'wall' ? 'a wall' : 'the edge'} while moving ${direction}. Change your blocks and try again.`); return; }
    position = result.position; draw();
    if (result.won) {
      stop(); say(current === 'custom' ? 'You reached the goal! Try a different maze or share this one.' : 'Great job! You helped Roxie find a spaceship part.');
      $('next').hidden = current === 'custom'; $('next').textContent = Number(current) < 2 ? 'Next adventure' : 'Create your own adventure'; return;
    }
    if (step >= moves.length) { stop(); say('Not quite at the goal yet. Add or change your blocks, then try again.'); return; }
    say(`Move ${step} of ${moves.length}: ${direction}.`);
    timer = setTimeout(tick, reducedMotion ? 80 : 450);
  }
  timer = setTimeout(tick, 200);
}
function makeStack(items) {
  const workspace = blockly.mainWorkspace;
  let first = null, previous = null;
  for (const item of items) {
    const block = blockly.Block.obtain(workspace, item.direction ? 'move_' + item.direction : 'loop_n_times');
    if (!item.direction) {
      block.setFieldValue(String(item.repeat), 'n');
      const child = makeStack(item.body);
      if (child) block.getInput('loop').connection.connect(child.previousConnection);
    }
    block.initSvg(); block.render();
    if (previous) previous.nextConnection.connect(block.previousConnection);
    else first = block;
    previous = block;
  }
  return first;
}
function example() {
  if (!blockly || running) return;
  if (current === 'custom') { say('For your own maze, start with an arrow and connect the moves your hero needs.'); return; }
  blockly.mainWorkspace.clear();
  const top = makeStack(A.levels[Number(current)].solution); top.moveBy(30, 30);
  say('An example program is ready. Run it, then try changing a block.');
}
function choose(value) {
  stop();
  current = value; $('adventure').value = value;
  scene = value === 'custom' ? A.validate(custom) : A.level(Number(value));
  $('builder').hidden = value !== 'custom';
  $('example').hidden = value === 'custom';
  $('story').textContent = value === 'custom' ? 'Choose a hero, a goal, and a setting. Draw paths through the maze, place your characters, then use blocks to guide your hero.' : A.levels[Number(value)].hint;
  for (const key of ['hero', 'target', 'setting']) $(key).value = scene[key];
  if (blockly) blockly.mainWorkspace.clear();
  focusCell = 0; reset(blockly ? 'Ready. Drag arrows into the workspace to begin.' : 'Loading the blocks…');
}
window.adventureReady = function (library) {
  if (blockly === library) return;
  blockly = library; controls(); say('Ready. Drag arrows into the workspace to begin.');
};
function importScene(value) {
  const checked = A.validate(value);
  custom = checked; choose('custom'); say('Maze loaded. Build a program to solve it.');
}
for (const [id, values] of [['hero', A.heroes], ['target', A.goals], ['setting', A.settings]]) {
  for (const value of values) { const option = document.createElement('option'); option.value = value; option.textContent = label(value); $(id).append(option); }
  $(id).addEventListener('change', () => { scene[id] = $(id).value; custom = A.validate(scene); reset('Adventure updated.'); });
}
$('adventure').addEventListener('change', () => choose($('adventure').value));
$('run').addEventListener('click', run);
$('reset').addEventListener('click', () => reset());
$('clear').addEventListener('click', () => { if (!blockly || running) return; blockly.mainWorkspace.clear(); reset('Blocks cleared. Drag an arrow into the workspace to begin.'); });
$('example').addEventListener('click', example);
$('next').addEventListener('click', () => choose(Number(current) < 2 ? String(Number(current) + 1) : 'custom'));
$('save').addEventListener('click', () => {
  try { localStorage.setItem('adventurecode.maze.v1', JSON.stringify(A.validate(scene))); say('Maze saved on this browser and device.'); }
  catch (_) { say('This browser could not save the maze. Use Download maze to keep a copy.'); }
});
$('load').addEventListener('click', () => {
  try { const saved = localStorage.getItem('adventurecode.maze.v1'); if (!saved) { say('No maze has been saved on this browser yet.'); return; } importScene(JSON.parse(saved)); }
  catch (_) { say('The saved maze could not be opened. You can create a new one or open a downloaded maze.'); }
});
$('download').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({format: 'adventurecode-maze', version: 1, maze: A.validate(scene)}, null, 2)], {type: 'application/json'});
  const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = 'adventurecode-maze.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  say('Maze downloaded. Share the file so someone else can open and solve it.');
});
$('upload').addEventListener('change', async () => {
  const file = $('upload').files[0]; if (!file) return;
  try {
    if (file.size > 20000) throw new Error('Choose an AdventureCode maze file smaller than 20 KB.');
    const data = JSON.parse(await file.text());
    if (data.format !== 'adventurecode-maze' || data.version !== 1) throw new Error('Choose a maze file downloaded from this AdventureCode demo.');
    importScene(data.maze);
  } catch (error) { say(error instanceof SyntaxError ? 'That file is not valid JSON. Choose a downloaded AdventureCode maze.' : error.message); }
  finally { $('upload').value = ''; }
});
$('blockly').addEventListener('load', () => { const lib = $('blockly').contentWindow.Blockly; if (lib && lib.mainWorkspace) window.adventureReady(lib); });
choose('0');
setTimeout(() => { if (!blockly) say('The blocks could not load. Reload the page to try again.'); }, 15000);
