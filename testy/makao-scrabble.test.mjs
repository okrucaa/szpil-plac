import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html=fs.readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const tileSource=fs.readFileSync(new URL('../site/scrabble-tiles.js',import.meta.url),'utf8');
const tileContext={Math,Object,Array,Number,TypeError};
vm.runInNewContext(tileSource,tileContext);
const ScrabbleTiles=tileContext.ScrabbleTiles;
function extract(name){
 const re=new RegExp('\\n\\s*'+name+'\\([^\\n]*\\)\\s*\\{'),m=re.exec(html);assert.ok(m,'Brak '+name);
 const start=m.index+m[0].indexOf('{');let depth=0,q=null,esc=false,tmpl=false;
 for(let i=start;i<html.length;i++){const c=html[i];if(q){if(esc){esc=false;continue}if(c==='\\\\'){esc=true;continue}if(c==="'"||c==='"'){if(c===q)q=null;continue}continue}if(c==="'"||c==='"'){q=c;continue}if(c==='`'){tmpl=!tmpl;continue}if(tmpl)continue;if(c==='{')depth++;else if(c==='}'&&--depth===0)return html.slice(m.index,i+1);}
 throw Error('Nie zamknięto '+name);
}
const source=['cardPlay','cardDraw','makaoDeclare','makaoApplyMissedDeclaration','scrabblePlace','scrabbleEndTurn','scrabblePass','scrabbleUndoTurn','scrabbleExchangeAll','scrabbleExchange','scrabbleSetExchangeMode','scrabbleToggleExchange','scrabbleFinish','hangmanHint','applyRemoteAction'].map(extract).join(',');
const notices=[];const Arena={currentGameId:'makao',state:{},sync(){},render(){}};
const App={toast(x){notices.push(x)},recordMatch(){}};
const Net={roomCode:false,isHost:true,connections:[],requestGameAction(){}};
const shuffleInPlace=a=>a;
function engine(shuffler=shuffleInPlace){return new Function('Arena','App','Net','shuffleInPlace','ScrabbleTiles','return ({request(){return false},'+source+'})')(Arena,App,Net,shuffler,ScrabbleTiles)}
function reset(){notices.length=0;Arena.currentGameId='makao';Arena.state={turn:0,hands:[[{r:'2',s:'♠'},{r:'7',s:'♥'},{r:'Q',s:'♦'},{r:'J',s:'♣'}],[{r:'9',s:'♣'}]],discard:[{r:'5',s:'♠'}],deck:[{r:'A',s:'♥'},{r:'K',s:'♣'},{r:'3',s:'♦'}],pendingDraw:0,makaoPending:[false,false],makaoDeclared:[false,false]};}
test('Makao: niepasująca karta jest blokowana, dama może wejść na dowolną',()=>{reset();const e=engine();e.cardPlay(0,1);assert.equal(Arena.state.hands[0].length,4);assert.match(notices.at(-1),/pasować/);e.cardPlay(0,2);assert.equal(Arena.state.discard.at(-1).r,'Q');assert.equal(Arena.state.turn,1);});
test('Makao: dwójki i trójki kumulują karę, zwykła karta jej nie przebija',()=>{reset();const e=engine();e.cardPlay(0,0);assert.equal(Arena.state.pendingDraw,2);Arena.state.turn=0;Arena.state.hands[0].push({r:'3',s:'♥'});e.cardPlay(0,3);assert.equal(Arena.state.pendingDraw,5);Arena.state.hands[0].push({r:'8',s:'♠'});Arena.state.turn=0;e.cardPlay(0,3);assert.equal(Arena.state.pendingDraw,5);assert.match(notices.at(-1),/dwójkę lub trójkę/);});
test('Makao: dobranie pobiera całą karę i oddaje kolejkę',()=>{reset();const e=engine();Arena.state.pendingDraw=5;e.cardDraw(0);assert.equal(Arena.state.hands[0].length,7);assert.equal(Arena.state.pendingDraw,0);assert.equal(Arena.state.turn,1);});
test('Makao: walet zachowuje kolejkę, dama przekazuje ją przeciwnikowi',()=>{reset();const e=engine();e.cardPlay(0,3);assert.equal(Arena.state.turn,0);reset();engine().cardPlay(0,2);assert.equal(Arena.state.turn,1);});
test('Scrabble: pierwsza płytka wymaga środka, kolejne sąsiadują z planszą',()=>{Arena.currentGameId='scrabble';Arena.state={turn:0,selectedTile:0,racks:[['A'],['B']],board:Array(225).fill(''),turnPlacements:[],scores:[0,0]};const e=engine();e.scrabblePlace(0,111);assert.equal(Arena.state.turnPlacements.length,0);e.scrabblePlace(0,112);assert.equal(Arena.state.board[112],'A');Arena.state.selectedTile=0;Arena.state.racks[0]=['B'];e.scrabblePlace(0,0);assert.equal(Arena.state.board[0],'');});
test('Scrabble: płytki w jednej turze muszą tworzyć ciągłą linię',()=>{Arena.currentGameId='scrabble';Arena.state={turn:0,selectedTile:null,racks:[[],[]],board:Array(225).fill(''),turnPlacements:[{cellIdx:111,letter:'A'},{cellIdx:113,letter:'B'}],scores:[0,0]};Arena.state.board[111]='A';Arena.state.board[113]='B';engine().scrabbleEndTurn(0);assert.equal(Arena.state.turnPlacements.length,0);assert.equal(Arena.state.board[111],'');assert.equal(Arena.state.board[113],'');assert.equal(Arena.state.racks[0].length,2);});
test('Scrabble: pierwsze słowo korzysta z premii podwójnego słowa na środku',()=>{Arena.currentGameId='scrabble';Arena.state={turn:0,selectedTile:null,racks:[[],[]],board:Array(225).fill(''),turnPlacements:[{cellIdx:112,letter:'A'},{cellIdx:113,letter:'Ż'}],scores:[0,0],tileBag:[]};Arena.state.board[112]='A';Arena.state.board[113]='Ż';engine().scrabbleEndTurn(0);assert.equal(Arena.state.scores[0],12);assert.equal(Arena.state.turn,1);});
test('Scrabble: wyłożenie siedmiu płytek dodaje premię 50 punktów',()=>{Arena.currentGameId='scrabble';const placements=Array.from({length:7},(_,offset)=>({cellIdx:109+offset,letter:'A'}));Arena.state={turn:0,selectedTile:null,racks:[[],[]],board:Array(225).fill(''),turnPlacements:placements,scores:[0,0],tileBag:[]};for(const p of placements)Arena.state.board[p.cellIdx]=p.letter;engine().scrabbleEndTurn(0);assert.equal(Arena.state.scores[0],64);assert.equal(Arena.state.turn,1);});

