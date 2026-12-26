/**
 * The start page shows real answers without waiting for the server. This asks the running demo bot and keeps
 * what it said, with the pages it cited: node scripts/record-answers.mjs [--url http://localhost:3021]
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { baseUrl } from './browser.mjs';

const QUESTIONS = [
  'What is the late fee?',
  'How high is the deposit for the router?',
  'வீட்டை மாற்றினால் எவ்வளவு செலவாகும்?',
  'Nest 100 maasam evlo?',
  'كيف أغير كلمة مرور الواي فاي؟',
  'Do you have a plan for offices?',
];
const root = baseUrl();
const api = `${root}/api/w/pk_kuruvi_demo`;
const pictures = new URL('../public/home/', import.meta.url);
for (const old of existsSync(pictures) ? readdirSync(pictures) : [])
  if (/-\d+\.webp$/.test(old)) rmSync(new URL(old, pictures));
mkdirSync(pictures, { recursive: true });

const relative = (value) =>
  JSON.parse(JSON.stringify(value).replaceAll(`${root}/kuruvi`, '/kuruvi'));
const kept = [];
for (const question of QUESTIONS) {
  const response = await fetch(`${api}/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: root },
    body: JSON.stringify({ question, page: `${root}/` }),
  });
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  const events = (await response.text())
    .split('\n\n')
    .filter(Boolean)
    .map((block) => ({
      name: block.match(/^event: (.*)$/m)?.[1],
      data: JSON.parse(block.match(/^data: (.*)$/m)?.[1] ?? 'null'),
    }));
  const talk = events.find((e) => e.name === 'conversation').data;
  const said = events
    .filter((e) => e.name === 'message')
    .map((e) => e.data)
    .find((m) => m.role === 'bot');
  const pages = [];
  for (const index of said.citations.keys()) {
    if (!said.citations[index].open) continue;
    const at = `${api}/conversations/${talk.id}/messages/${said.id}/sources/${index}`;
    const headers = { 'X-Sanad-Visitor': talk.visitor };
    const page = await (await fetch(at, { headers })).json();
    let picture;
    if (page.picture) {
      picture = `${said.citations[index].title.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}-${page.no}.webp`;
      writeFileSync(
        new URL(picture, pictures),
        Buffer.from(await (await fetch(`${at}/picture`, { headers })).arrayBuffer()),
      );
      picture = `/home/${picture}`;
    }
    pages[index] = { ...page, picture: Boolean(picture), src: picture };
  }
  kept.push({
    question,
    language: said.language,
    outcome: said.outcome,
    parts: said.parts,
    citations: said.citations,
    pages,
  });
  console.log(
    said.outcome.padEnd(9),
    question,
    '→',
    said.citations.map((c) => c.title).join(' | '),
  );
}
writeFileSync(
  new URL('../src/components/home/answers.json', import.meta.url),
  `${JSON.stringify(relative(kept), null, 1)}\n`,
);
