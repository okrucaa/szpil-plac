import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
const alphabet = html.match(/const HANGMAN_ALPHABET = '([^']+)';/)[1];

function extractFunction(source, signature) {
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, `Nie znaleziono funkcji: ${signature}`);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`Nie zamknięto funkcji: ${signature}`);
}

function extractConst(name) {
  const start = html.indexOf(`const ${name} = `);
  assert.notEqual(start, -1, `Nie znaleziono stałej: ${name}`);
  const expressionStart = start + `const ${name} = `.length;
  const end = html.indexOf(';', expressionStart);
  assert.notEqual(end, -1, `Nie znaleziono końca stałej: ${name}`);
  return new Function(`return (${html.slice(expressionStart, end)});`)();
}

function extractFunctionBetween(name, nextName) {
  const start = html.indexOf(`function ${name}(`);
  const end = html.indexOf(`\nfunction ${nextName}(`, start);
  assert.ok(start >= 0 && end > start, `Nie znaleziono funkcji ${name}`);
  return html.slice(start, end).trim();
}

const words = extractConst('HANGMAN_WORD_BANK');
const categoryLabels = extractConst('HANGMAN_CATEGORY_LABELS');
const difficulties = extractConst('HANGMAN_DIFFICULTIES');
const normalize = new Function('HANGMAN_ALPHABET', `${extractFunctionBetween('normalizeHangmanWord', 'maskHangmanWord')}; return normalizeHangmanWord;`)(alphabet);
const mask = new Function('HANGMAN_ALPHABET', `${extractFunctionBetween('maskHangmanWord', 'isHangmanSolved')}; return maskHangmanWord;`)(alphabet);
const solved = new Function('HANGMAN_ALPHABET', `${extractFunctionBetween('isHangmanSolved', 'chooseHangmanWord')}; return isHangmanSolved;`)(alphabet);
const choose = new Function('HANGMAN_WORD_BANK', 'HANGMAN_CATEGORY_LABELS', `return (${extractFunction(html, 'function chooseHangmanWord(')});`)(words, categoryLabels);

const engineMethodNames = [
  'updateHangmanSetup',
  'startHangman',
  'hangmanSetRound',
  'hangmanBeginGuessing',
  'finishHangmanRound',
  'hangmanGuess',
  'hangmanHint',
  'hangmanNextSprintRound',
  'hangmanNextDuelRound',
  'hangmanStartTimer',
  'hangmanClearTimer'
];
const engineMethods = engineMethodNames.map(name => extractFunction(html, `    ${name}(`)).join(',');
const Engine = new Function(
  'Arena', 'App', 'Net', 'document', 'HANGMAN_ALPHABET', 'HANGMAN_DIFFICULTIES',
  'HANGMAN_WORD_BANK', 'HANGMAN_CATEGORY_LABELS',
  'normalizeHangmanWord', 'chooseHangmanWord', 'isHangmanSolved', 'setInterval', 'clearInterval',
  `return ({${engineMethods}});`
);

function createGame({ values = {}, roomCode = null, isHost = false, chooseWord = choose } = {}) {
  const controls = Object.fromEntries(Object.entries(values).map(([id, value]) => [id, { value, style: {} }]));
  const events = [];
  const requests = [];
  const records = [];
  const toasts = [];
  const Arena = {
    state: { phase: 'setup', mode: 'solo', source: 'generated', category: 'mixed', difficulty: 'normal' },
    sync() { events.push('sync'); },
    render() { events.push('render'); }
  };
  const App = {
    toast(message) { toasts.push(message); },
    recordMatch(won) { records.push(won); }
  };
  const Net = { roomCode, isHost };
  const document = { getElementById(id) { return controls[id] || null; } };
  const engine = Engine(Arena, App, Net, document, alphabet, difficulties, words, categoryLabels, normalize, chooseWord, solved, () => 1, () => {});
  engine.request = (action, payload, actorIndex) => {
    if (Net.roomCode && !Net.isHost && actorIndex === undefined) {
      requests.push({ action, payload });
      return true;
    }
    return false;
  };
  engine.actorForTurn = turn => Net.roomCode ? (Net.isHost ? 0 : 1) : turn;
  return { Arena, App, Net, engine, events, requests, records, toasts };
}

