/** Take the pictures of the start page (public/home) and of the README (docs): pnpm screenshots */
import { mkdirSync } from 'node:fs';
import { baseUrl, inChat, launch } from './browser.mjs';

const root = baseUrl();
const browser = await launch();
const page = await browser.newPage();
const rest = (ms) => new Promise((done) => setTimeout(done, ms));
mkdirSync('docs', { recursive: true });
mkdirSync('public/home', { recursive: true });

await page.setViewport({ width: 1240, height: 852, deviceScaleFactor: 1.5 });
await page.goto(`${root}/kuruvi`, { waitUntil: 'networkidle2' });
await page.waitForSelector(inChat('.launch'));
await page.evaluate(() => window.Sanad.ask('How high is the deposit for the router?'));
await page.waitForSelector(inChat('.rate'), { timeout: 20_000 }); // the answer is complete
await (await page.waitForSelector(inChat('.sn-chip'))).click();
await page.waitForSelector(inChat('.reader .sn-stroke'));
await rest(1800);
await page.screenshot({ path: 'public/home/website.webp', type: 'webp', quality: 88 });

await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await page.goto(`${root}/sign-in`);
const desk = await page.evaluate(async () => {
  const { workspace } = await (await fetch('/api/demo', { method: 'POST' })).json();
  const { bots } = await (await fetch(`/api/ws/${workspace}`)).json();
  return `/desk/${workspace}/${bots[0].id}`;
});
const open = async (path) => {
  await page.goto(root + desk + path, { waitUntil: 'networkidle2' });
  await rest(900);
};
await open('/chats');
const talk = await page.waitForSelector('section[aria-label=Chats] li button');
await talk.click();
await rest(1500);
await (
  await page.waitForSelector('section[aria-label=Conversation] button[aria-pressed]:not(.sn-chip)')
).click();
await page.waitForSelector('aside[aria-label="How the answer was found"] table', { timeout: 8000 });
await rest(900);
await page.screenshot({ path: 'public/home/desk.webp', type: 'webp', quality: 88 });

for (const [name, path] of [
  ['home', ''],
  ['conflicts', '/conflicts'],
  ['exam', '/exam'],
  ['source', '/knowledge/1?page=1&s=16'],
  ['reports', '/reports'],
]) {
  await open(path);
  await page.screenshot({ path: `docs/${name}.webp`, type: 'webp', quality: 85 });
}
await page.goto(root, { waitUntil: 'networkidle2' });
await rest(1500);
await page.screenshot({ path: 'docs/start.webp', type: 'webp', quality: 85 });
await browser.close();
