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
const source=['cardPlay','cardDraw','scrabblePlace','scrabbleEndTurn'].map(extract).join(',');
const notices=[];const Arena={currentGameId:'makao',state:{},sync(){},render(){}};
const App={toast(x){notices.push(x)},recordMatch(){}};
const Net={roomCode:false,isHost:true,requestGameAction(){}};
const shuffleInPlace=a=>a;
function engine(){return new Function('Arena','App','Net','shuffleInPlace','ScrabbleTiles','return ({request(){return false},'+source+'})')(Arena,App,Net,shuffleInPlace,ScrabbleTiles)}
function reset(){notices.length=0;Arena.currentGameId='makao';Arena.state={turn:0,hands:[[{r:'2',s:'♠'},{r:'7',s:'♥'},{r:'Q',s:'♦'},{r:'J',s:'♣'}],[{r:'9',s:'♣'}]],discard:[{r:'5',s:'♠'}],deck:[{r:'A',s:'♥'},{r:'K',s:'♣'},{r:'3',s:'♦'}],pendingDraw:0};}
test('Makao: niepasująca karta jest blokowana, dama może wejść na dowolną',()=>{reset();const e=engine();e.cardPlay(0,1);assert.equal(Arena.state.hands[0].length,4);assert.match(notices.at(-1),/pasować/);e.cardPlay(0,2);assert.equal(Arena.state.discard.at(-1).r,'Q');assert.equal(Arena.state.turn,1);});
test('Makao: dwójki i trójki kumulują karę, zwykła karta jej nie przebija',()=>{reset();const e=engine();e.cardPlay(0,0);assert.equal(Arena.state.pendingDraw,2);Arena.state.turn=0;Arena.state.hands[0].push({r:'3',s:'♥'});e.cardPlay(0,3);assert.equal(Arena.state.pendingDraw,5);Arena.state.hands[0].push({r:'8',s:'♠'});Arena.state.turn=0;e.cardPlay(0,3);assert.equal(Arena.state.pendingDraw,5);assert.match(notices.at(-1),/dwójkę lub trójkę/);});
test('Makao: dobranie pobiera całą karę i oddaje kolejkę',()=>{reset();const e=engine();Arena.state.pendingDraw=5;e.cardDraw(0);assert.equal(Arena.state.hands[0].length,7);assert.equal(Arena.state.pendingDraw,0);assert.equal(Arena.state.turn,1);});
test('Makao: walet zachowuje kolejkę, dama przekazuje ją przeciwnikowi',()=>{reset();const e=engine();e.cardPlay(0,3);assert.equal(Arena.state.turn,0);reset();engine().cardPlay(0,2);assert.equal(Arena.state.turn,1);});
test('Scrabble: pierwsza płytka wymaga środka, kolejne sąsiadują z planszą',()=>{Arena.currentGameId='scrabble';Arena.state={turn:0,selectedTile:0,racks:[['A'],['B']],board:Array(225).fill(''),turnPlacements:[],scores:[0,0]};const e=engine();e.scrabblePlace(0,111);assert.equal(Arena.state.turnPlacements.length,0);e.scrabblePlace(0,112);assert.equal(Arena.state.board[112],'A');Arena.state.selectedTile=0;Arena.state.racks[0]=['B'];e.scrabblePlace(0,0);assert.equal(Arena.state.board[0],'');});
test('Scrabble: płytki w jednej turze muszą tworzyć ciągłą linię',()=>{Arena.currentGameId='scrabble';Arena.state={turn:0,selectedTile:null,racks:[[],[]],board:Array(225).fill(''),turnPlacements:[{cellIdx:111,letter:'A'},{cellIdx:113,letter:'B'}],scores:[0,0]};Arena.state.board[111]='A';Arena.state.board[113]='B';engine().scrabbleEndTurn(0);assert.equal(Arena.state.turnPlacements.length,0);assert.equal(Arena.state.board[111],'');assert.equal(Arena.state.board[113],'');assert.equal(Arena.state.racks[0].length,2);});
test('Scrabble: obecny wynik to suma nowych liter i stały bonus 5 za środek',()=>{Arena.currentGameId='scrabble';Arena.state={turn:0,selectedTile:null,racks:[[],[]],board:Array(225).fill(''),turnPlacements:[{cellIdx:112,letter:'A'},{cellIdx:113,letter:'Ż'}],scores:[0,0]};Arena.state.board[112]='A';Arena.state.board[113]='Ż';engine().scrabbleEndTurn(0);assert.equal(Arena.state.scores[0],12);assert.equal(Arena.state.turn,1);});
