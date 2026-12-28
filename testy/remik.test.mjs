import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../site/index.html', import.meta.url), 'utf8');

function getMethod(name, nextName) {
  const start = html.indexOf('    ' + name + '(');
  const end = html.indexOf('    ' + nextName + '(', start + 1);
  assert.notEqual(start, -1, 'Brak metody ' + name + ' w kodzie strony');
  assert.notEqual(end, -1, 'Brak granicy metody ' + nextName);
  return html.slice(start, end).trim().replace(/,$/, '');
}

const source = [
  getMethod('cardPoints', 'validMeld'),
  getMethod('validMeld', 'partitionMelds'),
  getMethod('partitionMelds', 'remikFinish'),
  getMethod('remikFinish', 'remikLayoff'),
  getMethod('remikLayoff', 'remikSelect'),
  getMethod('remikDraw', 'remikMeld'),
  getMethod('remikMeld', 'remikDiscard'),
  getMethod('remikDiscard', 'scrabbleSelect')
].join(',\n');
const Arena={state:null,sync(){},render(){}};const notices=[];const App={toast(x){notices.push(x)},recordMatch(){}};const Net={roomCode:false,isHost:true};const shuffleInPlace=a=>a;
const Engines = new Function('Arena','App','Net','shuffleInPlace','return ({request(){return false},' + source + '})')(Arena,App,Net,shuffleInPlace);

const c = (r, s) => ({ r, s });
function setupLayoff(card, groups, owner = 0) {
 const hands=[[],[]];hands[0]=[card];
 const meldGroups=[[],[]];meldGroups[owner]=groups;
 Arena.state={turn:0,hasDrawn:[true,false],opened:[true,true],selected:[[0],[]],selectedMeld:[null,null],hands,meldGroups,melded:[[],[]]};
 for(const group of groups) Arena.state.melded[owner].push(...group);
}
test('Remik 51: prawidłowe grupy tej samej wartości', () => {
  assert.equal(Engines.validMeld([c('7','♠'),c('7','♥'),c('7','♦')]), true);
  assert.equal(Engines.validMeld([c('K','♠'),c('K','♥'),c('K','♦'),c('K','♣')]), true);
});
test('Remik 51: odrzuca powtórzony kolor w grupie', () => {
  assert.equal(Engines.validMeld([c('7','♠'),c('7','♠'),c('7','♦')]), false);
});
test('Remik 51: prawidłowe sekwensy niskie i wysokie', () => {
  assert.equal(Engines.validMeld([c('A','♠'),c('2','♠'),c('3','♠')]), true);
  assert.equal(Engines.validMeld([c('Q','♥'),c('K','♥'),c('A','♥')]), true);
});
test('Remik 51: odrzuca zawijanie asa i luki w sekwensie', () => {
  assert.equal(Engines.validMeld([c('K','♠'),c('A','♠'),c('2','♠')]), false);
  assert.equal(Engines.validMeld([c('4','♣'),c('6','♣'),c('7','♣')]), false);
});
test('Remik 51: odrzuca układy krótsze i niejednorodne', () => {
  assert.equal(Engines.validMeld([c('2','♠'),c('3','♠')]), false);
  
  assert.equal(Engines.validMeld([c('2','♠'),c('3','♥'),c('4','♦')]), false);
});
test('Remik 51: dzieli kilka układów na osobne poprawne grupy', () => {
  const cards=[c('5','♠'),c('5','♥'),c('5','♦'),c('9','♣'),c('10','♣'),c('J','♣')];
  const groups=Engines.partitionMelds(cards);
  assert.ok(groups);
  assert.equal(groups.length,2);
  assert.equal(groups.flat().length,6);
});
test('Remik 51: nie dzieli zestawu z kartą niepasującą do żadnego układu', () => {
  const cards=[c('5','♠'),c('5','♥'),c('5','♦'),c('9','♣')];
  assert.equal(Engines.partitionMelds(cards), null);
});
test('Remik 51: punktacja kart używana przy progu 51', () => {
  assert.equal(Engines.cardPoints(c('A','♠')),11);
  assert.equal(Engines.cardPoints(c('K','♠')),10);
  assert.equal(Engines.cardPoints(c('10','♠')),10);
  assert.equal(Engines.cardPoints(c('2','♠')),2);
});

