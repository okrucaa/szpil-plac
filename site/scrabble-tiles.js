/* Polski zestaw płytek Scrabble: 98 liter + 2 blanki. */
(function (root) {
  'use strict';
  const DISTRIBUTION = Object.freeze({
    'A':9,'Ą':1,'B':2,'C':3,'Ć':1,'D':3,'E':7,'Ę':1,'F':1,'G':2,'H':2,
    'I':8,'J':2,'K':3,'L':3,'Ł':2,'M':3,'N':5,'Ń':1,'O':6,'Ó':1,'P':3,
    'R':4,'S':4,'Ś':1,'T':3,'U':2,'W':4,'Y':4,'Z':5,'Ź':1,'Ż':1,'?':2
  });
  function createBag(random) {
    const rng = typeof random === 'function' ? random : Math.random;
    const bag = [];
    for (const [letter, count] of Object.entries(DISTRIBUTION)) {
      for (let i = 0; i < count; i++) bag.push(letter);
    }
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    return bag;
  }
  const VALUES = Object.freeze({
    'A':1,'Ą':5,'B':3,'C':2,'Ć':6,'D':2,'E':1,'Ę':5,'F':5,'G':3,'H':3,
    'I':1,'J':3,'K':2,'L':2,'Ł':3,'M':2,'N':1,'Ń':7,'O':1,'Ó':5,'P':2,
    'R':1,'S':1,'Ś':5,'T':2,'U':3,'W':1,'Y':2,'Z':1,'Ź':9,'Ż':5
  });
  function scoreMove(board, placements, blankCells) {
    if (!Array.isArray(board) || !Array.isArray(placements)) throw new TypeError('Nieprawidłowe dane ruchu.');
    const size = Math.sqrt(board.length);
    if (!Number.isInteger(size)) throw new TypeError('Plansza musi być kwadratowa.');
    const blanks = new Set(Array.isArray(blankCells) ? blankCells : []);
    const words = new Map();
    for (const placement of placements) {
      const row = Math.floor(placement.cellIdx / size), col = placement.cellIdx % size;
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        let startRow = row, startCol = col;
        while (startRow - dy >= 0 && startCol - dx >= 0 && startRow - dy < size && startCol - dx < size && board[(startRow - dy) * size + startCol - dx]) {
          startRow -= dy; startCol -= dx;
        }
        const cells = [];
        let r = startRow, c = startCol;
        while (r >= 0 && c >= 0 && r < size && c < size && board[r * size + c]) {
          cells.push(r * size + c); r += dy; c += dx;
        }
        if (cells.length > 1) {
          const key = dx + ':' + dy + ':' + cells[0] + ':' + cells[cells.length - 1];
          const value = cells.reduce((sum, index) => sum + (blanks.has(index) ? 0 : (VALUES[board[index]] || 0)), 0);
          words.set(key, value);
        }
      }
    }
    if (words.size) return [...words.values()].reduce((sum, value) => sum + value, 0);
    return placements.reduce((sum, p) => sum + (p.isBlank ? 0 : (VALUES[p.letter] || 0)), 0);
  }
  function draw(bag, count) {
    if (!Array.isArray(bag)) throw new TypeError('Worek płytek musi być tablicą.');
    const amount = Math.max(0, Math.min(bag.length, Math.floor(Number(count) || 0)));
    return bag.splice(0, amount);
  }
  root.ScrabbleTiles = Object.freeze({ DISTRIBUTION, VALUES, createBag, draw, scoreMove });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ScrabbleTiles;
})(typeof globalThis !== 'undefined' ? globalThis : this);