test('Scrabble: cofnięcie ruchu przywraca litery i usuwa blanki z planszy',()=>{
 Arena.currentGameId='scrabble';
 Arena.state={turn:0,gameOver:false,selectedTile:null,racks:[[],[]],board:Array(225).fill(''),turnPlacements:[{cellIdx:112,letter:'A',originalTile:'A',isBlank:false},{cellIdx:113,letter:'Ż',originalTile:'?',isBlank:true}],blankCells:[113],scores:[0,0]};
 Arena.state.board[112]='A';Arena.state.board[113]='Ż';
 engine().scrabbleUndoTurn(0);
 assert.equal(Arena.state.board[112],'');assert.equal(Arena.state.board[113],'');
 assert.deepEqual(Arena.state.racks[0],['A','?']);assert.deepEqual(Arena.state.blankCells,[]);
 assert.equal(Arena.state.turnPlacements.length,0);
});
test('Scrabble: pasowanie kończy partię po sześciu kolejnych turach bez punktów',()=>{
 Arena.currentGameId='scrabble';
 Arena.state={turn:0,gameOver:false,scorelessTurns:0,racks:[['A'],['Ż']],board:Array(225).fill(''),turnPlacements:[],scores:[20,18]};
 const e=engine();for(let i=0;i<6;i++)e.scrabblePass(i%2);
 assert.equal(Arena.state.gameOver,true);assert.match(Arena.state.finalReason,/sześć/);
 assert.equal(Arena.state.scores[0],19);assert.equal(Arena.state.scores[1],13);
});
test('Scrabble: wymiana całej podstawki dobiera przed zwrotem starych płytek',()=>{
 Arena.currentGameId='scrabble';
 const bag=['K','O','T','A','R','S','E','Z'];
 Arena.state={turn:0,gameOver:false,scorelessTurns:0,racks:[['A','B','C'],['D']],tileBag:bag,turnPlacements:[],selectedTile:null,board:Array(225).fill(''),scores:[0,0]};
 engine().scrabbleExchangeAll(0);
 assert.deepEqual(Arena.state.racks[0],['K','O','T']);
 assert.equal(Arena.state.tileBag.length,8);
 assert.equal(Arena.state.scorelessTurns,1);assert.equal(Arena.state.turn,1);
});
test('Scrabble: wymiana wybiera dowolne płytki, zwraca je, miesza worek i dobiera dokładnie tyle samo',()=>{
 Arena.currentGameId='scrabble';
 Arena.state={turn:0,gameOver:false,scorelessTurns:0,racks:[['A','B','C','D'],['E']],tileBag:['K','O','T','R'],turnPlacements:[],selectedTile:2,exchangeSelection:[1,3],exchangeMode:true,board:Array(225).fill(''),scores:[0,0]};
 let shuffledBag;
 engine(bag=>{shuffledBag=bag.slice();bag.reverse();return bag}).scrabbleExchange(0);
 assert.deepEqual(shuffledBag,['K','O','T','R','B','D']);
 assert.deepEqual(Arena.state.racks[0],['A','C','D','B']);
 assert.deepEqual(Arena.state.tileBag,['R','T','O','K']);
 assert.equal(Arena.state.selectedTile,null);
 assert.deepEqual(Arena.state.exchangeSelection,[]);
 assert.equal(Arena.state.exchangeMode,false);
 assert.equal(Arena.state.turn,1);
});
test('Scrabble: wymiana bez zaznaczenia jest odrzucana',()=>{
 Arena.currentGameId='scrabble';
 Arena.state={turn:0,gameOver:false,racks:[['A','B'],['C']],tileBag:['D'],turnPlacements:[],exchangeSelection:[],board:Array(225).fill(''),scores:[0,0]};
 engine().scrabbleExchange(0);
 assert.deepEqual(Arena.state.racks[0],['A','B']);
 assert.deepEqual(Arena.state.tileBag,['D']);
 assert.match(notices.at(-1),/co najmniej jedną/);
});
test('Scrabble: wymiana większa od worka jest odrzucana bez zmiany stanu',()=>{
 Arena.currentGameId='scrabble';
 Arena.state={turn:0,gameOver:false,racks:[['A','B','C'],['D']],tileBag:['E'],turnPlacements:[],board:Array(225).fill(''),scores:[0,0]};
 engine().scrabbleExchange(0,[0,2]);
 assert.deepEqual(Arena.state.racks[0],['A','B','C']);
 assert.deepEqual(Arena.state.tileBag,['E']);
 assert.equal(Arena.state.turn,0);
 assert.match(notices.at(-1),/co najmniej tyle/);
});
test('Scrabble: zaznaczenie do wymiany można odznaczyć bez zmiany płytki do planszy',()=>{
 Arena.currentGameId='scrabble';
 Arena.state={turn:0,gameOver:false,racks:[['A','B','C'],['D']],tileBag:[],turnPlacements:[],selectedTile:1,exchangeSelection:[],exchangeMode:true,board:Array(225).fill(''),scores:[0,0]};
 const e=engine();e.scrabbleToggleExchange(0);e.scrabbleToggleExchange(2);e.scrabbleToggleExchange(0);
 assert.deepEqual(Arena.state.exchangeSelection,[2]);
 assert.equal(Arena.state.selectedTile,1);
});
test('Scrabble: akcja multiplayer mapuje zaznaczone indeksy do wymiany gościa',()=>{
 Arena.currentGameId='scrabble';Net.isHost=true;Net.connections=[{peer:'guest',open:true}];
 const e=engine();let received;e.scrabbleExchange=(playerIdx,indices,actorIdx)=>{received={playerIdx,indices,actorIdx}};
 e.applyRemoteAction('guest','scrabbleExchange',{tileIndices:[1,4]});
 assert.deepEqual(received,{playerIdx:1,indices:[1,4],actorIdx:1});
 Net.connections=[];
});
test('Scrabble: wyjście z pustym workiem rozlicza pozostałe płytki przeciwnika',()=>{
 Arena.currentGameId='scrabble';
 Arena.state={turn:0,gameOver:false,racks:[[],['A','Ż']],tileBag:[],turnPlacements:[],board:Array(225).fill(''),scores:[10,20]};
 engine().scrabbleFinish(Arena.state,'wyczerpano płytki',0);
 assert.equal(Arena.state.gameOver,true);assert.equal(Arena.state.scores[0],16);assert.equal(Arena.state.scores[1],14);
});

