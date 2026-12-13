/* Browser-only recovery of AdventureCode's movement and repeat-block rules. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Adventure = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const directions = {north: [-1, 0], east: [0, 1], south: [1, 0], west: [0, -1]};
  const heroes = ['robot', 'dog', 'cat', 'bird', 'bee', 'frog', 'fish', 'rocket', 'scientist', 'car'];
  const goals = ['treasure_chest', 'dogbowl', 'yarn', 'nest', 'beehive', 'house', 'earth', 'planet', 'flask', 'mappin'];
  const settings = ['cornfield', 'forest', 'space', 'ocean', 'city', 'garden', 'desert', 'hills', 'sky', 'swamp'];
  const levels = [
    {name: 'First steps', hint: 'Roxie has crash-landed in the cornfields. Connect two east arrows to help her find the first spaceship part.', start: [2, 1], goal: [2, 3], path: [11, 12, 13], solution: [{direction: 'east'}, {direction: 'east'}]},
    {name: 'Around the corner', hint: 'Help Roxie find another part. This time, use arrows pointing in different directions.', start: [4, 0], goal: [2, 2], path: [20, 21, 22, 17, 12], solution: [{direction: 'east'}, {direction: 'east'}, {direction: 'north'}, {direction: 'north'}]},
    {name: 'Repeat a route', hint: 'Sometimes the same instructions repeat. Put east and north inside a repeat block, and repeat them four times.', start: [4, 0], goal: [0, 4], path: [20, 21, 16, 17, 12, 13, 8, 9, 4], solution: [{repeat: 4, body: [{direction: 'east'}, {direction: 'north'}]}]}
  ];
  function level(index) {
    const source = levels[index];
    if (!source) throw new Error('Choose an available tutorial.');
    return {map: Array.from({length: 25}, (_, i) => source.path.includes(i) ? 0 : 1), start: [...source.start], goal: [...source.goal], hero: 'roxie', target: ['cockpit', 'engine', 'wing'][index], setting: 'cornfield'};
  }
  function validate(value) {
    if (!value || !Array.isArray(value.map) || value.map.length !== 25 || !value.map.every(x => x === 0 || x === 1)) throw new Error('A maze needs 25 path or wall squares.');
    for (const key of ['start', 'goal']) {
      const p = value[key];
      if (!Array.isArray(p) || p.length !== 2 || !p.every(x => Number.isInteger(x) && x >= 0 && x < 5)) throw new Error('Place the hero and goal inside the maze.');
      if (value.map[p[0] * 5 + p[1]] !== 0) throw new Error('The hero and goal must be on a path.');
    }
    if (value.start[0] === value.goal[0] && value.start[1] === value.goal[1]) throw new Error('Place the hero and goal on different squares.');
    if (!heroes.concat('roxie').includes(value.hero) || !goals.concat('cockpit', 'engine', 'wing').includes(value.target) || !settings.includes(value.setting)) throw new Error('Choose an available hero, goal, and setting.');
    return {map: [...value.map], start: [...value.start], goal: [...value.goal], hero: value.hero, target: value.target, setting: value.setting};
  }
  function expand(program, limit = 200) {
    const result = [];
    let visited = 0;
    function walk(items, depth) {
      if (!Array.isArray(items) || depth > 12) throw new Error('This program has too many nested repeat blocks.');
      for (const item of items) {
        if (++visited > 2000) throw new Error('This program is too large. Try fewer repeats.');
        if (!item || typeof item !== 'object') throw new Error('Use movement and repeat blocks.');
        if (Object.hasOwn(item, 'direction')) {
          if (!Object.hasOwn(directions, item.direction)) throw new Error('Use an available movement block.');
          result.push(item.direction);
          if (result.length > limit) throw new Error('Keep your program to 200 moves or fewer.');
        } else {
          const n = Number(item.repeat);
          if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error('Repeat counts must be whole numbers from 1 to 50.');
          for (let i = 0; i < n; i++) walk(item.body, depth + 1);
        }
      }
    }
    walk(program, 0);
    return result;
  }
  function move(scene, position, direction) {
    const delta = directions[direction];
    if (!delta) throw new Error('Unknown direction.');
    const next = [position[0] + delta[0], position[1] + delta[1]];
    if (next.some(x => x < 0 || x >= 5)) return {position: [...position], blocked: 'edge'};
    if (scene.map[next[0] * 5 + next[1]] !== 0) return {position: [...position], blocked: 'wall'};
    return {position: next, won: next[0] === scene.goal[0] && next[1] === scene.goal[1]};
  }
  return {heroes, goals, settings, levels, level, validate, expand, move};
});