test('Wisielec: własne hasło normalizuje polskie znaki i bezpiecznie odrzuca niedozwolone treści', () => {
  assert.equal(normalize('  żółta   łódź  '), 'ŻÓŁTA ŁÓDŹ');
  assert.equal(normalize('XAVIER'), 'XAVIER');
  assert.equal(normalize('A'), null);
  assert.equal(normalize('HASŁO<script>'), null);
  assert.equal(normalize('A'.repeat(33)), null);
});

test('Wisielec: maska odsłania tylko trafione litery i zachowuje odstępy', () => {
  assert.equal(mask('TAJNE HASŁO', ['A']), '_A___ _A___');
  assert.equal(solved('A-Ł', ['A', 'Ł']), true);
  assert.equal(solved('A-Ł', ['A']), false);
});

test('Wisielec: losuje hasło z wybranej kategorii bez powtórki, jeśli zostały hasła', () => {
  const unused = words.animals.at(-1);
  const result = choose('animals', words.animals.slice(0, -1));
  assert.deepEqual(result, { word: unused, category: categoryLabels.animals });
});

test('Wisielec: własne hasło zaczyna się po ekranie przekazania urządzenia', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel',
    'hangman-source': 'custom',
    'hangman-custom-word': '  żółta   łódź ',
    'hangman-difficulty': 'hard'
  } });
  game.engine.startHangman();
  assert.equal(game.Arena.state.word, 'ŻÓŁTA ŁÓDŹ');
  assert.equal(game.Arena.state.categoryLabel, 'Własne hasło');
  assert.equal(game.Arena.state.phase, 'handoff');
  assert.equal(game.Arena.state.maxMistakes, 5);
  game.engine.hangmanBeginGuessing();
  assert.equal(game.Arena.state.phase, 'playing');
});

test('Wisielec: ustawienia pojedynku wybierają serię do trzech lub pięciu wygranych', () => {
  for (const [target, expected] of [['3', 3], ['5', 5]]) {
    const game = createGame({ values: {
      'hangman-mode': 'duel', 'hangman-source': 'generated',
      'hangman-series': target, 'hangman-difficulty': 'normal'
    }, chooseWord: () => ({ word: 'TAJNE', category: 'Mieszanka' }) });
    game.engine.startHangman();
    assert.equal(game.Arena.state.seriesTarget, expected);
    assert.deepEqual(game.Arena.state.scores, [0, 0]);
  }
});

test('Wisielec: odrzuca nieprawidłowe własne hasło bez startu rundy', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel',
    'hangman-source': 'custom',
    'hangman-custom-word': '<script>alert(1)</script>'
  } });
  game.engine.startHangman();
  assert.equal(game.Arena.state.phase, 'setup');
  assert.match(game.toasts.at(-1), /2–32 liter|2-32 liter/);
  assert.equal(game.events.length, 0);
});

test('Wisielec: trening losuje z kategorii i gra solo bez zmiany tury', () => {
  const game = createGame({
    values: { 'hangman-mode': 'solo', 'hangman-category': 'animals', 'hangman-difficulty': 'easy' },
    chooseWord: category => ({ word: 'ŻÓŁW', category: categoryLabels[category] })
  });
  game.engine.startHangman();
  assert.equal(game.Arena.state.word, 'ŻÓŁW');
  assert.equal(game.Arena.state.categoryLabel, 'Zwierzęta');
  assert.equal(game.Arena.state.phase, 'playing');
  assert.equal(game.Arena.state.maxMistakes, 9);
  game.engine.hangmanGuess('Ż');
  assert.equal(game.Arena.state.turn, 0);
  assert.equal(game.Arena.state.finished, false);
});

