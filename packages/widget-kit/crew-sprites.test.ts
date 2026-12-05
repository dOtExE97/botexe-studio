// crew-sprites.test.ts — Thema „Infinite“: Sprites statt Eidechsen in der Crew.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CREW_SPRITES, SPRITE_MASKOTTCHEN, spriteFuer } from './crew-sprites.js';

test('19 Crew-Sprites + Maskottchen als WebP-Daten', () => {
  assert.equal(CREW_SPRITES.length, 19);
  for (const s of [...CREW_SPRITES, SPRITE_MASKOTTCHEN]) assert.ok(s.startsWith('data:image/webp;base64,'));
  assert.ok(!CREW_SPRITES.includes(SPRITE_MASKOTTCHEN));
});

test('je Zuschauer immer derselbe Sprite, verschiedene Zuschauer streuen', () => {
  assert.equal(spriteFuer('twitch:novafox'), spriteFuer('twitch:novafox'));
  assert.ok(new Set(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(spriteFuer)).size > 1);
  assert.ok(CREW_SPRITES.includes(spriteFuer(undefined)));
});
