import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');
const hangAlphabet = html.match(/const HANGMAN_ALPHABET = '([^']+)';/)[1];

function extractBetween(startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  assert.notEqual(start, -1, 'Nie znaleziono fragmentu kodu: ' + startMarker);
  const end = html.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'Nie znaleziono końca fragmentu: ' + endMarker);
  return html.slice(start, end).trim();
}

// Testowana jest funkcja wyjęta bezpośrednio z kodu aplikacji, nie jej kopia.
function extractFunction(source, signature) {
  const start = source.indexOf(signature);
  assert.notEqual(start, -1, 'Nie znaleziono sygnatury funkcji: ' + signature);
  const open = source.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === '{') depth++;
    if (source[i] === '}') {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error('Nie znaleziono końca funkcji: ' + signature);
}
const fleetSource = extractFunction(html, 'function generateShipFleet()');
const generateShipFleet = new Function(fleetSource + '\nreturn generateShipFleet;')();

// Metoda TTT jest również pobierana bezpośrednio z obiektu Engines.
const tttSource = extractBetween('tttMove(idx, actorIndex) {', '\n    memFlip(idx, actorIndex) {');
const memSource = extractBetween('memFlip(idx, actorIndex) {', '\n    hangmanGuess(letter, actorIndex) {');
const hangGuessSource = extractFunction(html, '    hangmanGuess(letter, actorIndex) {');
const hangFinishSource = extractFunction(html, '    finishHangmanRound() {');
const hangSolvedSource = extractFunction(html, 'function isHangmanSolved(word, guessed = [])');
const hangSolved = new Function('HANGMAN_ALPHABET', 'return (' + hangSolvedSource + ')')(hangAlphabet);
const shipSource = extractBetween('shipFire(attacker, idx, actorIndex) {', '\n    cardPlay(handIdx, cardIdx, actorIndex) {');
const events = [];
const Arena = { state: null, sync() { events.push('sync'); }, render() { events.push('render'); } };
const App = { recordMatch(win) { events.push(win ? 'win' : 'loss'); }, toast(message) { events.push(message); } };
const ttt = new Function('Arena', 'App', 'return ({' + tttSource + '})')(Arena, App);
ttt.request = () => false;
ttt.actorForTurn = turn => turn;
const pendingTimers = [];
const mem = new Function('Arena', 'App', 'setTimeout', 'return ({' + memSource + '})')(Arena, App, callback => pendingTimers.push(callback));
mem.request = () => false;
mem.actorForTurn = turn => turn;
const hang = new Function('Arena', 'App', 'isHangmanSolved', 'HANGMAN_ALPHABET', 'return ({' + hangFinishSource + ',' + hangGuessSource + '})')(
  Arena, App, hangSolved, hangAlphabet
);
hang.request = () => false;
hang.hangmanClearTimer = () => {};
const ship = new Function('Arena', 'App', 'Net', 'return ({request(){return false},' + shipSource + '})')(Arena, App, {roomCode:false,isHost:true});

const nextRoundSource = extractFunction(html, '    nextRound(){');
const arcadeNet = {roomCode:true,isHost:false};
const arcade = new Function('Arena', 'App', 'Net', 'return ({' + nextRoundSource + '})')(Arena, App, arcadeNet);

const bingoWinnerSource = extractFunction(html, '    winningBingoPlayer()');
const bingo = new Function('return ({' + bingoWinnerSource + '})')();
const finishGolfSource = extractFunction(html, '    finishGolfMatch(){');
const finishTowerSource = extractFunction(html, '    finishTowerMatch(){');
const arcadeResults = new Function('Arena', 'App', 'return ({' + finishGolfSource + ',' + finishTowerSource + '})')(Arena, App);

test('flota statków ma 10 pól i cztery rozłączne jednostki bez stykania', () => {
  for (let round = 0; round < 40; round++) {
    const fleet = generateShipFleet();
    assert.equal(fleet.length, 64);
    assert.ok(fleet.every(cell => cell === 0 || cell === 1));
    assert.equal(fleet.reduce((sum, cell) => sum + cell, 0), 10);

    // Każdy statek identyfikujemy jako osobną składową połączeń ortogonalnych.
    const seen = new Set();
    const lengths = [];
    for (let i = 0; i < 64; i++) {
      if (!fleet[i] || seen.has(i)) continue;
      const stack = [i];
      seen.add(i);
      let count = 0;
      while (stack.length) {
        const cell = stack.pop();
        count++;
        const row = Math.floor(cell / 8), col = cell % 8;
        for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
          const r = row + dr, c = col + dc, next = r * 8 + c;
          if (r >= 0 && r < 8 && c >= 0 && c < 8 && fleet[next] && !seen.has(next)) {
            seen.add(next); stack.push(next);
          }
        }
      }
      lengths.push(count);
    }
    assert.deepEqual(lengths.sort((a,b) => b-a), [4,3,2,1]);

    // Żadne dwa pola floty nie mogą stykać się po przekątnej ani bokiem,
    // chyba że należą do tego samego statku.
    for (let i = 0; i < 64; i++) if (fleet[i]) {
      const row = Math.floor(i / 8), col = i % 8;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        const r = row + dr, c = col + dc;
        if (r < 0 || r >= 8 || c < 0 || c >= 8 || !fleet[r*8+c]) continue;
        if (dr && dc) assert.fail('Statki stykają się po przekątnej');
      }
    }
  }
});