test('Wisielec: podpowiedź odsłania literę, kosztuje próbę i działa tylko raz', () => {
  const game = createGame();
  game.Arena.state = {
    phase: 'playing', mode: 'solo', word: 'AB', guessed: [], wrongGuesses: [],
    mistakes: 0, maxMistakes: 5, turn: 0, finished: false, hintUsed: false
  };
  game.engine.hangmanHint();
  assert.equal(game.Arena.state.guessed.length, 1);
  assert.equal(game.Arena.state.mistakes, 1);
  assert.equal(game.Arena.state.hintUsed, true);
  game.engine.hangmanHint();
  assert.equal(game.Arena.state.guessed.length, 1);
  assert.equal(game.Arena.state.mistakes, 1);
});

test('Wisielec: odgadnięcie ostatniej litery podpowiedzią wygrywa na ostatniej próbie', () => {
  const game = createGame();
  game.Arena.state = {
    phase: 'playing', mode: 'solo', word: 'A', guessed: [], wrongGuesses: [],
    mistakes: 0, maxMistakes: 1, turn: 0, finished: false, hintUsed: false
  };
  game.engine.hangmanHint();
  assert.equal(game.Arena.state.mistakes, 1);
  assert.equal(game.Arena.state.phase, 'result');
  assert.equal(game.Arena.state.winner, 'Gracz 1');
  assert.deepEqual(game.records, [true]);
});

test('Wisielec: pojedynek nalicza punkty i kończy serię po trzech wygranych', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();
  for (let round = 0; round < 5; round++) {
    game.Arena.state.guessed = ['A', 'B'];
    game.engine.finishHangmanRound();
    if (round < 4) {
      game.engine.hangmanNextDuelRound();
      game.engine.hangmanBeginGuessing();
    }
  }
  assert.deepEqual(game.Arena.state.scores, [2, 3]);
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.matchWinner, 1);
  assert.deepEqual(game.records, [false]);
});

test('Wisielec: nie nalicza ponownie punktu za zakończoną rundę', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();
  game.Arena.state.guessed = ['A', 'B'];
  assert.equal(game.engine.finishHangmanRound(), true);
  assert.deepEqual(game.Arena.state.scores, [0, 1]);
  assert.equal(game.engine.finishHangmanRound(), false);
  assert.deepEqual(game.Arena.state.scores, [0, 1]);
  assert.deepEqual(game.records, []);
});

test('Wisielec: nie kończy rundy przed rozpoczęciem zgadywania ani bez hasła', () => {
  const game = createGame();
  game.Arena.state = { phase: 'handoff', word: 'TAJNE', guessed: [], mistakes: 0, maxMistakes: 5, finished: false };
  assert.equal(game.engine.finishHangmanRound(), false);
  game.Arena.state = { phase: 'playing', word: null, guessed: [], mistakes: 5, maxMistakes: 5, finished: false };
  assert.equal(game.engine.finishHangmanRound(), false);
});

test('Wisielec: odrzuca błędne, małe i powtórzone litery bez naliczania prób', () => {
  const game = createGame();
  game.Arena.state = {
    phase: 'playing', mode: 'solo', word: 'ŻÓŁW', guessed: [], wrongGuesses: [],
    mistakes: 0, maxMistakes: 5, turn: 0, finished: false, hintUsed: false
  };
  game.engine.hangmanGuess('x');
  game.engine.hangmanGuess('ż');
  assert.deepEqual(game.Arena.state.guessed, []);
  assert.equal(game.Arena.state.mistakes, 0);
  game.engine.hangmanGuess('Ż');
  game.engine.hangmanGuess('Ż');
  assert.deepEqual(game.Arena.state.guessed, ['Ż']);
  assert.equal(game.Arena.state.mistakes, 0);
});

