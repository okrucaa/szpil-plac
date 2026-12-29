import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const root=path.resolve('site');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');

test('HTML: wszystkie skrypty osadzone mają poprawną składnię JavaScript',()=>{
  const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length>0,'Nie znaleziono skryptów');
  let checked=0;
  for(const [,attrs,body] of scripts){
    if(/\bsrc\s*=/.test(attrs)||!body.trim())continue;
    new vm.Script(body,{filename:'site/index.html:inline-script-'+(++checked)});
  }
  assert.ok(checked>0,'Nie sprawdzono żadnego skryptu osadzonego');
});

test('JavaScript: moduł płytek i Service Worker mają poprawną składnię',()=>{
  new vm.Script(fs.readFileSync(path.join(root,'scrabble-tiles.js'),'utf8'),{filename:'scrabble-tiles.js'});
  new vm.Script(fs.readFileSync(path.join(root,'sw.js'),'utf8'),{filename:'sw.js'});
});

test('PWA: manifest jest poprawnym JSON-em i ma podstawowe pola',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
  assert.ok(manifest.name||manifest.short_name);
  assert.ok(manifest.start_url);
  assert.ok(manifest.display);
});

test('PWA: Service Worker obsługuje aktualizację i przechowuje nowe zasoby',()=>{
  const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  assert.match(sw,/SKIP_WAITING/);
  assert.match(sw,/szpilplac-shell-v14/);
  assert.match(sw,/network = fetch/);
  assert.doesNotMatch(sw,/if \(cached\) return cached/);
});

test('PWA: interfejs obsługuje zdarzenie instalacji i zakończenie instalacji',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/beforeinstallprompt/);
  assert.match(html,/appinstalled/);
  assert.match(html,/Zainstaluj Szpilplac na urządzeniu/);
});

test('Golf: ruch po zakończeniu meczu jest blokowany',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/if\(s\.finished\)return;const r=c\.getBoundingClientRect/);
  assert.match(html,/if\(s\.finished\|\|!this\.pointer\)return/);
});

test('Scrabble: interfejs i logika obsługują legalny słownik opcjonalnie',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/scrabbleLoadDictionary/);
  assert.match(html,/Słownik: \${dictionaryStatus\.wordCount}/);
  assert.match(html,/Słownik odrzucił ruch/);
});

test('Katalog: nagłówek liczby gier odpowiada aktualnemu katalogowi 10',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/id="catalog-count"/);
  assert.match(html,/const total=games\.length/);
  assert.doesNotMatch(html,/11 DOSTĘPNYCH TYTUŁÓW/);
});


