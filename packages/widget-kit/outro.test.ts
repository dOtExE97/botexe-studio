import { test } from 'node:test';
import assert from 'node:assert/strict';
// @ts-expect-error — Widget ist reines JS ohne Typen
import { datenAus, DEMO_STATS } from './outro.js';
// @ts-expect-error — dito
import { stationenFuer } from './outro-film.js';

test('Outro: volle Daten → alle zehn Stationen', () => {
  assert.deepEqual(stationenFuer(datenAus(DEMO_STATS, '@x')), ['danke', 'follower', 'likes', 'chats', 'shares', 'serie', 'geschenk', 'alle', 'top', 'ende']);
});

test('Outro: ohne Statistik bleibt Danke + Schluss, nichts wirft', () => {
  for (const s of [null, undefined, {}, { totals: null, topGifters: [null], topGift: 'x', geschenke: [null] }]) {
    assert.deepEqual(stationenFuer(datenAus(s, '')), ['danke', 'ende']);
  }
});

test('Outro: Streamer zählt nicht mit, Serie erst ab 2, Zahlen bleiben echt', () => {
  const d = datenAus({ totals: { likes: 5 }, topChatters: [{ id: 'dotexe97', nickname: 'ExE', chats: 99 }, { id: 'b', nickname: 'Bea', chats: 3 }], topStreak: { nickname: 'C', count: 1, coins: 1 } }, '@dotexe97');
  assert.deepEqual(d.chatter, { name: 'Bea', bild: '', wert: 3 });
  assert.deepEqual(stationenFuer(d), ['danke', 'chats', 'ende']);
});