test('Wisielec: błędna litera zwiększa liczbę pomyłek tylko raz', () => {
  const game = createGame();
  game.Arena.state = {
    phase: 'playing', mode: 'solo', word: 'KOT', guessed: [], wrongGuesses: [],
    mistakes: 0, maxMistakes: 5, turn: 0, finished: false, hintUsed: false
  };
  game.engine.hangmanGuess('A');
  game.engine.hangmanGuess('A');
  assert.equal(game.Arena.state.mistakes, 1);
  assert.deepEqual(game.Arena.state.wrongGuesses, ['A']);
});

test('Wisielec: seria do pięciu kończy się dopiero po piątym punkcie', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '5'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();
  for (let round = 1; round <= 5; round++) {
    if (game.Arena.state.setterIndex === 0) {
      game.Arena.state.guessed = ['A', 'B'];
    } else {
      game.Arena.state.mistakes = game.Arena.state.maxMistakes;
    }
    game.engine.finishHangmanRound();
    assert.equal(game.Arena.state.scores[1], round);
    assert.equal(game.Arena.state.phase, round === 5 ? 'complete' : 'result');
    if (round < 5) {
      game.engine.hangmanNextDuelRound();
      assert.equal(game.Arena.state.setterIndex, round % 2);
      game.engine.hangmanBeginGuessing();
    }
  }
  assert.equal(game.Arena.state.matchWinner, 1);
  assert.deepEqual(game.records, [false]);
});

test('Wisielec: porażka odgadującego przyznaje punkt ustawiającemu hasło', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();
  game.Arena.state.mistakes = game.Arena.state.maxMistakes - 1;
  game.engine.hangmanGuess('C');
  assert.equal(game.Arena.state.phase, 'result');
  assert.deepEqual(game.Arena.state.scores, [1, 0]);
  assert.equal(game.Arena.state.roundWinner, 0);
});

test('Wisielec: nie pozwala rozpocząć kolejnej rundy po zakończeniu całej serii', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();
  for (let round = 0; round < 3; round++) {
    if (game.Arena.state.setterIndex === 0) {
      game.Arena.state.guessed = ['A', 'B'];
    } else {
      game.Arena.state.mistakes = game.Arena.state.maxMistakes;
    }
    game.engine.finishHangmanRound();
    if (round < 2) {
      game.engine.hangmanNextDuelRound();
      game.engine.hangmanBeginGuessing();
    }
  }
  const finishedRound = game.Arena.state.round;
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.round, finishedRound);
});

test('Wisielec: sprint liczy punkty z pięciu różnych haseł', () => {
  const sprintWords = ['AB', 'CD', 'EF', 'GH', 'IJ'];
  const game = createGame({
    values: { 'hangman-mode': 'sprint', 'hangman-category': 'animals', 'hangman-difficulty': 'normal' },
    chooseWord: (category, usedWords = []) => ({
      word: sprintWords.find(word => !usedWords.includes(word)),
      category: categoryLabels[category]
    })
  });
  game.engine.startHangman();
  for (let round = 0; round < 5; round++) {
    const word = game.Arena.state.word;
    for (const letter of word) game.engine.hangmanGuess(letter, 0);
    if (round < 4) game.engine.hangmanNextSprintRound();
  }
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.round, 5);
  assert.equal(game.Arena.state.score, 400);
  assert.equal(new Set(game.Arena.state.usedWords).size, 5);
  assert.deepEqual(game.records, [true]);
});

test('Wisielec: w pojedynku gospodarz wybiera hasło, a zgadywać może tylko gość', () => {
  const game = createGame({
    roomCode: 'ABCDE',
    isHost: true,
    values: { 'hangman-mode': 'solo', 'hangman-source': 'custom', 'hangman-custom-word': 'TAJNE' }
  });
  game.engine.startHangman();
  assert.equal(game.Arena.state.mode, 'duel');
  assert.equal(game.Arena.state.phase, 'playing');
  assert.equal(game.Arena.state.turn, 1);
  game.engine.hangmanGuess('T');
  assert.deepEqual(game.Arena.state.guessed, []);
  game.engine.hangmanGuess('T', 1);
  assert.deepEqual(game.Arena.state.guessed, ['T']);
});

