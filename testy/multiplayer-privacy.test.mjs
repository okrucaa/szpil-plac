import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html=fs.readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
function extract(name){
  const re=new RegExp('\\n\\s*(?:function\\s+)?'+name+'\\([^\\n]*\\)\\s*\\{'),m=re.exec(html);
  assert.ok(m,'Brak '+name);
  const start=m.index+m[0].indexOf('{');let depth=0,q=null,esc=false,tmpl=false;
  for(let i=start;i<html.length;i++){
    const c=html[i];
    if(q){if(esc){esc=false;continue;}if(c==='\\\\'){esc=true;continue;}if(c===q){q=null;continue;}continue;}
    if(c==="'"||c==='"'){q=c;continue;}
    if(c==='\x60'){tmpl=!tmpl;continue;}
    if(tmpl)continue;
    if(c==='{')depth++;else if(c==='}'&&--depth===0)return html.slice(m.index+m[0].lastIndexOf(name+'('),i+1);
  }
  throw Error('Nie zamknięto '+name);
}
const sendToSource=extract('sendTo');
const hangmanAlphabet=html.match(/const HANGMAN_ALPHABET = '([^']+)';/)[1];
const maskHangmanWord=new Function('HANGMAN_ALPHABET','return ({'+extract('maskHangmanWord')+'}).maskHangmanWord')(hangmanAlphabet);
const sendTo=new Function('maskHangmanWord','return ({'+sendToSource+'})')(maskHangmanWord).sendTo;
const reconnectSource=[
  extract('clearReconnectTimer'),
  extract('scheduleGuestReconnect')
].join(',');

test('Multiplayer: gość nie otrzymuje ręki gospodarza ani kolejności worka Scrabble',()=>{
  const state={
    hands:[[{r:'A'}],[{r:'B'}]],
    racks:[['A','Ż'],['K']],
    tileBag:['Ź','?','A'],
    cards:[{symbol:'♠',flipped:false,matched:false},{symbol:'♥',flipped:true,matched:false}],
    p1Grid:Array(64).fill(1),
    word:'TAJNE HASŁO',wordLength:0,finished:false,mistakes:0,maxMistakes:7,guessed:[]
  };
  const payload={type:'GAME_STATE',state};
  const conn={open:true,sent:null,send(value){this.sent=value;}};
  sendTo.call({isHost:true},conn,payload);
  assert.deepEqual(conn.sent.state.hands[0],[null]);
  assert.deepEqual(conn.sent.state.hands[1],[{r:'B'}]);
  assert.deepEqual(conn.sent.state.racks[0],[null,null]);
  assert.deepEqual(conn.sent.state.racks[1],['K']);
  assert.deepEqual(conn.sent.state.tileBag,[]);
  assert.equal(conn.sent.state.cards[0].symbol,null);
  assert.equal(conn.sent.state.cards[1].symbol,'♥');
  assert.equal(conn.sent.state.p1Grid.every(x=>x===0),true);
  assert.equal(conn.sent.state.word,null);
  assert.equal(conn.sent.state.wordLength,11);
  assert.equal(conn.sent.state.wordMask,'_____ _____');
  assert.equal(state.racks[0][0],'A');
  assert.equal(state.tileBag.length,3);
});

test('Multiplayer: wysyłka poza rolą gospodarza nie modyfikuje pakietu',()=>{
  const payload={type:'GAME_STATE',state:{racks:[['A'],['B']],tileBag:['C']}};
  const conn={open:true,sent:null,send(value){this.sent=value;}};
  sendTo.call({isHost:false},conn,payload);
  assert.equal(conn.sent,payload);
  assert.deepEqual(payload.state.tileBag,['C']);
});

test('Multiplayer: zamknięte połączenie nie dostaje pakietu',()=>{
  const conn={open:false,send(){throw new Error('Nie wolno wysłać do zamkniętego połączenia');}};
  assert.equal(sendTo.call({isHost:true},conn,{type:'GAME_STATE',state:{}}),undefined);
});

test('Multiplayer: gość planuje ponowne połączenie z tym samym kodem',()=>{
  let delay=null,joined=null;
  const state={isHost:false,roomCode:'ABC23',reconnectTimer:null,setStatus(){},clearReconnectTimer(){},scheduleGuestReconnect:null,joinRoom(code){joined=code;}};
  const methods=new Function('clearTimeout','setTimeout','return ({'+reconnectSource+'})')(
    ()=>{},
    (callback,ms)=>{delay=ms;return {callback,ms};}
  );
  Object.assign(state,methods);
  state.scheduleGuestReconnect();
  assert.equal(delay,3000);
  assert.equal(state.reconnectTimer.ms,3000);
  state.joinRoom=code=>{joined=code;};
  state.reconnectTimer.callback();
  assert.equal(joined,'ABC23');
});


test('Wisielec online: hasło trafia do gościa tylko wtedy, gdy jest ustawiającym',()=>{
  const baseState={
    mode:'duel',setterIndex:0,word:'TAJNE HASŁO',wordLength:11,wordMask:'',
    finished:false,mistakes:1,maxMistakes:7,guessed:['A'],phase:'playing'
  };
  const host={open:true,sent:null,send(value){this.sent=value;}};
  sendTo.call({isHost:true},host,{type:'GAME_STATE',state:baseState});
  assert.equal(host.sent.state.word,null,'Zgadujący nie może dostać odpowiedzi');
  assert.equal(host.sent.state.wordLength,11);
  assert.equal(host.sent.state.wordMask,'_A___ _A___');
  assert.equal(baseState.word,'TAJNE HASŁO','Filtrowanie nie może zmieniać stanu gospodarza');

  const guestSetter={open:true,sent:null,send(value){this.sent=value;}};
  sendTo.call({isHost:true},guestSetter,{type:'GAME_STATE',state:{...baseState,setterIndex:1}});
  assert.equal(guestSetter.sent.state.word,'TAJNE HASŁO','Ustawiający musi znać swoje hasło');
});

test('Wisielec online: hasło jest ujawniane zgadującemu dopiero po zakończeniu rundy',()=>{
  const conn={open:true,sent:null,send(value){this.sent=value;}};
  const state={mode:'duel',setterIndex:0,word:'TAJNE',wordLength:5,wordMask:'TAJNE',finished:true,mistakes:7,maxMistakes:7,guessed:[],phase:'result'};
  sendTo.call({isHost:true},conn,{type:'GAME_STATE',state});
  assert.equal(conn.sent.state.word,'TAJNE');
});
