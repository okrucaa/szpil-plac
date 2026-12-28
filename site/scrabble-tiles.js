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
  function draw(bag, count) {
    if (!Array.isArray(bag)) throw new TypeError('Worek płytek musi być tablicą.');
    const amount = Math.max(0, Math.min(bag.length, Math.floor(Number(count) || 0)));
    return bag.splice(0, amount);
  }
  root.ScrabbleTiles = Object.freeze({ DISTRIBUTION, createBag, draw });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ScrabbleTiles;
})(typeof globalThis !== 'undefined' ? globalThis : this);
