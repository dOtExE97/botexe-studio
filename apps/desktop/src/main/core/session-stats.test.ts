import test from 'node:test';
import assert from 'node:assert/strict';
import type { StudioEvent } from '@botexe/trigger-engine';
import { SessionStats, twitchPunkte, TWITCH_PUNKTE_JE_ABO } from './session-stats';
import { TWITCH_ANONYM_ID } from '../adapters/twitch-normalize';

const gift = (id: string, coins: number, count = 1, ts = 1): StudioEvent => ({
  type: 'gift',
  ts,
  user: { id, nickname: id.toUpperCase() },
  gift: { slug: 'rose', count, coinsPerUnit: coins / count, totalCoins: coins },
});

const giftOf = (id: string, slug: string, count: number, coins: number, icon?: string): StudioEvent => ({
  type: 'gift',
  ts: 1,
  user: { id, nickname: id.toUpperCase(), profilePic: `pic-${id}` },
  gift: { slug, count, coinsPerUnit: coins / count, totalCoins: coins, ...(icon ? { icon } : {}) },
});

test('topGift merkt sich das wertvollste EINZEL-Gift mit Sender + Bild', () => {
  const s = new SessionStats();
  s.apply(giftOf('anna', 'rose', 10, 10, 'rose.png'));
  s.apply(giftOf('ben', 'lion', 1, 29999, 'lion.png'));
  s.apply(giftOf('cara', 'rose', 5, 5));
  const top = s.snapshot().topGift;
  assert.equal(top?.nickname, 'BEN');
  assert.equal(top?.giftSlug, 'lion');
  assert.equal(top?.giftIcon, 'lion.png');
  assert.equal(top?.coins, 29999);
  assert.equal(top?.profilePic, 'pic-ben');
});

test('topStreak merkt sich die höchste Combo (count) mit Sender + Bild', () => {
  const s = new SessionStats();
  s.apply(giftOf('anna', 'rose', 10, 10, 'rose.png'));
  s.apply(giftOf('ben', 'galaxy', 3, 3000, 'galaxy.png'));
  s.apply(giftOf('cara', 'rose', 50, 50, 'rose.png'));
  const streak = s.snapshot().topStreak;
  assert.equal(streak?.nickname, 'CARA');
  assert.equal(streak?.count, 50);
  assert.equal(streak?.giftSlug, 'rose');
  assert.equal(streak?.giftIcon, 'rose.png');
});

test('topGift/topStreak überleben Serialisierung und reset', () => {
  const s = new SessionStats();
  s.apply(giftOf('ben', 'lion', 2, 60000, 'lion.png'));
  const restored = SessionStats.fromJSON(s.toJSON());
  assert.equal(restored?.snapshot().topGift?.coins, 60000);
  assert.equal(restored?.snapshot().topStreak?.count, 2);
  restored?.reset();
  assert.equal(restored?.snapshot().topGift, undefined);
  assert.equal(restored?.snapshot().topStreak, undefined);
});

test('gifts erhöhen totals und gifter-aggregation', () => {
  const s = new SessionStats();
  s.apply(gift('anna', 10));
  s.apply(gift('anna', 5));
  s.apply(gift('ben', 100));

  const snap = s.snapshot();
  assert.equal(snap.totals.coins, 115);
  assert.equal(snap.totals.gifts, 3);
  assert.equal(snap.topGifters[0]?.id, 'ben');
  assert.equal(snap.topGifters[0]?.coins, 100);
  assert.equal(snap.topGifters[1]?.id, 'anna');
  assert.equal(snap.topGifters[1]?.coins, 15);
});

test('combo zählt als count geschenke, nicht als eins', () => {
  const s = new SessionStats();
  // Eine 50er-Rosen-Combo: EIN Ereignis, 50 Geschenke, 50 Coins.
  s.apply(gift('anna', 50, 50));
  const snap = s.snapshot();
  assert.equal(snap.totals.gifts, 50);
  assert.equal(snap.totals.coins, 50);
  assert.equal(snap.topGifters[0]?.gifts, 50);
});

test('geschenk OHNE coins zählt als eins — auch mit count (Doppelzähl-Schutz)', () => {
  // Fehlen die Gift-Details der Plattform, sind auch die Coins 0 — und dann
  // laufen ALLE Combo-Zwischenstufen durch. Würde man dort count aufaddieren,
  // ergäbe eine 50er-Combo 1+2+3+…+50 = 1275 Geschenke.
  const s = new SessionStats();
  for (let n = 1; n <= 5; n++) {
    s.apply({
      type: 'gift',
      ts: n,
      user: { id: 'anna', nickname: 'ANNA' },
      gift: { slug: 'rose', count: n, coinsPerUnit: 0, totalCoins: 0 },
    });
  }
  assert.equal(s.snapshot().totals.gifts, 5, '5 Ereignisse = 5 Geschenke, nicht 15');
});