test('Remik 51: odrzuca dołożenie przed wyborem celu',()=>{
 const group=[c('5','♠'),c('6','♠'),c('7','♠')];setupLayoff(c('8','♠'),[group]);
 Engines.remikLayoff(0,0,0,0);
 assert.equal(group.length,3);assert.equal(Arena.state.hands[0].length,1);
 assert.match(notices.at(-1),/Wybierz konkretny układ/);
});
test('Remik 51: wybiera dokładnie jeden z kilku pasujących układów',()=>{
 const first=[c('5','♠'),c('6','♠'),c('7','♠')],second=[c('9','♠'),c('10','♠'),c('J','♠')];
 setupLayoff(c('8','♠'),[first,second]);
 Engines.remikSelectTarget(0,0,1);
 Engines.remikLayoff(0,0,0,1);
 assert.equal(first.length,3);assert.equal(second.length,4);assert.equal(second.at(-1).r,'8');
 assert.equal(Arena.state.hands[0].length,0);assert.equal(Arena.state.winner,0);
});
test('Remik 51: dołożenie obsługuje cel własnego układu',()=>{
 const group=[c('5','♠'),c('6','♠'),c('7','♠')];setupLayoff(c('8','♠'),[group]);
 Engines.remikSelectTarget(0,0,0);Engines.remikLayoff(0,0,0,0);
 assert.equal(group.length,4);assert.equal(Arena.state.melded[0].at(-1).r,'8');
 assert.equal(Arena.state.hands[0].length,0);
});
test('Remik 51: dołożenie obsługuje cel układu przeciwnika',()=>{
 const group=[c('5','♥'),c('6','♥'),c('7','♥')];setupLayoff(c('8','♥'),[group],1);
 Engines.remikSelectTarget(0,1,0);Engines.remikLayoff(0,0,1,0);
 assert.equal(group.length,4);assert.equal(Arena.state.melded[1].at(-1).r,'8');
 assert.equal(Arena.state.melded[0].length,0);assert.equal(Arena.state.hands[0].length,0);
});
test('Remik 51: odrzuca cel przekazany niezgodny z wyborem',()=>{
 const own=[c('5','♠'),c('6','♠'),c('7','♠')],opponent=[c('5','♥'),c('6','♥'),c('7','♥')];
 setupLayoff(c('8','♠'),[own]);Arena.state.meldGroups[1]=[opponent];Arena.state.melded[1]=[...opponent];
 Engines.remikSelectTarget(0,0,0);Engines.remikLayoff(0,0,1,0);
 assert.equal(own.length,3);assert.equal(opponent.length,3);assert.equal(Arena.state.hands[0].length,1);
 assert.match(notices.at(-1),/nie zgadza/);
});
test('Remik 51: zachowuje walidację zaznaczonej karty',()=>{
 const group=[c('5','♠'),c('6','♠'),c('7','♠')];setupLayoff(c('8','♠'),[group]);
 Arena.state.hands[0].push(c('9','♠'));
 Engines.remikSelectTarget(0,0,0);Engines.remikLayoff(0,1,0,0);
 assert.equal(group.length,3);assert.equal(Arena.state.hands[0].length,2);
 assert.match(notices.at(-1),/Zaznacz dokładnie jedną kartę/);
});
test('Remik 51: nie pozwala dołożyć karty do niepasującego układu',()=>{
 const group=[c('5','♠'),c('6','♠'),c('7','♠')];setupLayoff(c('K','♥'),[group]);
 Engines.remikSelectTarget(0,0,0);Engines.remikLayoff(0,0,0,0);
 assert.equal(group.length,3);assert.equal(Arena.state.hands[0].length,1);
 assert.match(notices.at(-1),/nie pasuje do wybranego układu/);
});
test('Remik 51: po wyczerpaniu talii odtwarza stos zrzutu poza wierzchnią kartą',()=>{
 Arena.state={turn:0,hasDrawn:[false,false],hands:[[],[]],selected:[[],[]],deck:[],discard:[c('2','♣'),c('3','♦'),c('4','♥')]};
 Engines.remikDraw(0,false);
 assert.equal(Arena.state.hands[0].length,1);assert.equal(Arena.state.hands[0][0].r,'3');
 assert.equal(Arena.state.discard.length,1);assert.equal(Arena.state.discard[0].r,'4');
});