test('Makao: po wyczerpaniu talii odtwarza ją ze stosu odrzuconych poza wierzchnią kartą',()=>{
 reset();Arena.state.deck=[];Arena.state.discard=[{r:'2',s:'♠'},{r:'3',s:'♦'},{r:'5',s:'♥'}];
 engine().cardDraw(0);
 assert.equal(Arena.state.hands[0].at(-1).r,'3');
 assert.equal(Arena.state.discard.length,1);assert.equal(Arena.state.discard[0].r,'5');
});
test('Makao: zagranie ostatniej karty kończy partię',()=>{
 reset();Arena.state.hands[0]=[{r:'8',s:'♠'},{r:'7',s:'♠'}];Arena.state.discard=[{r:'5',s:'♠'}];
 const e=engine();e.cardPlay(0,0);
 assert.equal(Arena.state.makaoPending[0],true);assert.equal(Arena.state.winner,undefined);
 e.makaoDeclare(0);
 Arena.state.turn=0;e.cardPlay(0,0);
 assert.equal(Arena.state.winner,0);assert.equal(Arena.state.hands[0].length,0);
});

test('Makao: zagranie ostatniej karty bez deklaracji jest blokowane',()=>{
 reset();Arena.state.hands[0]=[{r:'8',s:'♠'},{r:'7',s:'♠'}];Arena.state.discard=[{r:'5',s:'♠'}];
 const e=engine();e.cardPlay(0,0);Arena.state.turn=0;
 e.cardPlay(0,0);
 assert.equal(Arena.state.hands[0].length,1);assert.equal(Arena.state.winner,undefined);
 assert.match(notices.at(-1),/deklaruj Makao/);
});
test('Makao: brak deklaracji przed ruchem przeciwnika daje karę dwóch kart',()=>{
 reset();Arena.state.hands[0]=[{r:'8',s:'♠'},{r:'7',s:'♠'}];Arena.state.discard=[{r:'5',s:'♠'}];
 const e=engine();e.cardPlay(0,0);assert.equal(Arena.state.turn,1);
 Arena.state.turn=1;e.cardDraw(1);
 assert.equal(Arena.state.hands[0].length,3);assert.equal(Arena.state.makaoPending[0],false);
 assert.match(notices.at(-1),/kara 2 karty/);
});

test('Makao: akcja multiplayer mapuje deklarację gościa do gracza 1',()=>{
 Arena.currentGameId='makao';Net.isHost=true;Net.connections=[{peer:'guest',open:true}];
 const e=engine();let received;
 e.makaoDeclare=(playerIdx,actorIdx)=>{received={playerIdx,actorIdx}};
 e.applyRemoteAction('guest','makaoDeclare',{});
 assert.deepEqual(received,{playerIdx:1,actorIdx:1});
 Net.connections=[];
});

test('Wisielec: akcja multiplayer przekazuje podpowiedź gościa do gospodarza',()=>{
 Arena.currentGameId='wisielec';Net.isHost=true;Net.connections=[{peer:'guest',open:true}];
 const e=engine();let received;
 e.hangmanHint=actorIdx=>{received=actorIdx};
 e.applyRemoteAction('guest','hangmanHint',{});
 assert.equal(received,1);
 Net.connections=[];
});