test('geschenk ohne count zählt trotzdem als eins', () => {
  const s = new SessionStats();
  s.apply({
    type: 'gift',
    ts: 1,
    user: { id: 'anna', nickname: 'ANNA' },
    gift: { slug: 'rose', count: 0, coinsPerUnit: 0, totalCoins: 7 },
  });
  assert.equal(s.snapshot().totals.gifts, 1);
});

test('topGifters ist auf 10 einträge begrenzt', () => {
  const s = new SessionStats();
  for (let i = 0; i < 15; i++) s.apply(gift(`user${i}`, i + 1));
  assert.equal(s.snapshot().topGifters.length, 10);
  assert.equal(s.snapshot().topGifters[0]?.id, 'user14');
});

test('likes/follows/shares/chats werden gezählt', () => {
  const s = new SessionStats();
  s.apply({ type: 'like', ts: 1, likeCount: 30, totalLikes: 30 });
  s.apply({ type: 'like', ts: 2, likeCount: 12, totalLikes: 42 });
  s.apply({ type: 'follow', ts: 3, user: { id: 'a', nickname: 'A' } });
  s.apply({ type: 'share', ts: 4, user: { id: 'b', nickname: 'B' } });
  s.apply({ type: 'chat', ts: 5, text: 'hi' });

  const t = s.snapshot().totals;
  assert.equal(t.likes, 42, 'totalLikes der plattform hat vorrang');
  assert.equal(t.follows, 1);
  assert.equal(t.shares, 1);
  assert.equal(t.chats, 1);
});

test('viewer_count setzt current und peak', () => {
  const s = new SessionStats();
  s.apply({ type: 'viewer_count', ts: 1, viewerCount: 50 });
  s.apply({ type: 'viewer_count', ts: 2, viewerCount: 200 });
  s.apply({ type: 'viewer_count', ts: 3, viewerCount: 80 });

  assert.equal(s.snapshot().totals.viewers, 80);
  assert.equal(s.snapshot().totals.peakViewers, 200);
});

test('apply meldet ob sich etwas geändert hat (für broadcast-throttling)', () => {
  const s = new SessionStats();
  assert.equal(s.apply(gift('anna', 10)), true);
  assert.equal(s.apply({ type: 'viewer_count', ts: 1, viewerCount: 0 }), false, 'viewer 0→0 ändert nichts');
});

test('serialisierung: toJSON/fromJSON roundtrip mit schemaVersion', () => {
  const s = new SessionStats();
  s.apply(gift('anna', 15));
  s.apply({ type: 'follow', ts: 1, user: { id: 'b', nickname: 'B' } });

  const restored = SessionStats.fromJSON(s.toJSON());
  assert.deepEqual(restored?.snapshot(), s.snapshot());

  assert.equal(SessionStats.fromJSON('{"schemaVersion":99}'), null, 'unbekannte version → null');
  assert.equal(SessionStats.fromJSON('kaputt'), null);
});

test('reset leert alles', () => {
  const s = new SessionStats();
  s.apply(gift('anna', 15));
  s.reset();
  assert.equal(s.snapshot().totals.coins, 0);
  assert.equal(s.snapshot().topGifters.length, 0);
});

// ── Like-Liste (TikFinity-Style): top-liker pro user ─────────────────────

test('likes werden pro user aggregiert und als topLikers geliefert', () => {
  const s = new SessionStats();
  s.apply({ type: 'like', ts: 1, user: { id: 'mia', nickname: 'Mia', profilePic: 'pic.jpg' }, likeCount: 30, totalLikes: 30 });
  s.apply({ type: 'like', ts: 2, user: { id: 'ben', nickname: 'Ben' }, likeCount: 100, totalLikes: 130 });
  s.apply({ type: 'like', ts: 3, user: { id: 'mia', nickname: 'Mia' }, likeCount: 80, totalLikes: 210 });

  const top = s.snapshot().topLikers;
  assert.equal(top[0]?.id, 'mia');
  assert.equal(top[0]?.likes, 110);
  assert.equal(top[0]?.profilePic, 'pic.jpg');
  assert.equal(top[1]?.id, 'ben');
  assert.equal(top[1]?.likes, 100);
});

