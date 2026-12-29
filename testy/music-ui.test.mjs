import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html=fs.readFileSync(new URL('../site/index.html',import.meta.url),'utf8');

test('Panel muzyczny ma osobny przycisk otwierania i dostępny stan rozwinięcia',()=>{
  assert.match(html,/id="music-launch"[^>]*aria-controls="music-panel"[^>]*aria-expanded="false"/);
  assert.match(html,/id="music-panel" aria-label="Odtwarzacz muzyki"/);
  assert.match(html,/setAttribute\('aria-expanded',String\(!!show\)\)/);
});

test('Panel zachowuje dotychczasowe elementy i identyfikatory odtwarzacza',()=>{
  for(const id of ['music-audio','music-now','music-visualizer','music-volume','music-volume-value','music-queue','music-queue-count','music-turn-info','music-pass','music-results','music-suggestions','youtube-url','youtube-embed','music-admin','music-limit','music-youtube','music-query']) {
    assert.ok(html.includes('id="'+id+'"'),'Brak elementu '+id);
  }
  assert.match(html,/Music\.search\(document\.getElementById\('music-query'\)\.value\)/);
  assert.match(html,/Music\.playYoutube\(\)/);
});

test('Odkrywanie muzyki i YouTube są uporządkowane w zwijanych sekcjach',()=>{
  assert.match(html,/<details class="music-discovery" open>/);
  assert.match(html,/<summary><span>Znajdź muzykę<\/span>/);
  assert.match(html,/<summary><span>Podobne nagrania<\/span>/);
  assert.match(html,/<summary><span>Dodaj z YouTube<\/span>/);
});

test('Nowy panel ma osobne reguły mobilne i widoczne stany klawiatury',()=>{
  assert.match(html,/@media\(max-width:650px\)\s*\{\s*\.music-panel \{ position:fixed/);
  assert.match(html,/\.music-panel button:focus-visible/);
});


test('Radio ma ulubione, historię i zapisywanie biblioteki lokalnie',()=>{
  for(const id of ['music-favorites','music-history','music-favorites-count','music-history-count']) assert.ok(html.includes('id="'+id+'"'));
  assert.match(html,/szpil_music_library/);
  assert.match(html,/toggleFavorite\(item\)/);
  assert.match(html,/rememberPlayed\(item\)/);
});

test('Kolejka obsługuje zmianę kolejności, a odtwarzanie ma tryby losowy i powtarzania',()=>{
  assert.match(html,/moveQueueItem\(index,direction\)/);
  assert.match(html,/toggleShuffle\(\)/);
  assert.match(html,/setRepeat\(v\)/);
  assert.match(html,/this\.repeat==='one'/);
  assert.match(html,/this\.repeat==='all'/);
});

test('Radio ma miniodtwarzacz i wyłącznik czasowy bez korektora',()=>{
  for(const id of ['music-mini','music-mini-title','music-mini-play','music-sleep']) assert.ok(html.includes('id="'+id+'"'));
  assert.match(html,/setSleepTimer\(minutes\)/);
  assert.doesNotMatch(html,/equalizer|korektor dźwięku/i);
});