test('Remik 51: sekwens można rozszerzyć powyżej czterech kart, ale grupa ma maksymalnie cztery',()=>{
 assert.equal(Engines.validMeld([c('4','♠'),c('5','♠'),c('6','♠'),c('7','♠'),c('8','♠')]),true);
 assert.equal(Engines.validMeld([c('7','♠'),c('7','♥'),c('7','♦'),c('7','♣'),c('7','♠')]),false);
});

test('Remik 51: rozlicza punkty kart przeciwnika po wyjściu',()=>{
 Arena.state={winner:undefined,hands:[[],[c('K','♠'),c('2','♥')]],roundScores:[0,0]};
 Engines.remikFinish(Arena.state,0);
 assert.equal(Arena.state.roundScores[0],12);
 assert.equal(Arena.state.roundScores[1],-12);
 assert.equal(Arena.state.finalPenalty,12);
});

test('Remik 51: po zakończeniu rozdania blokuje dobieranie i odrzucanie',()=>{
 Arena.state={winner:0,turn:0,hasDrawn:[false,false],hands:[[c('A','♠')],[c('2','♠')]],selected:[[0],[]],deck:[c('3','♠')],discard:[c('4','♥')]};
 Engines.remikDraw(0,false);
 Engines.remikDiscard(0);
 assert.equal(Arena.state.hands[0].length,1);
 assert.equal(Arena.state.deck.length,1);
 assert.equal(Arena.state.discard.length,1);
});

test('Remik 51: po zakończeniu rozdania blokuje wyłożenie i dokładanie',()=>{
 const group=[c('5','♠'),c('6','♠'),c('7','♠')];
 Arena.state={winner:1,turn:0,hasDrawn:[true,false],opened:[true,true],selected:[[0],[]],selectedMeld:[{owner:0,meldIdx:0},null],hands:[[c('8','♠')],[c('2','♥')]],meldGroups:[[group],[]],melded:[[...group],[]]};
 Engines.remikLayoff(0,0,0,0);
 Engines.remikMeld(0);
 assert.equal(group.length,3);
 assert.equal(Arena.state.hands[0].length,1);
});

test('Remik 51: przyjmuje sekwens pięciu kart jako jeden poprawny układ',()=>{
 const cards=[c('5','♠'),c('6','♠'),c('7','♠'),c('8','♠'),c('9','♠')];
 const groups=Engines.partitionMelds(cards);
 assert.ok(groups);
 assert.equal(groups.flat().length,5);
 assert.equal(groups.some(group=>group.length===5),true);
});
test('Remik 51: nie pozwala wyłożyć pustego zaznaczenia',()=>{
 Arena.state={winner:null,turn:0,hasDrawn:[true,false],opened:[true,false],selected:[[],[]],hands:[[c('A','♠')],[]],meldGroups:[[],[]],melded:[[],[]]};
 Engines.remikMeld(0);
 assert.equal(Arena.state.hands[0].length,1);
 assert.deepEqual(Arena.state.meldGroups,[[],[]]);
 assert.match(notices.at(-1),/Zaznacz karty/);
});
test('Remik 51: odrzuca zestaw z nieprawidłową kartą zamiast ignorować ją przy wyłożeniu',()=>{
 Arena.state={winner:null,turn:0,hasDrawn:[true,false],opened:[true,false],selected:[[0,1,2],[]],hands:[[c('5','♠'),null,c('7','♠')],[]],meldGroups:[[],[]],melded:[[],[]]};
 Engines.remikMeld(0);
 assert.equal(Arena.state.meldGroups[0].length,0);
 assert.equal(Arena.state.hands[0].length,3);
 assert.match(notices.at(-1),/nieprawidłową kartę/);
});