test('topLikers überlebt toJSON/fromJSON roundtrip', () => {
  const s = new SessionStats();
  s.apply({ type: 'like', ts: 1, user: { id: 'mia', nickname: 'Mia' }, likeCount: 5, totalLikes: 5 });
  const restored = SessionStats.fromJSON(s.toJSON());
  assert.deepEqual(restored?.snapshot().topLikers, s.snapshot().topLikers);
});

test('snapshot wird gecacht bis sich der Zustand ändert (Memoize)', () => {
  const s = new SessionStats();
  s.apply(gift('a', 100));
  const first = s.snapshot();
  assert.equal(s.snapshot(), first, 'unverändert → gecachte Referenz (kein erneutes Sortieren)');
  s.apply(gift('b', 200)); // Zustandsänderung
  const second = s.snapshot();
  assert.notEqual(second, first, 'nach apply → frisch berechnet');
  assert.equal(second.topGifters.length, 2);
  s.reset();
  assert.notEqual(s.snapshot(), second, 'nach reset → frisch (leer)');
  assert.equal(s.snapshot().topGifters.length, 0);
});

test('Memoize: ein apply ohne Zustandsänderung invalidiert den Cache nicht', () => {
  const s = new SessionStats();
  s.apply(gift('a', 100));
  const first = s.snapshot();
  // viewer_count mit gleichem Wert → apply gibt false → kein Cache-Bruch
  s.apply({ type: 'viewer_count', ts: 2, viewerCount: 0 });
  assert.equal(s.snapshot(), first, 'no-op-Event behält den Cache');
});

// ── Unique-Zuschauer (wie viele VERSCHIEDENE Leute waren da) ────────────────
test('uniqueViewers: zählt verschiedene Zuschauer über alle Event-Typen (inkl. join)', () => {
  const s = new SessionStats();
  s.apply({ type: 'join', ts: 1, user: { id: 'a', nickname: 'A' } });
  s.apply({ type: 'chat', ts: 2, user: { id: 'b', nickname: 'B' }, text: 'hi' });
  s.apply({ type: 'like', ts: 3, user: { id: 'c', nickname: 'C' }, likeCount: 5 });
  s.apply({ type: 'join', ts: 4, user: { id: 'a', nickname: 'A' } }); // schon gezählt
  assert.equal(s.snapshot().totals.uniqueViewers, 3);
});

test('uniqueViewers: Events ohne user (viewer_count) zählen nicht', () => {
  const s = new SessionStats();
  s.apply({ type: 'viewer_count', ts: 1, viewerCount: 500 });
  assert.equal(s.snapshot().totals.uniqueViewers, 0);
});

test('uniqueViewers: reset() setzt zurück', () => {
  const s = new SessionStats();
  s.apply({ type: 'join', ts: 1, user: { id: 'a', nickname: 'A' } });
  s.reset();
  assert.equal(s.snapshot().totals.uniqueViewers, 0);
});

test('uniqueViewers: überlebt Serialisierung (Neustart/Update)', () => {
  const s = new SessionStats();
  s.apply({ type: 'join', ts: 1, user: { id: 'a', nickname: 'A' } });
  s.apply({ type: 'chat', ts: 2, user: { id: 'b', nickname: 'B' }, text: 'hi' });
  const restored = SessionStats.fromJSON(s.toJSON());
  assert.equal(restored?.snapshot().totals.uniqueViewers, 2);
});

test('Superfan: nur echte Abos zählen — „Superfan betritt" ist weder neu noch Verlängerung', () => {
  const s = new SessionStats();
  const u = (id: string) => ({ id, nickname: id.toUpperCase() });
  s.apply({ type: 'superfan', ts: 1, user: u('a'), superfanNeu: false, superfanArt: 'betritt' });
  s.apply({ type: 'superfan', ts: 2, user: u('a'), superfanNeu: false, superfanArt: 'betritt' });
  let t = s.snapshot().totals;
  assert.equal(t.subs ?? 0, 0, 'Eintritt ist keine Verlängerung');
  assert.equal(t.superfans ?? 0, 0, 'Eintritt ist kein neuer Superfan');
  s.apply({ type: 'superfan', ts: 3, user: u('b'), superfanNeu: true, superfanArt: 'abo_neu' });
  s.apply({ type: 'sub', ts: 4, user: u('b'), superfanNeu: true });
  s.apply({ type: 'superfan', ts: 5, user: u('c'), superfanNeu: false, superfanArt: 'abo_verlaengert' });
  s.apply({ type: 'sub', ts: 6, user: u('d'), superfanNeu: false });
  t = s.snapshot().totals;
  assert.equal(t.superfans, 1, 'neues Abo je Person einmal');
  assert.equal(t.subs, 2, 'Verlängerungen (Banner und sub)');
});

