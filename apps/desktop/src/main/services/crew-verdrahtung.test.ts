// crew-verdrahtung.test.ts — ist die Crew in studio.ts ABGESCHIRMT eingebaut?
// Studio lässt sich unter node:test nicht bauen (Electron, Netz). Darum wie in
// tts-verdrahtung.test.ts eine Prüfung auf den Quelltext: Ein Fehler in der Crew
// darf Giveaway, Befehle, Einlösungen und Vorlesen derselben Nachricht nicht
// verschlucken — crewAbgeschirmt selbst prüft crew-service.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const SRC = existsSync(join(process.cwd(), 'src', 'main.ts'))
  ? join(process.cwd(), 'src')
  : join(process.cwd(), 'apps', 'desktop', 'src');

const code = readFileSync(join(SRC, 'main', 'services', 'studio.ts'), 'utf-8')
  .split('\n')
  .filter((z) => !z.trim().startsWith('//') && !z.trim().startsWith('*'))
  .join('\n');

test('Chat: crew.handleChat läuft abgeschirmt und VOR den Befehlen', () => {
  const crew = code.indexOf("crewAbgeschirmt('Chat', () => this.crew.handleChat(e))");
  assert.ok(crew > 0, 'crew.handleChat nicht abgeschirmt aufgerufen');
  const befehl = code.indexOf('this.maybeRunCommand(e);', crew);
  assert.ok(befehl > crew, 'Befehle müssen nach der Crew trotzdem laufen');
  assert.ok(!/(?<!=> )this\.crew\.handleChat\(/.test(code.replace("() => this.crew.handleChat(e)", '')),
    'ungeschützter crew.handleChat-Aufruf gefunden');
});

test('Spiel-Sieg: crew.spielSieg läuft abgeschirmt', () => {
  assert.ok(code.includes("crewAbgeschirmt('Spiel-Sieg', () => this.crew.spielSieg(user.id))"));
  assert.ok(!code.replace("() => this.crew.spielSieg(user.id)", '').includes('this.crew.spielSieg('));
});
