'use strict';

// ---------- 规则与电脑思考（不涉及页面） ----------

// 棋盘是长度为 9 的数组，每格是 'X'、'O' 或 null。下面是 8 条获胜连线。
const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

const other = (p) => (p === 'X' ? 'O' : 'X');
const emptyCells = (b) => b.flatMap((v, i) => (v ? [] : [i]));
const winningLine = (b) => LINES.find(([a, c, d]) => b[a] && b[a] === b[c] && b[a] === b[d]) || null;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// 极小化极大算法：me 从当前局面能得到的最好分数。越快赢分越高，越慢输分越高。
function minimax(b, turn, me, depth) {
  const line = winningLine(b);
  if (line) return b[line[0]] === me ? 10 - depth : depth - 10;
  const cells = emptyCells(b);
  if (!cells.length) return 0;
  const scores = cells.map((i) => {
    b[i] = turn;
    const s = minimax(b, other(turn), me, depth + 1);
    b[i] = null;
    return s;
  });
  return turn === me ? Math.max(...scores) : Math.min(...scores);
}

function bestMove(board, me) {
  const b = board.slice();
  const scored = emptyCells(b).map((i) => {
    b[i] = me;
    const s = minimax(b, other(me), me, 1);
    b[i] = null;
    return { i, s };
  });
  const top = Math.max(...scored.map((m) => m.s));
  return pick(scored.filter((m) => m.s === top)).i;
}

// 简单：随机走。普通：六成走最佳，其余随机。困难：总走最佳，不会输。
function chooseMove(board, me, level) {
  if (level === 'hard' || (level === 'medium' && Math.random() < 0.6)) return bestMove(board, me);
  return pick(emptyCells(board));
}

// ---------- 页面 ----------

if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id);
  const HUMAN = 'X';
  const NAMES = { X: '筷子', O: '瓷碗' };
  const ART = {
    X: '<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke-linecap="round" fill="none">' +
      '<path d="M14 18 86 90M86 18 14 90" stroke="#7d100d" stroke-width="13"/>' +
      '<path d="M14 12 86 84" stroke="#ffd98f" stroke-width="12"/><path d="M14 12 32 30" stroke="#2b1a12" stroke-width="12"/>' +
      '<path d="M86 12 14 84" stroke="#ffe7b8" stroke-width="12"/><path d="M86 12 68 30" stroke="#2b1a12" stroke-width="12"/></g></svg>',
    O: '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="55" r="43" fill="#7d100d"/>' +
      '<circle cx="50" cy="49" r="43" fill="#fff"/><circle cx="50" cy="49" r="36" fill="none" stroke="#1f4fa3" stroke-width="5"/>' +
      '<circle cx="50" cy="49" r="27" fill="#d5e2f3"/><circle cx="50" cy="52" r="23" fill="#f5f9ff"/></svg>',
  };

  let moves = [];                         // 依次落子的格子编号
  let score = { X: 0, O: 0, draw: 0 };
  let timer = null;                       // 电脑"思考"中的计时器

  const solo = () => $('mode').value !== 'two';
  const turnAt = (n) => (n % 2 ? other($('first').value) : $('first').value);
  const boardNow = () => {
    const b = Array(9).fill(null);
    moves.forEach((cell, n) => { b[cell] = turnAt(n); });
    return b;
  };

  $('board').innerHTML = Array.from({ length: 9 }, (_, i) => `<button data-i="${i}"></button>`).join('');
  const cells = [...$('board').children];

  function render() {
    const b = boardNow();
    const line = winningLine(b);
    const over = Boolean(line) || moves.length === 9;
    const turn = turnAt(moves.length);
    const waiting = solo() && turn !== HUMAN;

    cells.forEach((el, i) => {
      if (el.dataset.v !== (b[i] || '')) {
        el.dataset.v = b[i] || '';
        el.innerHTML = b[i] ? ART[b[i]] : '';
      }
      el.disabled = over || waiting || Boolean(b[i]);
      el.className = line && line.includes(i) ? 'win' : '';
      el.setAttribute('aria-label', `第 ${Math.floor(i / 3) + 1} 行第 ${(i % 3) + 1} 列，${b[i] ? NAMES[b[i]] : '空'}`);
    });

    let text;
    if (line) {
      const w = b[line[0]];
      text = solo() ? (w === HUMAN ? '你赢了！' : '电脑赢了') : `${NAMES[w]}赢了！`;
    } else if (over) text = '平局';
    else if (solo()) text = waiting ? '电脑思考中…' : '轮到你了';
    else text = `轮到${NAMES[turn]}`;
    $('status').textContent = text;

    const labels = solo() ? ['你（筷子）', '平局', '电脑（瓷碗）'] : ['筷子', '平局', '瓷碗'];
    $('score').innerHTML = [score.X, score.draw, score.O]
      .map((n, i) => `<div><dt>${labels[i]}</dt><dd>${n}</dd></div>`).join('');
    // 一局结束后比分已记录，不能再悔棋
    $('undo').disabled = over || waiting || !moves.some((_, n) => !solo() || turnAt(n) === HUMAN);
  }

  function play(cell) {
    moves.push(cell);
    const b = boardNow();
    const line = winningLine(b);
    if (line) score[b[line[0]]]++;
    else if (moves.length === 9) score.draw++;
    next();
  }

  function next() {
    render();
    const b = boardNow();
    if (!solo() || winningLine(b) || moves.length === 9 || turnAt(moves.length) === HUMAN) return;
    timer = setTimeout(() => play(chooseMove(b, other(HUMAN), $('mode').value)), 450);
  }

  function newGame() {
    clearTimeout(timer);
    moves = [];
    next();
  }

  $('board').addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (el && !el.disabled) play(Number(el.dataset.i));
  });
  $('undo').addEventListener('click', () => {
    moves.pop();
    // 人机模式下连同电脑的一步一起撤回，直到轮到玩家
    while (solo() && moves.length && turnAt(moves.length) !== HUMAN) moves.pop();
    render();
  });
  $('again').addEventListener('click', newGame);
  $('first').addEventListener('change', newGame);
  $('clear').addEventListener('click', () => { score = { X: 0, O: 0, draw: 0 }; render(); });
  $('mode').addEventListener('change', () => { score = { X: 0, O: 0, draw: 0 }; newGame(); });

  newGame();
}

if (typeof module !== 'undefined') module.exports = { LINES, winningLine, emptyCells, other, bestMove, chooseMove };