test('Cloudflare: konfiguracja podglądu zawiera wymagany blok previews',()=>{
  const config=fs.readFileSync(path.resolve('wrangler-site.toml'),'utf8');
  assert.match(config,/^\[previews\]\s*$/m,'wrangler preview wymaga bloku [previews]');
  assert.match(config,/^pages_build_output_dir\s*=\s*["']\.\/site["']/m);
});


test('Cloudflare: Wrangler preview używa domyślnego pliku wrangler.toml i katalogu strony',()=>{
  const config=fs.readFileSync(path.resolve('wrangler.toml'),'utf8');
  assert.match(config,/^name\s*=\s*["']szpil-plac-myszka-miki["']/m);
  assert.match(config,/^compatibility_date\s*=/m);
  assert.match(config,/^\[assets\]\s*$/m);
  assert.match(config,/^directory\s*=\s*["']\.\/site["']/m);
  assert.match(config,/^\[previews\]\s*$/m,'npx wrangler preview automatycznie odczytuje wrangler.toml');
});


test('Produkt: lokalne osiągnięcia są widoczne i nie wymagają wysyłania danych',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/id="achievements-grid"/);
  assert.match(html,/renderAchievements\(\)/);
  assert.match(html,/ZDOBYTE/);
  assert.match(html,/zapisywane lokalnie w tej przeglądarce/);
});

test('SEO: strona ma kanoniczny adres i metadane udostępniania',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/rel="canonical" href="https:\/\/szpilplac\.pages\.dev\//);
  assert.match(html,/property="og:title"/);
  assert.match(html,/name="robots" content="index,follow"/);
});


test('SEO i bezpieczeństwo: opublikowane są mapa strony, robots i nagłówki',()=>{
  const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8');
  const robots=fs.readFileSync(path.join(root,'robots.txt'),'utf8');
  const headers=fs.readFileSync(path.join(root,'_headers'),'utf8');
  assert.match(sitemap,/<loc>https:\/\/szpilplac\.pages\.dev\//);
  assert.match(robots,/Sitemap: https:\/\/szpilplac\.pages\.dev\/sitemap\.xml/);
  assert.match(headers,/X-Content-Type-Options: nosniff/);
  assert.match(headers,/Referrer-Policy: strict-origin-when-cross-origin/);
  assert.doesNotMatch(headers,/microphone=\(\)/,'Dyktowanie głosowe nie może być blokowane');
});


test('Lobby: codzienny wybór wskazuje istniejącą grę i uruchamia ją przyciskiem',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/id="daily-pick-title"/);
  assert.match(html,/id="daily-pick-desc"/);
  assert.match(html,/id="daily-pick-button"/);
  assert.match(html,/renderDailyPick\(\)/);
  assert.match(html,/button\.onclick=\(\)=>Arena\.openGame\(game\.id\)/);
  assert.match(html,/const ids=\['scrabble','makao','remik','statki','wisielec','ttt','memory','golf','tower','musicbingo'\]/);
});


test('Katalog gier: wyszukiwanie, ulubione i ostatnio grane są dostępne',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/id="game-search"/);
  assert.match(html,/data-filter="favorites"/);
  assert.match(html,/data-filter="recent"/);
  assert.match(html,/toggleFavorite\(gameId\)/);
  assert.match(html,/rememberGame\(gameId\)/);
  assert.match(html,/szpil_favorites/);
  assert.match(html,/szpil_recent_games/);
  assert.match(html,/favorite-toggle/);
});


test('Katalog: kolekcje tematyczne i linki do konkretnych gier są dostępne',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/data-collection="quick"/);
  assert.match(html,/data-collection="duel"/);
  assert.match(html,/data-collection="party"/);
  assert.match(html,/catalogCollection/);
  assert.match(html,/shareGame\(gameId\)/);
  assert.match(html,/searchParams\.set\('gra',gameId\)/);
  assert.match(html,/get\('gra'\)/);
});


test('Profile: profile lokalne, ranking, nagrody i sklep kosmetyczny są dostępne',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/id="profile-select"/);
  assert.match(html,/id="local-leaderboard"/);
  assert.match(html,/id="cosmetic-store"/);
  assert.match(html,/id="profile-match-history"/);
  assert.match(html,/szpil_profiles_v1/);
  assert.match(html,/createProfile\(\)/);
  assert.match(html,/switchProfile\(id\)/);
  assert.match(html,/buyCosmetic\(id\)/);
  assert.match(html,/profile\.coins=.*won\?15:5/);
  assert.match(html,/Ranking obejmuje wyłącznie profile zapisane w tej przeglądarce/);
  assert.match(html,/BEZ PRAWDZIWYCH PŁATNOŚCI/);
});

test('Konto online: Supabase importuje lokalny profil tylko raz i odtwarza go po zalogowaniu',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/import_local_profile/);
  assert.match(html,/local_data_synced_at/);
  assert.match(html,/p_stats:local\.stats/);
  assert.match(html,/p_coins:Number\(local\.coins\)\|\|0/);
  assert.match(html,/local_inventory/);
  assert.match(html,/local_matches/);
  assert.match(html,/Profile lokalne pozostają na tym urządzeniu/);
  assert.match(html,/global_leaderboard/);
});



test('Sklep online: zakup i wyposażenie dodatków korzysta z bezpiecznych operacji serwera',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/rpc\(method,\{p_cosmetic_id:id\}\)/);
  assert.match(html,/purchase_cosmetic/);
  assert.match(html,/equip_cosmetic/);
  assert.match(html,/async buyCosmetic\(id\)/);
});


test('Fair play: statystyki przyjmują tylko ukończoną partię i blokują powtórne zaliczenie',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/state\.finished===true\|\|state\.gameOver===true\|\|state\.winner!==null/);
 assert.match(html,/state\.__szpResultRecorded/);
 assert.match(html,/Partia nie została ukończona/);
 assert.doesNotMatch(html,/from\('game_results'\)\.insert/);
});


