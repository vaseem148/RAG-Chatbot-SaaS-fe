/**
 * Walk through the running app in a real browser, like a visitor and like the team: pnpm drive
 * Needs the API and the web app. [--url http://localhost:3021] [--shots folder]
 */
import { mkdirSync } from 'node:fs';
import { baseUrl, inChat, launch, option, watch } from './browser.mjs';
import { serve } from './demo-site.mjs';

const root = baseUrl();
const shots = option('shots');
if (shots) mkdirSync(shots, { recursive: true });
const browser = await launch();
let failed = 0;
const check = (ok, what, more = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}${ok || !more ? '' : `: ${more}`}`);
};
const step = async (what, run) => {
  try {
    const result = await run();
    check(result !== false, what);
  } catch (error) {
    check(false, what, error.message.split('\n')[0]);
  }
};
const shot = (page, name) =>
  shots ? page.screenshot({ path: `${shots}/${name}.png` }) : undefined;
const text = (page, words, scope = 'body', timeout = 20_000) =>
  page.waitForFunction(
    (w, s) => document.querySelector(s)?.innerText.includes(w),
    { timeout },
    words,
    scope,
  );
const press = async (page, name, scope = '') => {
  const button = await page.waitForSelector(
    `${scope} ::-p-aria([name="${name}"][role="button"])`.trim(),
    { timeout: 15_000 },
  );
  await button.click();
};
const chat = (page, words, timeout = 25_000) =>
  page.waitForFunction(
    (w) =>
      document
        .querySelector('sanad-chat')
        ?.shadowRoot.querySelector('.talk')
        ?.innerText.includes(w),
    { timeout },
    words,
  );

const context = () => browser.createBrowserContext();
const team = await (await context()).newPage();
const teamProblems = watch(team);
await team.setViewport({ width: 1440, height: 900 });

// --- The start page ---
await step('start page: a question, its answer and the marked page', async () => {
  await team.goto(root, { waitUntil: 'networkidle2' });
  await team.waitForSelector('mark[data-first], .sn-stroke');
  await shot(team, 'start');
});
await step('start page: a question of one’s own is answered live', async () => {
  await team.type('#own', 'How much is the TV box?');
  await press(team, 'Ask');
  await text(team, '2,400');
});

// --- Into the demo ---
let desk = '';
let key = '';
await step('one click opens a demo company of one’s own', async () => {
  await press(team, 'Open the demo desk');
  await team.waitForFunction(() => /^\/desk\/[^/]+\/[^/]+$/.test(location.pathname), {
    timeout: 30_000,
  });
  desk = new URL(team.url()).pathname;
  const [, , ws, bot] = desk.split('/');
  key = await team.evaluate(
    async (w, b) => (await (await fetch(`/api/ws/${w}`)).json()).bots.find((x) => x.id === b).key,
    ws,
    bot,
  );
  await text(team, 'Needs you');
});
const go = (page, path) => page.goto(root + desk + path, { waitUntil: 'networkidle2' });

// --- Knowledge ---
await step('a new file is read and answers the next question', async () => {
  await go(team, '/knowledge');
  const picker = await team.waitForSelector('input[type=file]');
  await team.evaluate((input) => {
    const files = new DataTransfer();
    files.items.add(
      new File(
        [
          '# Router colours\n\nThe router is sold in moss green and in white. Painting it yourself ends the warranty.\n',
        ],
        'colours.md',
        { type: 'text/markdown' },
      ),
    );
    input.files = files.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, picker);
  await text(team, 'Router colours');
  await team.waitForFunction(() => ![...document.querySelectorAll('[role=progressbar]')].length, {
    timeout: 30_000,
  });
  await go(team, '/try');
  await team.type('input[aria-label=Question]', 'Which colours does the router come in?');
  await team.keyboard.press('Enter');
  await text(team, 'moss green', 'section[aria-label="Test chat"]');
  await text(team, 'Does it know the answer?', 'section[aria-label="Behind the answer"]');
  await shot(team, 'try');
});
await step('the source opens with the sentence marked', async () => {
  await (await team.waitForSelector('section[aria-label="Test chat"] .sn-chip')).click();
  await team.waitForSelector('section[aria-label="Behind the answer"] mark');
});

// --- A conflict ---
await step('a conflict: both sides are named, one is chosen, the bot follows', async () => {
  await go(team, '/conflicts');
  await press(team, '₹100 is right');
  await team.waitForFunction(() => !document.body.innerText.includes('₹100 is right'), {
    timeout: 10_000,
  });
  await go(team, '/try');
  await team.type('input[aria-label=Question]', 'What is the late fee?');
  await team.keyboard.press('Enter');
  await text(team, '₹100', 'section[aria-label="Test chat"]');
  return team.evaluate(
    () => !document.querySelector('section[aria-label="Test chat"]').innerText.includes('₹50'),
  );
});

// --- Another website ---
const site = await serve({ port: 4180, sanad: root, key });
const visitor = await (await context()).newPage();
const visitorProblems = watch(visitor);
await visitor.setViewport({ width: 1280, height: 860 });
await step('a website that is not on the list gets no chat', async () => {
  await visitor.goto('http://localhost:4180/', { waitUntil: 'networkidle2' });
  const there = await visitor.$(inChat('.launch'));
  const refused = visitorProblems.some((p) => p.startsWith('403'));
  visitorProblems.length = 0;
  return !there && refused;
});
await step('after it is allowed, the chat runs there', async () => {
  const [, , ws, bot] = desk.split('/');
  const status = await team.evaluate(
    async (w, b) =>
      (
        await fetch(`/api/ws/${w}/bots/${b}`, {
          method: 'PATCH',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ allowedSites: ['localhost:4180'] }),
        })
      ).status,
    ws,
    bot,
  );
  await visitor.goto('http://localhost:4180/', { waitUntil: 'networkidle2' });
  await (await visitor.waitForSelector(inChat('.launch'))).click();
  return status === 200;
});
const say = async (words) => {
  await visitor.type(inChat('.write textarea'), words);
  await visitor.keyboard.press('Enter');
};
await step('an answer opens its page in the chat, from another origin', async () => {
  await say('How high is the deposit for the router?');
  await chat(visitor, '1,500');
  await visitor.waitForSelector(inChat('.rate')); // the answer is complete
  await (await visitor.waitForSelector(inChat('.sn-chip'))).click();
  await visitor.waitForSelector(inChat('.reader .sn-stroke, .reader mark'), { timeout: 15_000 });
  await new Promise((done) => setTimeout(done, 1200));
  await shot(visitor, 'widget');
  await visitor.keyboard.press('Escape');
});

// --- "I don't know", and what follows ---
await step('it says that it does not know', async () => {
  await say('Do you deliver pizza on Mondays?');
  await chat(visitor, "I don't know");
});
await step('the question lands on the list, gets an answer, and the bot knows it', async () => {
  await go(team, '/gaps');
  await (await team.waitForSelector('::-p-text(Do you deliver pizza on Mondays?)')).click();
  await team.waitForSelector('textarea');
  await team.type('textarea', 'Yes. Every Monday from 18:00 a pizza comes with your bill.');
  await press(team, 'Save and check');
  await say('Do you deliver pizza on Mondays?');
  await chat(visitor, 'pizza comes with your bill');
});

// --- People ---
await step('a visitor asks for a person, who answers while both watch', async () => {
  await say('Can I talk to a person?');
  await chat(visitor, 'person');
  await go(team, '/chats?show=waiting');
  await (await team.waitForSelector('section[aria-label=Chats] li button')).click();
  await press(team, 'Take over');
  await team.waitForSelector('textarea[aria-label=Reply]');
  await team.type('textarea[aria-label=Reply]', 'Hello, Meera here. How can I help?');
  await team.keyboard.press('Enter');
  await chat(visitor, 'Meera here', 10_000);
  await say('My router hums at night.');
  await text(team, 'My router hums at night.', 'section[aria-label=Conversation]', 10_000);
  await shot(team, 'person');
});

// --- Languages ---
await step('Tamil, Tanglish and Arabic', async () => {
  const other = await (await context()).newPage();
  await other.setViewport({ width: 390, height: 800 });
  await other.goto(`${root}/kuruvi`, { waitUntil: 'networkidle2' });
  await other.waitForSelector(inChat('.launch'));
  for (const [question, answer] of [
    ['ரவுட்டருக்கான முன்பணம் எவ்வளவு?', '1,500'],
    ['Nest 100 maasam evlo?', '699'],
    ['كيف أغير كلمة مرور الواي فاي؟', 'password'],
  ]) {
    await other.evaluate((q) => window.Sanad.ask(q), question);
    await chat(other, answer);
    await other.waitForFunction(
      () => !document.querySelector('sanad-chat').shadowRoot.querySelector('.step'),
    );
  }
  await shot(other, 'arabic');
  return other.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
});

// --- Every page at every width ---
const pages = [
  '',
  '/chats',
  '/knowledge',
  '/knowledge/1?page=1&s=16',
  '/gaps',
  '/conflicts',
  '/exam',
  '/try',
  '/reports',
  '/widget',
  '/setup',
  '/setup/behaviour',
  '/setup/people',
  '/setup/plan',
  '/setup/keys',
  '/setup/webhooks',
];
await Promise.all(
  [390, 768, 1440].map(async (width) => {
    // A window each: tabs of one window wait for each other, and share six connections.
    const own = await context();
    await own.setCookie(...(await team.browserContext().cookies()));
    const page = await own.newPage();
    const problems = watch(page);
    await page.setViewport({ width, height: 860 });
    const wide = [];
    for (const path of ['LANDING', ...pages]) {
      await page.goto(path === 'LANDING' ? root : root + desk + path, { waitUntil: 'load' });
      await page
        .waitForNetworkIdle({ idleTime: 400, timeout: 8000, concurrency: 2 })
        .catch(() => {});
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
        wide.push(path);
      if (shots)
        await page.screenshot({
          path: `${shots}/${width}${path.replaceAll(/[^a-z0-9A-Z]+/g, '-') || '-home'}.png`,
        });
    }
    check(!wide.length, `${width} px: nothing is wider than the screen`, wide.join(', '));
    check(
      !problems.length,
      `${width} px: no errors on ${pages.length + 1} pages`,
      problems.slice(0, 3).join(' | '),
    );
  }),
);
check(!teamProblems.length, 'no errors in the desk', teamProblems.slice(0, 3).join(' | '));
check(
  !visitorProblems.length,
  'no errors on the other website',
  visitorProblems.slice(0, 3).join(' | '),
);

site.close();
await browser.close();
console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);
