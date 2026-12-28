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
  getMethod('partitionMelds', 'remikSelect')
].join(',\n');
const Engines = new Function('return ({' + source + '})')();

const c = (r, s) => ({ r, s });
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
test('Remik 51: odrzuca układy krótsze, dłuższe i niejednorodne', () => {
  assert.equal(Engines.validMeld([c('2','♠'),c('3','♠')]), false);
  assert.equal(Engines.validMeld([c('2','♠'),c('3','♠'),c('4','♠'),c('5','♠'),c('6','♠')]), false);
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