test('kółko i krzyżyk: poprawny ruch zmienia pole i kolej', () => {
  Arena.state = { board: Array(9).fill(''), turn: 'X', winner: null };
  events.length = 0;
  ttt.tttMove(0, 0);
  assert.equal(Arena.state.board[0], 'X');
  assert.equal(Arena.state.turn, 'O');
  assert.equal(Arena.state.winner, null);
  assert.ok(events.includes('sync'));
});

test('kółko i krzyżyk: odrzuca zajęte i nieprawidłowe pola', () => {
  Arena.state = { board: ['X', '', '', '', '', '', '', '', ''], turn: 'O', winner: null };
  events.length = 0;
  ttt.tttMove(0, 1);
  ttt.tttMove(9, 1);
  ttt.tttMove(-1, 1);
  assert.deepEqual(Arena.state.board, ['X', '', '', '', '', '', '', '', '']);
  assert.equal(events.length, 0);
});

test('kółko i krzyżyk: blokuje ruch gracza poza kolejką', () => {
  Arena.state = { board: Array(9).fill(''), turn: 'X', winner: null };
  events.length = 0;
  ttt.tttMove(4, 1);
  assert.equal(Arena.state.board[4], '');
  assert.ok(events.some(e => String(e).includes('Poczekaj')));
});

test('kółko i krzyżyk: rozpoznaje zwycięstwo w wierszu', () => {
  Arena.state = { board: ['X','X','','O','O','','','',''], turn: 'X', winner: null };
  events.length = 0;
  ttt.tttMove(2, 0);
  assert.equal(Arena.state.winner, 'X');
  assert.ok(events.includes('win'));
});

test('kółko i krzyżyk: rozpoznaje remis na pełnej planszy', () => {
  Arena.state = { board: ['X','O','X','X','O','O','O','X',''], turn: 'X', winner: null };
  events.length = 0;
  ttt.tttMove(8, 0);
  assert.equal(Arena.state.winner, 'Remis');
  assert.ok(events.includes('loss'));
});

test('Memory: kończy partię i wskazuje zwycięzcę po ostatniej parze', () => {
  Arena.currentGameId = 'memory';
  Arena.state = {
    cards: [{symbol:'A',flipped:false,matched:true},{symbol:'A',flipped:false,matched:true},{symbol:'B',flipped:false,matched:false},{symbol:'B',flipped:false,matched:false}],
    flippedIndices: [],
    scores: [3,2],
    turn: 0,
    winner: null
  };
  mem.memFlip(2,0);
  mem.memFlip(3,0);
  assert.equal(Arena.state.winner,'Gracz 1');
  assert.equal(Arena.state.scores[0],4);
});

test('Memory: rozpoznaje remis po ostatniej parze i blokuje dalsze ruchy', () => {
  Arena.currentGameId = 'memory';
  Arena.state = {
    cards: [{symbol:'A',flipped:false,matched:true},{symbol:'A',flipped:false,matched:true},{symbol:'B',flipped:false,matched:false},{symbol:'B',flipped:false,matched:false}],
    flippedIndices: [],
    scores: [3,2],
    turn: 1,
    winner: null
  };
  mem.memFlip(2,1);
  mem.memFlip(3,1);
  assert.equal(Arena.state.winner,'Remis');
  mem.memFlip(0,1);
  assert.equal(Arena.state.cards[0].flipped,false);
});

test('Wisielec: poprawne odgadnięcie kończy rundę i pokazuje zwycięzcę', () => {
  Arena.state = {phase:'playing',mode:'solo',word:'A',guessed:[],wrongGuesses:[],mistakes:0,maxMistakes:7,turn:0,winner:null};
  hang.hangmanGuess('A',0);
  assert.equal(Arena.state.finished,true);
  assert.equal(Arena.state.winner,'Gracz 1');
});

test('Wisielec: siódmy błąd wywołuje przegraną i blokuje dalsze litery', () => {
  Arena.state = {phase:'playing',mode:'solo',word:'XYZ',guessed:[],wrongGuesses:[],mistakes:6,maxMistakes:7,turn:1,winner:null};
  hang.hangmanGuess('A',1);
  assert.equal(Arena.state.finished,true);
  assert.equal(Arena.state.winner,'Wisielec');
  hang.hangmanGuess('B',1);
  assert.equal(Arena.state.guessed.length,1);
});