test('Wisielec: gość wysyła literę i podpowiedź do sprawdzenia przez gospodarza', () => {
  const game = createGame({ roomCode: 'ABCDE', isHost: false });
  game.Arena.state = {
    phase: 'playing', mode: 'duel', word: null, guessed: [], wrongGuesses: [],
    mistakes: 0, maxMistakes: 7, turn: 1, finished: false, hintUsed: false
  };
  game.engine.hangmanGuess('A');
  game.engine.hangmanHint();
  assert.deepEqual(game.requests, [
    { action: 'hangmanGuess', payload: { letter: 'A' } },
    { action: 'hangmanHint', payload: {} }
  ]);
  assert.deepEqual(game.Arena.state.guessed, []);
});


test('Wisielec: przy remisie 2:2 rozgrywa piątą rundę i kończy serię wynikiem 3:2', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();

  // Pierwsze cztery rundy wygrywa na zmianę ustawiający: 1:0, 1:1, 2:1, 2:2.
  for (let round = 1; round <= 4; round++) {
    game.Arena.state.mistakes = game.Arena.state.maxMistakes;
    game.engine.finishHangmanRound();
    const expected = [[1,0],[1,1],[2,1],[2,2]][round - 1];
    assert.deepEqual(game.Arena.state.scores, expected);
    assert.equal(game.Arena.state.phase, 'result', 'Przy 2:2 seria nie może się zakończyć');
    if (round < 4) {
      game.engine.hangmanNextDuelRound();
      assert.equal(game.Arena.state.setterIndex, round % 2);
      game.engine.hangmanBeginGuessing();
    }
  }

  // Piąta runda: gracz 1 ustawia hasło, gracz 2 nie odgaduje — wynik 3:2.
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.round, 5);
  assert.equal(game.Arena.state.setterIndex, 0);
  game.engine.hangmanBeginGuessing();
  game.Arena.state.mistakes = game.Arena.state.maxMistakes;
  game.engine.finishHangmanRound();

  assert.deepEqual(game.Arena.state.scores, [3,2]);
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.matchWinner, 0);
  const completedRound = game.Arena.state.round;
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.round, completedRound, 'Nie wolno uruchomić szóstej rundy');
});


test('Wisielec: przy remisie 2:2 piąta runda może dać zwycięstwo gościowi 2:3', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();

  // Doprowadź do 2:2, przyznając punkt ustawiającemu w każdej z czterech rund.
  for (let round = 1; round <= 4; round++) {
    game.Arena.state.mistakes = game.Arena.state.maxMistakes;
    game.engine.finishHangmanRound();
    assert.deepEqual(game.Arena.state.scores, [[1,0],[1,1],[2,1],[2,2]][round - 1]);
    assert.equal(game.Arena.state.phase, 'result');
    if (round < 4) {
      game.engine.hangmanNextDuelRound();
      assert.equal(game.Arena.state.setterIndex, round % 2);
      game.engine.hangmanBeginGuessing();
    }
  }

  // W piątej rundzie gracz 1 ustawia hasło, gracz 2 je odgaduje.
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.round, 5);
  assert.equal(game.Arena.state.setterIndex, 0);
  game.engine.hangmanBeginGuessing();
  game.Arena.state.guessed = ['A', 'B'];
  game.engine.finishHangmanRound();

  assert.deepEqual(game.Arena.state.scores, [2,3]);
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.matchWinner, 1);
});