// ── Plattform (Twitch-Anbindung): TikTok-Zahlen bleiben sauber ──────────────

test('Statistik zählt nur Ereignisse ohne Plattform oder von TikTok', () => {
  const s = new SessionStats();
  assert.equal(s.apply({ ...gift('anna', 10), plattform: 'twitch' }), false, 'Twitch ändert nichts');
  assert.equal(s.apply({ type: 'follow', ts: 1, user: { id: 'twitch:1', nickname: 'X' }, plattform: 'twitch' }), false);
  assert.equal(s.snapshot().totals.coins, 0);
  assert.equal(s.apply({ ...gift('ben', 20), plattform: 'tiktok' }), true);
  assert.equal(s.apply(gift('cara', 5)), true);
  assert.equal(s.snapshot().totals.coins, 25);
});

// ── Twitch-Bestenliste (Bits + Abos) ─────────────────────────────────────────

const tw = (id: string, extra: Partial<StudioEvent>): StudioEvent => ({
  type: 'cheer', ts: 1, plattform: 'twitch', user: { id, nickname: id.replace('twitch:', '').toUpperCase() }, ...extra,
} as StudioEvent);

test('Twitch-Punkte: 1 Bit = 1 Punkt, Abo = 500, Geschenk-Abos zählen beim Schenkenden × Anzahl, Resub = 500', () => {
  assert.equal(TWITCH_PUNKTE_JE_ABO, 500);
  assert.deepEqual(twitchPunkte(tw('twitch:1', { cheer: { bits: 1500 } })), { bits: 1500, subs: 0, punkte: 1500 });
  assert.deepEqual(twitchPunkte(tw('twitch:1', { type: 'sub', subMonths: 1 })), { bits: 0, subs: 1, punkte: 500 });
  assert.deepEqual(twitchPunkte(tw('twitch:1', { type: 'sub', subMonths: 14 })), { bits: 0, subs: 1, punkte: 500 }, 'Resub');
  assert.deepEqual(twitchPunkte(tw('twitch:1', { type: 'sub', subGeschenk: { anzahl: 5, tier: '1000', anonym: false } })), { bits: 0, subs: 5, punkte: 2500 });
  // Zählt nicht: 0 Bits, Follow, Chat, TikTok, ohne Plattform, anonym.
  assert.equal(twitchPunkte(tw('twitch:1', { cheer: { bits: 0 } })), null);
  assert.equal(twitchPunkte(tw('twitch:1', { type: 'follow' })), null);
  assert.equal(twitchPunkte(tw('twitch:1', { type: 'chat', text: 'hi' })), null);
  assert.equal(twitchPunkte({ ...tw('7', { cheer: { bits: 100 } }), plattform: 'tiktok' }), null);
  assert.equal(twitchPunkte({ type: 'cheer', ts: 1, user: { id: 'x', nickname: 'X' }, cheer: { bits: 100 } }), null);
  assert.equal(twitchPunkte(tw(TWITCH_ANONYM_ID, { cheer: { bits: 5000 } })), null);
  assert.equal(twitchPunkte(tw(TWITCH_ANONYM_ID, { type: 'sub', subGeschenk: { anzahl: 50, anonym: true } })), null);
});

test('Twitch-Bestenliste: Rangfolge nach Punkten, anonym rankt nie, TikTok-Zahlen bleiben unberührt', () => {
  const s = new SessionStats();
  assert.equal(s.snapshot().topTwitch, undefined, 'ohne Twitch-Unterstützung fehlt die Liste');
  assert.equal(s.apply(tw('twitch:a', { cheer: { bits: 1300 } })), true);
  assert.equal(s.apply(tw('twitch:b', { type: 'sub', subGeschenk: { anzahl: 3, anonym: false } })), true);
  assert.equal(s.apply(tw('twitch:a', { type: 'sub', subMonths: 7 })), true);
  assert.equal(s.apply(tw('twitch:c', { cheer: { bits: 900 } })), true);
  assert.equal(s.apply(tw(TWITCH_ANONYM_ID, { cheer: { bits: 99999 } })), false);
  assert.equal(s.apply(tw(TWITCH_ANONYM_ID, { type: 'sub', subGeschenk: { anzahl: 100, anonym: true } })), false);
  // Ein Twitch-Chat / -Follow bewegt die Liste nicht.
  assert.equal(s.apply(tw('twitch:d', { type: 'chat', text: 'moin' })), false);
  const top = s.snapshot().topTwitch!;
  assert.deepEqual(top.map((t) => [t.id, t.punkte, t.bits, t.subs]), [
    ['twitch:a', 1800, 1300, 1],
    ['twitch:b', 1500, 0, 3],
    ['twitch:c', 900, 900, 0],
  ]);
  const t = s.snapshot().totals;
  assert.equal(t.coins, 0); assert.equal(t.gifts, 0); assert.equal(t.subs, 0); assert.equal(t.uniqueViewers, 0); assert.equal(t.chats, 0);
});

