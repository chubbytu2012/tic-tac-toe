// 运行：node test.js
const assert = require('node:assert');
const { LINES, winningLine, emptyCells, other, bestMove, chooseMove } = require('./game.js');

for (const line of LINES) {
  const b = Array(9).fill(null);
  line.forEach((i) => { b[i] = 'X'; });
  assert.deepStrictEqual(winningLine(b), line);
}
assert.strictEqual(winningLine(Array(9).fill(null)), null);

// 能赢就赢，该堵就堵
assert.strictEqual(bestMove(['O', 'O', null, 'X', 'X', null, null, null, null], 'O'), 2);
assert.strictEqual(bestMove(['X', 'X', null, null, 'O', null, null, null, null], 'O'), 2);

// 困难电脑（O）面对玩家的所有走法都不会输
const count = { X: 0, O: 0, draw: 0 };
function explore(b, turn) {
  const line = winningLine(b);
  if (line) { count[b[line[0]]]++; return; }
  const cells = emptyCells(b);
  if (!cells.length) { count.draw++; return; }
  const options = turn === 'O' ? [chooseMove(b, 'O', 'hard')] : cells;
  for (const i of options) {
    const c = b.slice();
    c[i] = turn;
    explore(c, other(turn));
  }
}
explore(Array(9).fill(null), 'X');
explore(Array(9).fill(null), 'O');
assert.strictEqual(count.X, 0);
console.log('全部通过', count);
