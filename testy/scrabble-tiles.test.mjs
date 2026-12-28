import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../site/scrabble-tiles.js', import.meta.url), 'utf8');
const context = { Math, Object, Array, Number, TypeError };
vm.runInNewContext(source, context);
const tiles = context.ScrabbleTiles;

test('Polski Scrabble: worek ma dokładnie 100 płytek', () => {
  const bag = tiles.createBag(() => 0.5);
  assert.equal(bag.length, 100);
});

test('Polski Scrabble: rozkład liter odpowiada zestawowi PFS', () => {
  const bag = tiles.createBag(() => 0.5);
  const counts = Object.fromEntries([...new Set(bag)].map(letter => [letter, bag.filter(x => x === letter).length]));
  assert.deepEqual(counts, { ...tiles.DISTRIBUTION });
  assert.equal(counts['?'], 2);
});

test('Polski Scrabble: rozdanie pobiera 7 płytek dla każdego gracza z jednego worka', () => {
  const bag = tiles.createBag(() => 0.25);
  const first = tiles.draw(bag, 7);
  const second = tiles.draw(bag, 7);
  assert.equal(first.length, 7);
  assert.equal(second.length, 7);
  assert.equal(bag.length, 86);
  assert.equal(new Set([...first, ...second]).size <= 14, true);
});

test('Polski Scrabble: dobieranie nie tworzy płytek, gdy worek jest pusty', () => {
  const bag = ['A', 'Ż'];
  assert.deepEqual(Array.from(tiles.draw(bag, 7)), ['A', 'Ż']);
  assert.deepEqual(bag, []);
  assert.deepEqual(Array.from(tiles.draw(bag, 7)), []);
});

test('Polski Scrabble: losowanie jest powtarzalne dla tego samego generatora', () => {
  let a = 1, b = 1;
  const rngA = () => ((a = (a * 16807) % 2147483647) - 1) / 2147483646;
  const rngB = () => ((b = (b * 16807) % 2147483647) - 1) / 2147483646;
  assert.deepEqual(Array.from(tiles.createBag(rngA)), Array.from(tiles.createBag(rngB)));
});

test('Polski Scrabble: punktacja uwzględnia cały nowy wyraz, także wcześniejsze litery', () => {
  const board = Array(121).fill('');
  board[60] = 'A'; board[61] = 'Ż'; board[62] = 'E';
  assert.equal(tiles.scoreMove(board, [{cellIdx:61,letter:'Ż'},{cellIdx:62,letter:'E'}]), 7);
});

test('Polski Scrabble: punktacja uwzględnia dwa słowa krzyżujące się w jednym ruchu', () => {
  const board = Array(121).fill('');
  board[60] = 'A'; board[61] = 'K'; board[50] = 'O'; board[72] = 'T';
  assert.equal(tiles.scoreMove(board, [{cellIdx:61,letter:'K'}]), 8);
});

test('Polski Scrabble: blank zastępujący literę nie daje punktów', () => {
  const board = Array(121).fill('');
  board[60] = 'A'; board[61] = 'Ż';
  assert.equal(tiles.scoreMove(board, [{cellIdx:61,letter:'Ż',isBlank:true}], [61]), 1);
});