test('TikTok-Geschenke ändern die Twitch-Bestenliste nicht', () => {
  const s = new SessionStats();
  s.apply(tw('twitch:a', { cheer: { bits: 100 } }));
  const vorher = s.snapshot().topTwitch;
  s.apply({ ...gift('anna', 5000), plattform: 'tiktok' });
  s.apply(gift('ben', 300));
  // Ein Gift-Ereignis, das (fälschlich) von Twitch käme, zählt auch nicht.
  assert.equal(s.apply({ ...gift('twitch:a', 9999), plattform: 'twitch' }), false);
  assert.deepEqual(s.snapshot().topTwitch, vorher);
  assert.equal(s.snapshot().topGifters.length, 2);
});

test('Twitch-Bestenliste überlebt toJSON/fromJSON und verschwindet beim Reset', () => {
  const s = new SessionStats();
  s.apply(tw('twitch:a', { cheer: { bits: 250 } }));
  s.apply(tw('twitch:b', { type: 'sub', subMonths: 1 }));
  const wieder = SessionStats.fromJSON(s.toJSON());
  assert.deepEqual(wieder?.snapshot().topTwitch, s.snapshot().topTwitch);
  // Alte Sicherung ohne Twitch-Feld bleibt lesbar.
  const alt = JSON.parse(s.toJSON()); delete alt.twitch;
  assert.equal(SessionStats.fromJSON(JSON.stringify(alt))?.snapshot().topTwitch, undefined);
  s.reset();
  assert.equal(s.snapshot().topTwitch, undefined);
});

test('Abspann-Listen: Kommentare/Shares je Person, Follower einmal, Geschenke nach Stückzahl — auch nach Neustart', () => {
  const s = new SessionStats();
  const u = (id: string, mehr = {}) => ({ id, nickname: id.toUpperCase(), ...mehr });
  assert.equal(s.snapshot().topChatters, undefined, 'leer = Feld fehlt');
  for (const id of ['a', 'b', 'b', 'chef', 'chef', 'chef']) s.apply({ type: 'chat', ts: 1, text: 'x', user: u(id, id === 'chef' ? { isBroadcaster: true } : {}) });
  s.apply({ type: 'share', ts: 2, user: u('a') });
  s.apply({ type: 'share', ts: 2, user: u('a') });
  s.apply({ type: 'follow', ts: 3, user: u('a') });
  s.apply({ type: 'follow', ts: 4, user: u('b', { profilePic: 'https://x/b.webp' }) });
  s.apply({ type: 'follow', ts: 5, user: u('a') });
  s.apply({ type: 'gift', ts: 6, user: u('a'), gift: { slug: 'rose', count: 5, coinsPerUnit: 1, totalCoins: 5, icon: 'https://x/r.png' } });
  s.apply({ type: 'gift', ts: 7, user: u('a'), gift: { slug: 'galaxy', count: 1, coinsPerUnit: 1000, totalCoins: 1000 } });
  s.apply({ type: 'chat', ts: 8, text: 'x', plattform: 'twitch', user: u('tw') });
  const pruefe = (x: SessionStats) => {
    const n = x.snapshot();
    assert.deepEqual(n.topChatters?.map((c) => [c.id, c.chats]), [['b', 2], ['a', 1]], 'ohne Streamer, ohne Twitch');
    assert.deepEqual(n.topSharers?.map((c) => [c.id, c.shares]), [['a', 2]]);
    assert.deepEqual(n.neueFollower?.map((f) => f.id), ['b', 'a']);
    assert.deepEqual(n.geschenke, [{ slug: 'rose', count: 5, icon: 'https://x/r.png' }, { slug: 'galaxy', count: 1 }]);
  };
  pruefe(s);
  const wieder = SessionStats.fromJSON(s.toJSON());
  assert.ok(wieder);
  pruefe(wieder);
  s.reset();
  assert.equal(s.snapshot().neueFollower, undefined);
  assert.equal(s.snapshot().geschenke, undefined);
});
