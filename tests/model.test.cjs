const {test} = require('node:test');
const assert = require('node:assert/strict');
const A = require('../demo/model.js');

test('all reconstructed tutorials are valid and their example programs reach the goal', () => {
  for (let i = 0; i < A.levels.length; i++) {
    const scene = A.validate(A.level(i));
    let position = scene.start, won = false;
    for (const direction of A.expand(A.levels[i].solution)) {
      const result = A.move(scene, position, direction);
      assert.equal(result.blocked, undefined); position = result.position; won = result.won;
    }
    assert.equal(won, true);
  }
});
test('movement checks destination walls and every board boundary', () => {
  const scene = {...A.level(2), map: Array(25).fill(0)};
  for (const [position, direction] of [[[0, 0], 'north'], [[0, 0], 'west'], [[4, 4], 'south'], [[4, 4], 'east']]) assert.equal(A.move(scene, position, direction).blocked, 'edge');
  scene.map[1] = 1;
  assert.equal(A.move(scene, [0, 0], 'east').blocked, 'wall');
  assert.deepEqual(A.move(scene, [0, 0], 'east').position, [0, 0]);
});
test('a goal in row zero is recognized', () => {
  const scene = {...A.level(2), map: Array(25).fill(0), goal: [0, 0]};
  assert.equal(A.move(scene, [1, 0], 'north').won, true);
});
test('nested repeats preserve order and reject invalid or excessive programs', () => {
  assert.deepEqual(A.expand([{repeat: 2, body: [{direction: 'east'}, {repeat: 2, body: [{direction: 'north'}]}]}]), ['east', 'north', 'north', 'east', 'north', 'north']);
  for (const repeat of ['', 'abc', 0, -1, 1.5, 51, Infinity]) assert.throws(() => A.expand([{repeat, body: [{direction: 'east'}]}]));
  assert.throws(() => A.expand([{repeat: 50, body: [{repeat: 50, body: [{direction: 'east'}]}]}]), /200 moves/);
  assert.throws(() => A.expand([{direction: 'constructor'}]));
});
test('maze imports validate shape, coordinates, paths, and asset names', () => {
  const scene = A.level(0);
  const valid = A.validate(scene); valid.map[0] = 9; assert.notEqual(scene.map[0], 9);
  for (const value of [null, {...scene, map: []}, {...scene, map: Array(25).fill('0')}, {...scene, start: [5, 0]}, {...scene, start: scene.goal}, {...scene, hero: '../secret'}, {...scene, setting: 'unknown'}, {...scene, start: [0, 0]}]) assert.throws(() => A.validate(value));
  assert.deepEqual(A.validate(JSON.parse(JSON.stringify(scene))), scene);
});