test('Ranking online: przeglądarka nie wysyła niezweryfikowanych wyników',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/Ranking online wstrzymany do czasu uruchomienia weryfikacji serwerowej/);
 assert.doesNotMatch(html,/from\('game_results'\)\.insert/);
});


test('FAQ: centrum pomocy wyjaśnia zasady gry, konto, ranking i fair play',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/id="szp-faq"/);
 assert.match(html,/Uczciwa rywalizacja/);
 assert.match(html,/Kiedy partia jest zaliczana/);
 assert.match(html,/Dlaczego ranking online nie nalicza teraz nowych wyników/);
 assert.match(html,/Nie wolno używać błędów gry/);
 assert.match(html,/niezależna weryfikacja serwerowa/);
});


test('Zgłoszenia: formularz zapisuje opis i automatyczne dane urządzenia bez ujawniania ich publicznie',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/id="szp-bug-form"/);
 assert.match(html,/from\('bug_reports'\)\.insert\(payload\)/);
 assert.match(html,/user_agent:ua/);
 assert.match(html,/screen_width:screen\.width/);
 assert.match(html,/navigator\.userAgent/);
 assert.match(html,/Nie zbieramy lokalizacji ani adresu IP/);
});


test('AI zgłoszeń: darmowy model Cloudflare analizuje i zapisuje wynik razem ze zgłoszeniem',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const api=fs.readFileSync(path.join(root,'..','functions','api','ai','analyze.ts'),'utf8');
 const wrangler=fs.readFileSync(path.join(root,'..','wrangler-site.toml'),'utf8');
 assert.match(wrangler,/binding\s*=\s*"AI"/);
 assert.match(api,/@cf\/zai-org\/glm-4\.7-flash/);
 assert.match(api,/env\.AI\.run/);
 assert.match(html,/fetch\('\/api\/ai\/analyze'/);
 assert.match(html,/payload\.ai_summary/);
 assert.match(html,/payload\.ai_priority/);
 assert.match(html,/payload\.ai_suggested_action/);
 assert.match(html,/from\('bug_reports'\)\.insert\(payload\)/);
});


test('Panel online: startuje zwinięty i nie zasłania górnej części strony',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/id="szp-online"[^>]*aria-expanded="false"/);
 assert.match(html,/id="szp-online-body" hidden/);
 assert.ok(html.includes('#szp-online{position:fixed;right:14px;bottom:14px;top:auto'));
 assert.match(html,/Rozwiń panel/);
 assert.ok(html.includes("panel.setAttribute('aria-expanded',String(expanded))"));
});

test('Panel zgłoszeń: pokazuje sekcję po zalogowaniu, a dostęp do danych kontroluje Supabase',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/id="szp-admin-reports"[^>]*hidden/);
 assert.match(html,/adminPanel\.hidden=false/);
 assert.match(html,/from\('bug_reports'\)\.select/);
 assert.match(html,/renderAdminReports/);
 assert.match(html,/textContent=r\.description/);
 assert.match(html,/Sprawdź uprawnienia administratora/);
});


test('Radio: synchronizuje pozycję, pauzę, wznowienie i sterowanie gości z gospodarzem',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/playback:\{status:'paused',position:0,updatedAt:0\}/);
 assert.match(html,/type:'MUSIC_PLAYBACK'/);
 assert.match(html,/type:'MUSIC_CONTROL'/);
 assert.match(html,/receivePlayback\(playback\)/);
 assert.match(html,/handlePlaybackControl\(conn,data\)/);
 assert.match(html,/audio\.addEventListener\('seeked'/);
 assert.match(html,/remotePlaybackUntil/);
});

test('Konto online: nick z profilu Supabase trafia do nazwy gracza i aktualizuje otwartą poczekalnię',()=>{
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 assert.match(html,/const accountUsername=String\(profile\.username\|\|''\)\.trim\(\)/);
 assert.match(html,/window\.App\.playerName=accountUsername/);
 assert.match(html,/localStorage\.setItem\('szpil_name',accountUsername\)/);
 assert.match(html,/Net\.broadcast\(\{type:'PEER_UPDATE',name:accountUsername\}\)/);
 assert.match(html,/Net\.renderPeers\(\)/);
});
