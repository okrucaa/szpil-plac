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
  const board = Array(225).fill('');
  board[112] = 'A'; board[113] = 'Ż'; board[114] = 'E';
  assert.equal(tiles.scoreMove(board, [{cellIdx:113,letter:'Ż'},{cellIdx:114,letter:'E'}]), 7);
});

test('Polski Scrabble: punktacja uwzględnia dwa słowa krzyżujące się w jednym ruchu', () => {
  const board = Array(225).fill('');
  board[112] = 'A'; board[113] = 'K'; board[98] = 'O'; board[128] = 'T';
  assert.equal(tiles.scoreMove(board, [{cellIdx:113,letter:'K'}]), 8);
});

test('Polski Scrabble: blank zastępujący literę nie daje punktów', () => {
  const board = Array(225).fill('');
  board[112] = 'A'; board[113] = 'Ż';
  assert.equal(tiles.scoreMove(board, [{cellIdx:113,letter:'Ż',isBlank:true}], [113]), 1);
});

test('Polski Scrabble: plansza ma 15x15 pól, środek jest premią podwójnego słowa', () => {
  assert.equal(tiles.premiumAt(112), 'dw');
  assert.equal(tiles.premiumAt(0), 'tw');
  assert.equal(tiles.premiumAt(3), 'dl');
  assert.equal(tiles.premiumAt(20), 'tl');
});

test('Polski Scrabble: pierwszy ruch musi utworzyć słowo z co najmniej dwóch liter', () => {
  const board = Array(225).fill('');
  board[112] = 'A';
  assert.equal(tiles.collectWords(board, [{cellIdx:112,letter:'A'}]).length, 0);
});

test('Polski Scrabble: jeden ruch punktuje jednocześnie słowo główne i krzyżujące', () => {
  const board = Array(225).fill('');
  board[112] = 'A';
  board[113] = 'K';
  board[98] = 'O';
  board[128] = 'T';
  const placements = [{cellIdx:113,letter:'K'}];
  const words = tiles.collectWords(board, placements);
  assert.equal(words.length, 2);
  assert.equal(tiles.scoreMove(board, placements), 8);
});

test('Polski Scrabble: podwójna premia słowa mnoży całe słowo', () => {
  const board = Array(225).fill('');
  board[112] = 'A';
  board[113] = 'Ł';
  board[114] = 'A';
  const placements = [{cellIdx:112,letter:'A'}, {cellIdx:113,letter:'Ł'}, {cellIdx:114,letter:'A'}];
  assert.equal(tiles.scoreMove(board, placements), 10);
});

test('Polski Scrabble: potrójna premia słowa mnoży całe słowo', () => {
  const board = Array(225).fill('');
  board[0] = 'A';
  board[1] = 'Ł';
  board[2] = 'A';
  const placements = [{cellIdx:0,letter:'A'}, {cellIdx:1,letter:'Ł'}, {cellIdx:2,letter:'A'}];
  assert.equal(tiles.scoreMove(board, placements), 15);
});

test('Polski Scrabble: premia pola działa tylko na nowo położone litery', () => {
  const board = Array(225).fill('');
  board[112] = 'A';
  board[113] = 'Ł';
  board[114] = 'A';
  const score = tiles.scoreMove(board, [{cellIdx:114,letter:'A'}]);
  assert.equal(score, 5);
});

test('Polski Scrabble: legalny słownik JSON wymaga licencji i listy słów', () => {
  assert.throws(() => tiles.loadDictionaryData({words:['DOM']}), /licencj/i);
  assert.throws(() => tiles.loadDictionaryData({license:{name:'Licencja testowa',url:'https://example.org/license'}}), /listy słów/i);
});

test('Polski Scrabble: legalny słownik aktywuje walidację i odrzuca nieznane słowo', () => {
  const status = tiles.loadDictionaryData({
    license:{name:'Licencja testowa',url:'https://example.org/license'},
    words:['DOM','LAS','ĄŻA']
  });
  assert.equal(status.active,true);
  assert.equal(status.wordCount,3);
  assert.deepEqual(Array.from(tiles.validateDictionaryWords(['dom','LAS','XYZ']).invalid), ['XYZ']);
  tiles.clearDictionary();
  assert.equal(tiles.dictionaryStatus().active,false);
});