test('Icy Tower: gość nie może uruchomić następnej rundy zamiast gospodarza', () => {
  Arena.state = {finished:true,round:1,rounds:3,players:[{score:10},{score:20}]};
  arcadeNet.roomCode=true;
  arcadeNet.isHost=false;
  events.length=0;
  arcade.nextRound();
  assert.equal(Arena.state.round,1);
  assert.equal(events.at(-1),'Następną rundę uruchamia gospodarz.');
});

test('Bingo: remis punktowy nie wybiera arbitralnego zwycięzcy', () => {
  bingo.bingo={scores:{host:2,guest:2}};
  assert.equal(bingo.winningBingoPlayer(),null);
});
test('Bingo: pojedynczy najwyższy wynik wyznacza zwycięzcę', () => {
  bingo.bingo={scores:{host:3,guest:1}};
  assert.equal(bingo.winningBingoPlayer(),'host');
});

test('Bitwa Morska: trafienie zmienia pole i nie kończy ruchu przeciwnika', () => {
  Arena.state={winner:null,turn:1,p1Grid:Array(64).fill(0),p2Grid:Array(64).fill(0),p1Shots:Array(64).fill(null),p2Shots:Array(64).fill(null)};
  Arena.state.p2Grid[10]=1;
  events.length=0;
  ship.shipFire(1,10,0);
  assert.equal(Arena.state.p2Shots[10],'hit');
  assert.equal(Arena.state.winner,null);
  assert.ok(events.includes('sync'));
});

test('Bitwa Morska: pudło przekazuje kolejkę przeciwnikowi', () => {
  Arena.state={winner:null,turn:1,p1Grid:Array(64).fill(0),p2Grid:Array(64).fill(0),p1Shots:Array(64).fill(null),p2Shots:Array(64).fill(null)};
  ship.shipFire(1,20,0);
  assert.equal(Arena.state.p2Shots[20],'miss');
  assert.equal(Arena.state.turn,2);
});

test('Bitwa Morska: dziesiąte trafienie kończy partię', () => {
  Arena.state={winner:null,turn:1,p1Grid:Array(64).fill(0),p2Grid:Array(64).fill(0),p1Shots:Array(64).fill(null),p2Shots:Array(64).fill(null)};
  Arena.state.p2Grid.fill(1,0,10);
  Arena.state.p2Shots.fill('hit',0,9);
  ship.shipFire(1,9,0);
  assert.equal(Arena.state.winner,1);
  assert.ok(events.includes('win'));
});

test('Golf Party: remis wskazuje remis po równej liczbie uderzeń', () => {
  Arena.state={finished:false,winner:null,players:[{done:true,score:4,shots:4},{done:true,score:4,shots:4}]};
  arcadeResults.finishGolfMatch();
  assert.equal(Arena.state.finished,true);
  assert.equal(Arena.state.winner,'Remis');
});

test('Golf Party: mniej uderzeń wyznacza zwycięzcę', () => {
  Arena.state={finished:false,winner:null,players:[{done:true,score:3,shots:3},{done:true,score:5,shots:5}]};
  arcadeResults.finishGolfMatch();
  assert.equal(Arena.state.winner,0);
});

test('Icy Tower: większy wynik wieży wyznacza zwycięzcę', () => {
  Arena.state={finished:false,winner:null,players:[{score:250},{score:180}]};
  arcadeResults.finishTowerMatch();
  assert.equal(Arena.state.finished,true);
  assert.equal(Arena.state.winner,0);
});


test('Memory: opóźnione odkrycie pary nie zmienia nowej partii po restarcie', () => {
  Arena.currentGameId = 'memory';
  const oldState = {
    cards: [
      {symbol:'A',flipped:false,matched:false},
      {symbol:'B',flipped:false,matched:false},
      {symbol:'C',flipped:false,matched:false},
      {symbol:'D',flipped:false,matched:false}
    ],
    flippedIndices: [], scores:[0,0], turn:0, winner:null, mismatchToken:0
  };
  Arena.state = oldState;
  pendingTimers.length = 0;
  mem.memFlip(0,0);
  mem.memFlip(1,0);
  assert.equal(pendingTimers.length,1);

  const newState = {
    cards: [
      {symbol:'W',flipped:true,matched:false},
      {symbol:'X',flipped:true,matched:false},
      {symbol:'Y',flipped:false,matched:false},
      {symbol:'Z',flipped:false,matched:false}
    ],
    flippedIndices:[0,1], scores:[0,0], turn:1, winner:null, mismatchToken:1
  };
  Arena.state = newState;
  pendingTimers.shift()();

  assert.equal(newState.cards[0].flipped,true);
  assert.equal(newState.cards[1].flipped,true);
  assert.deepEqual(newState.flippedIndices,[0,1]);
  assert.equal(newState.turn,1);
});
