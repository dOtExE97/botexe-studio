import { test } from 'node:test';
import assert from 'node:assert/strict';
import { befehlLesen } from './crew-befehle';
import { DEFAULT_CREW_CONFIG } from './crew-service';

const cfg = DEFAULT_CREW_CONFIG.befehle;

test('Befehl in Grossbuchstaben, @ am Argument wird entfernt', () => {
  assert.deepEqual(befehlLesen('!KAMPF @Rocco', cfg), { befehl: 'kampf', arg: 'Rocco' });
});

test('Befehl ohne Argument liefert leeres arg', () => {
  assert.deepEqual(befehlLesen('!kampf', cfg), { befehl: 'kampf', arg: '' });
  assert.deepEqual(befehlLesen('!crew   ', cfg), { befehl: 'crew', arg: '' });
});

test('ohne Ausrufezeichen oder mit anderem Wort kein Befehl', () => {
  assert.equal(befehlLesen('kampf @x', cfg), null);
  assert.equal(befehlLesen('!kämpfen', cfg), null);
  assert.equal(befehlLesen('!kampfx @x', cfg), null);
  assert.equal(befehlLesen('', cfg), null);
  assert.equal(befehlLesen('!', cfg), null);
});

test('Argument wird getrimmt, @ ohne Namen ergibt leeres arg', () => {
  assert.deepEqual(befehlLesen('  !perk   2  ', cfg), { befehl: 'perk', arg: '2' });
  assert.deepEqual(befehlLesen('!kampf @', cfg), { befehl: 'kampf', arg: '' });
  assert.deepEqual(befehlLesen('!hut Krone', cfg), { befehl: 'hut', arg: 'Krone' });
});

test('umbenannte Befehle aus der Einstellung (auch mit ! eingetragen)', () => {
  const eigen = { ...cfg, kampf: 'duell', ja: '!yes' };
  assert.deepEqual(befehlLesen('!Duell @a', eigen), { befehl: 'kampf', arg: 'a' });
  assert.deepEqual(befehlLesen('!yes', eigen), { befehl: 'ja', arg: '' });
  assert.equal(befehlLesen('!kampf @a', eigen), null);
});