test('Wisielec: przy remisie 2:2 piąta runda może dać zwycięstwo gościowi 2:3', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();

  // Doprowadź do 2:2, przyznając punkt ustawiającemu w każdej z czterech rund.
  for (let round = 1; round <= 4; round++) {
    game.Arena.state.mistakes = game.Arena.state.maxMistakes;
    game.engine.finishHangmanRound();
    assert.deepEqual(game.Arena.state.scores, [[1,0],[1,1],[2,1],[2,2]][round - 1]);
    assert.equal(game.Arena.state.phase, 'result');
    if (round < 4) {
      game.engine.hangmanNextDuelRound();
      assert.equal(game.Arena.state.setterIndex, round % 2);
      game.engine.hangmanBeginGuessing();
    }
  }

  // W piątej rundzie gracz 1 ustawia hasło, gracz 2 je odgaduje.
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.round, 5);
  assert.equal(game.Arena.state.setterIndex, 0);
  game.engine.hangmanBeginGuessing();
  game.Arena.state.guessed = ['A', 'B'];
  game.engine.finishHangmanRound();

  assert.deepEqual(game.Arena.state.scores, [2,3]);
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.matchWinner, 1);
});


test('Wisielec: przy remisie 2:2 rozgrywa piątą rundę i kończy serię wynikiem 3:2', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();

  // Pierwsze cztery rundy wygrywa na zmianę ustawiający: 1:0, 1:1, 2:1, 2:2.
  for (let round = 1; round <= 4; round++) {
    game.Arena.state.mistakes = game.Arena.state.maxMistakes;
    game.engine.finishHangmanRound();
    const expected = [[1,0],[1,1],[2,1],[2,2]][round - 1];
    assert.deepEqual(game.Arena.state.scores, expected);
    assert.equal(game.Arena.state.phase, 'result', 'Przy 2:2 seria nie może się zakończyć');
    if (round < 4) {
      game.engine.hangmanNextDuelRound();
      assert.equal(game.Arena.state.setterIndex, round % 2);
      game.engine.hangmanBeginGuessing();
    }
  }

  // Piąta runda: gracz 1 ustawia hasło, gracz 2 nie odgaduje — wynik 3:2.
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.round, 5);
  assert.equal(game.Arena.state.setterIndex, 0);
  game.engine.hangmanBeginGuessing();
  game.Arena.state.mistakes = game.Arena.state.maxMistakes;
  game.engine.finishHangmanRound();

  assert.deepEqual(game.Arena.state.scores, [3,2]);
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.matchWinner, 0);
  const completedRound = game.Arena.state.round;
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.round, completedRound, 'Nie wolno uruchomić szóstej rundy');
});


test('Wisielec: przy remisie 2:2 piąta runda może dać zwycięstwo gościowi 2:3', () => {
  const game = createGame({ values: {
    'hangman-mode': 'duel', 'hangman-source': 'generated', 'hangman-series': '3'
  }, chooseWord: () => ({ word: 'AB', category: 'Mieszanka' }) });
  game.engine.startHangman();
  game.engine.hangmanBeginGuessing();

  // Doprowadź do 2:2, przyznając punkt ustawiającemu w każdej z czterech rund.
  for (let round = 1; round <= 4; round++) {
    game.Arena.state.mistakes = game.Arena.state.maxMistakes;
    game.engine.finishHangmanRound();
    assert.deepEqual(game.Arena.state.scores, [[1,0],[1,1],[2,1],[2,2]][round - 1]);
    assert.equal(game.Arena.state.phase, 'result');
    if (round < 4) {
      game.engine.hangmanNextDuelRound();
      assert.equal(game.Arena.state.setterIndex, round % 2);
      game.engine.hangmanBeginGuessing();
    }
  }

  // W piątej rundzie gracz 1 ustawia hasło, gracz 2 je odgaduje.
  game.engine.hangmanNextDuelRound();
  assert.equal(game.Arena.state.round, 5);
  assert.equal(game.Arena.state.setterIndex, 0);
  game.engine.hangmanBeginGuessing();
  game.Arena.state.guessed = ['A', 'B'];
  game.engine.finishHangmanRound();

  assert.deepEqual(game.Arena.state.scores, [2,3]);
  assert.equal(game.Arena.state.phase, 'complete');
  assert.equal(game.Arena.state.matchWinner, 1);
});
