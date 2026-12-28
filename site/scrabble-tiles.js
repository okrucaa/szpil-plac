/* Polski zestaw płytek Scrabble: 98 liter + 2 blanki. */
(function (root) {
  'use strict';
  let dictionary = null;
  const DISTRIBUTION = Object.freeze({
    'A':9,'Ą':1,'B':2,'C':3,'Ć':1,'D':3,'E':7,'Ę':1,'F':1,'G':2,'H':2,
    'I':8,'J':2,'K':3,'L':3,'Ł':2,'M':3,'N':5,'Ń':1,'O':6,'Ó':1,'P':3,
    'R':4,'S':4,'Ś':1,'T':3,'U':2,'W':4,'Y':4,'Z':5,'Ź':1,'Ż':1,'?':2
  });
  const VALUES = Object.freeze({
    'A':1,'Ą':5,'B':3,'C':2,'Ć':6,'D':2,'E':1,'Ę':5,'F':5,'G':3,'H':3,
    'I':1,'J':3,'K':2,'L':2,'Ł':3,'M':2,'N':1,'Ń':7,'O':1,'Ó':5,'P':2,
    'R':1,'S':1,'Ś':5,'T':2,'U':3,'W':1,'Y':2,'Z':1,'Ź':9,'Ż':5
  });
  const PREMIUMS = Object.freeze((() => {
    const map = {};
    const put = (type, cells) => cells.forEach(([r,c]) => { map[r*15+c] = type; });
    put('tw', [[0,0],[0,7],[0,14],[7,0],[7,14],[14,0],[14,7],[14,14]]);
    put('dw', [[1,1],[2,2],[3,3],[4,4],[7,7],[10,10],[11,11],[12,12],[13,13],[1,13],[2,12],[3,11],[4,10],[10,4],[11,3],[12,2],[13,1]]);
    put('tl', [[1,5],[1,9],[5,1],[5,5],[5,9],[5,13],[9,1],[9,5],[9,9],[9,13],[13,5],[13,9]]);
    put('dl', [[0,3],[0,11],[2,6],[2,8],[3,0],[3,7],[3,14],[6,2],[6,6],[6,8],[6,12],[7,3],[7,11],[8,2],[8,6],[8,8],[8,12],[11,0],[11,7],[11,14],[12,6],[12,8],[14,3],[14,11]]);
    return map;
  })());
  function createBag(random) {
    const rng = typeof random === 'function' ? random : Math.random;
    const bag = [];
    for (const [letter, count] of Object.entries(DISTRIBUTION)) for (let i=0;i<count;i++) bag.push(letter);
    for (let i=bag.length-1;i>0;i--) { const j=Math.floor(rng()*(i+1)); [bag[i],bag[j]]=[bag[j],bag[i]]; }
    return bag;
  }
  function draw(bag,count) {
    if(!Array.isArray(bag)) throw new TypeError('Worek płytek musi być tablicą.');
    const amount=Math.max(0,Math.min(bag.length,Math.floor(Number(count)||0)));
    return bag.splice(0,amount);
  }
  function premiumAt(index) { return PREMIUMS[index] || null; }
  function collectWords(board,placements) {
    if(!Array.isArray(board)||!Array.isArray(placements)) throw new TypeError('Nieprawidłowe dane planszy.');
    const size=Math.sqrt(board.length); if(!Number.isInteger(size)) throw new TypeError('Plansza musi być kwadratowa.');
    const words=new Map();
    for(const placement of placements) {
      const row=Math.floor(placement.cellIdx/size),col=placement.cellIdx%size;
      for(const [dx,dy,axis] of [[1,0,'H'],[0,1,'V']]) {
        let r=row,c=col;
        while(r-dy>=0&&c-dx>=0&&r-dy<size&&c-dx<size&&board[(r-dy)*size+c-dx]) {r-=dy;c-=dx;}
        const indices=[];let rr=r,cc=c;
        while(rr>=0&&cc>=0&&rr<size&&cc<size&&board[rr*size+cc]) {indices.push(rr*size+cc);rr+=dy;cc+=dx;}
        if(indices.length>1) {
          const key=axis+':'+indices[0]+':'+indices[indices.length-1];
          words.set(key,{axis,indices,word:indices.map(i=>board[i]).join('')});
        }
      }
    }
    return [...words.values()];
  }
  function scoreMove(board,placements,blankCells) {
    const words=collectWords(board,placements),newCells=new Set(placements.map(p=>p.cellIdx)),blanks=new Set(Array.isArray(blankCells)?blankCells:[]);
    return words.reduce((total,word)=>{
      let sum=0,multiplier=1;
      for(const index of word.indices) {
        let value=blanks.has(index)?0:(VALUES[board[index]]||0);
        if(newCells.has(index)) {
          const premium=PREMIUMS[index];
          if(premium==='dl') value*=2;
          else if(premium==='tl') value*=3;
          else if(premium==='dw') multiplier*=2;
          else if(premium==='tw') multiplier*=3;
        }
        sum+=value;
      }
      return total+sum*multiplier;
    },0);
  }
  function normalizeDictionaryWord(word) {
    return String(word||'').normalize('NFC').toUpperCase().replace(/[^A-ZĄĆĘŁŃÓŚŹŻ]/g,'');
  }
  function loadDictionaryData(data) {
    if(!data||typeof data!== 'object') throw new TypeError('Nieprawidłowy format słownika.');
    const license=data.license;
    if(!license||typeof license.name!== 'string'||typeof license.url!== 'string'||!license.name.trim()||!/^https?:\/\//i.test(license.url)) throw new TypeError('Słownik musi zawierać nazwę i URL licencji.');
    if(!Array.isArray(data.words)||!data.words.length) throw new TypeError('Słownik nie zawiera listy słów.');
    const words=new Set();
    for(const item of data.words){const word=normalizeDictionaryWord(item);if(word.length>=2&&word.length<=15)words.add(word);}
    if(!words.size) throw new TypeError('Słownik nie zawiera poprawnych słów.');
    dictionary=Object.freeze({license:Object.freeze({name:license.name.trim(),url:license.url.trim()}),words:Object.freeze([...words])});
    return dictionaryStatus();
  }
  function clearDictionary() {
    dictionary=null;
    return dictionaryStatus();
  }
  function dictionaryStatus() {
    return dictionary?{active:true,wordCount:dictionary.words.length,license:dictionary.license}:{active:false,wordCount:0,license:null};
  }
  function validateDictionaryWords(words) {
    if(!dictionary)return {active:false,invalid:[],valid:[]};
    const set=new Set(dictionary.words);
    const normalized=(Array.isArray(words)?words:[]).map(normalizeDictionaryWord);
    const invalid=normalized.filter(word=>word.length>=2&&!set.has(word));
    const valid=normalized.filter(word=>word.length>=2&&set.has(word));
    return {active:true,invalid,valid};
  }
  root.ScrabbleTiles = Object.freeze({ DISTRIBUTION, VALUES, PREMIUMS, createBag, draw, premiumAt, collectWords, scoreMove, loadDictionaryData, clearDictionary, dictionaryStatus, validateDictionaryWords, normalizeDictionaryWord });
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ScrabbleTiles;
})(typeof globalThis !== 'undefined' ? globalThis : this);
