import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html=fs.readFileSync(new URL('../site/index.html',import.meta.url),'utf8');
const expected=['scrabble','makao','remik','statki','wisielec','ttt','memory','golf','tower','musicbingo'];

function extractCatalog(){
  const marker='const GAMES_CATALOG = ';
  const start=html.indexOf(marker);
  assert.notEqual(start,-1,'Brak katalogu gier');
  const open=html.indexOf('[',start);
  let depth=0,q=null,esc=false;
  for(let i=open;i<html.length;i++){
    const c=html[i];
    if(q){if(esc){esc=false;continue;}if(c==='\\\\'){esc=true;continue;}if(c===q){q=null;continue;}continue;}
    if(c==="'"||c==='"'){q=c;continue;}
    if(c==='[')depth++;
    else if(c===']'&&--depth===0)return html.slice(open,i+1);
  }
  throw new Error('Nie zamknięto katalogu gier');
}
const catalog=new Function('return ('+extractCatalog()+')')();

test('Katalog zawiera dokładnie 10 wymaganych gier bez powtórzonych identyfikatorów',()=>{
  assert.equal(catalog.length,10);
  assert.deepEqual(catalog.map(game=>game.id),expected);
  assert.equal(new Set(catalog.map(game=>game.id)).size,10);
});

test('Każda gra ma nazwę, opis i zasady',()=>{
  for(const game of catalog){
    assert.ok(game.name && game.name.trim(),game.id+' bez nazwy');
    assert.ok(game.desc && game.desc.trim(),game.id+' bez opisu');
    assert.ok(game.rules && game.rules.trim(),game.id+' bez zasad');
  }
});

test('Każda gra ma opublikowaną grafikę WebP używaną przez katalog',()=>{
  for(const id of expected){
    const path=new URL('../site/assets/games/'+id+'.webp',import.meta.url);
    assert.equal(fs.existsSync(path),true,'Brak grafiki WebP dla '+id);
  }
  assert.match(html,/assets\/games\/' \+ safeId \+ '\.webp/);
});

test('Kafelki WebP nie zawierają już nieużywanych reguł ilustracji SVG',()=>{
  assert.doesNotMatch(html,/\.game-cover svg|\.game-card:hover \.game-cover svg/);
  assert.doesNotMatch(html,/\.game-card > div:first-child/);
});

test('Układ tabletowy ma jedną końcową regułę responsywną',()=>{
  assert.equal(html.split('@media(max-width:900px)').length-1,1,'Powinna istnieć jedna reguła dla szerokości 900 px');
  assert.ok(html.includes('@media(max-width:900px) { .games-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px; } .game-cover { aspect-ratio:16/7.8; min-height:165px; } }'));
});

test('Grafiki kafelków ładują się bez przewijania całej strony',()=>{
  assert.match(html,/loading="eager" decoding="async" fetchpriority="low"/);
});

test('Każda gra ma własną grafikę SVG jako ścieżkę zapasową',()=>{
  for(const id of expected){
    const path=new URL('../site/assets/games/'+id+'.svg',import.meta.url);
    assert.equal(fs.existsSync(path),true,'Brak grafiki dla '+id);
  }
});

test('Nazwy gier w katalogu są po polsku i nie pokazują nazw roboczych',()=>{
  const names=catalog.map(game=>game.name);
  assert.deepEqual(names,['Scrabble','Makao','Remik 51','Statki','Wisielec','Kółko i Krzyżyk','Pamięć','Minigolf','Icy Tower','Bingo muzyczne']);
  assert.ok(!names.includes('Memory'));
  assert.ok(!names.includes('Bitwa Morska'));
  assert.ok(names.includes('Scrabble'));
  assert.ok(names.includes('Icy Tower'));
  assert.ok(!names.includes('Memory'));
  assert.ok(!names.includes('Bitwa Morska'));
  assert.ok(!names.includes('Golf Party'));
});
test('Kafelki mają własną grafikę, opisy i wyraźny przycisk rozpoczęcia',()=>{
  assert.match(html,/class="game-cover game-cover-\'\+g\.id/);
  assert.match(html,/class="game-art"/);
  assert.match(html,/Zagraj teraz/);
  assert.match(html,/Kafelki gier — odświeżona, wyrazista oprawa/);
});

test('Treść kafelków rozciąga się, a opisy wyrównują stopki w obrębie wiersza',()=>{
  assert.match(html,/\.game-card-content \{ position:relative; display:flex; flex:1; flex-direction:column; padding:0 24px 20px; \}/);
  assert.match(html,/\.game-desc \{ flex:1; color:#aebbd0; font-size:13px; line-height:1\.68; min-height:44px; \}/);
});
