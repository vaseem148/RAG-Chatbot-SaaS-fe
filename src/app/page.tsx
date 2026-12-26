import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { ClosedLink, OpenLink } from '@shared/icons';
import { Brand, DemoButton } from '@/components/auth';
import { Bench } from '@/components/home/bench';
import measured from '@/components/home/measured.json';
import { ButtonLink } from '@/components/ui/basics';

export const metadata: Metadata = { alternates: { canonical: '/' } };

const PLANS = [
  ['', 'Free', 'Team', 'Business'],
  ['A month', '$0', '$39', '$149'],
  ['Answers', '200', '5,000', '50,000'],
  ['Bots', '1', '5', '25'],
  ['Sources', '10', '100', '1,000'],
  ['People', '2', '10', '100'],
] as const;

const H2 = 'text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.01em] md:text-[2.125rem]';
const WRAP = 'mx-auto w-full max-w-[84rem] px-4 md:px-8';

export default async function Landing() {
  const script = await readFile(path.join(process.cwd(), 'public', 'widget.js')).catch(() => null);
  return (
    <div className="bg-white">
      <header className={`${WRAP} flex h-16 items-center gap-6`}>
        <Brand />
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 md:gap-2">
          <a href="#plans" className="px-2 py-2 text-soft hover:text-ink max-sm:hidden">
            Plans
          </a>
          <Link href="/sign-in" className="px-2 py-2 text-soft hover:text-ink">
            Sign in
          </Link>
          <ButtonLink href="/sign-up">Make an account</ButtonLink>
        </nav>
      </header>

      <main>
        <section className="bg-page pt-10 pb-14 md:pt-16 md:pb-20">
          <div className={WRAP}>
            <div className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <h1 className="text-[2.5rem] leading-[1.04] font-semibold tracking-[-0.02em] md:text-[3.75rem]">
                A website chat that shows{' '}
                <mark className="bg-transparent bg-[linear-gradient(transparent_12%,var(--color-marker)_12%,var(--color-marker)_88%,transparent_88%)] box-decoration-clone px-1 text-inherit">
                  where it is written
                </mark>
              </h1>
              <div>
                <p className="max-w-[46ch] text-lg text-soft">
                  Upload your documents. Sanad answers visitors with the sentence that says it, and
                  opens the page with that sentence marked. If no page says it, the answer is “I
                  don’t know”.
                </p>
                <div className="mt-5 flex flex-wrap items-start gap-2.5">
                  <DemoButton className="h-11 px-5">Open the demo desk</DemoButton>
                  <ButtonLink href="/kuruvi" className="h-11 px-5" prefetch={false}>
                    See the chat on a website
                  </ButtonLink>
                </div>
              </div>
            </div>
            <div className="mt-10 md:mt-12">
              <Bench />
            </div>
          </div>
        </section>

        <section
          className={`${WRAP} grid gap-x-16 gap-y-8 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]`}
        >
          <div>
            <h2 className={H2}>“I don’t know” is an answer too</h2>
            <p className="mt-4 max-w-[58ch] text-lg text-soft">
              Most chatbots say something in any case. Sanad first estimates the chance that your
              documents answer the question. Below the line it stays honest, and the question goes
              on a list for your team.
            </p>
            <p className="mt-4 max-w-[58ch] text-soft">
              We wrote {measured.known + measured.unknown} new questions after the search was
              finished, {measured.unknown} of them without an answer in the documents. Each square
              is one question, asked once.
            </p>
          </div>
          <div className="grid content-start gap-8 sm:grid-cols-2">
            <Squares
              title="Answer is in the documents"
              good={measured.answered}
              middle={measured.quiet}
              bad={measured.wrong}
              words={['answered right', 'said “I don’t know”', 'answered something else']}
            />
            <Squares
              title="Answer is nowhere"
              good={measured.honest}
              middle={0}
              bad={measured.unknown - measured.honest}
              words={['said “I don’t know”', '', 'answered something else']}
            />
          </div>
        </section>

        <section className="bg-rail text-white">
          <div className={`${WRAP} grid gap-10 py-16 md:py-24`}>
            <div className="grid gap-x-16 gap-y-4 lg:grid-cols-2">
              <h2 className={H2}>The desk behind the chat</h2>
              <p className="max-w-[58ch] text-lg text-[#b9c7da]">
                Read every chat and see how each answer was found. Take over while the visitor is
                still there. Settle what your documents contradict, and run an exam before you
                change anything.
              </p>
            </div>
            <Image
              src="/home/desk.webp"
              width={2160}
              height={1350}
              sizes="(min-width: 1344px) 1280px, 100vw"
              alt="The desk with a chat on the left and the search behind the answer on the right"
              className="w-full rounded-lg"
            />
            <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
              {[
                [
                  'Unanswered',
                  'Questions that mean the same are counted together, in all languages. Write the answer once.',
                ],
                [
                  'Conflicts',
                  'The terms say ₹100, the website says ₹50. Sanad finds such pairs and shows visitors both until you decide.',
                ],
                [
                  'Exam',
                  'Questions with a known answer. Run it after a change and see which ones flipped.',
                ],
                [
                  'People',
                  'A visitor asks for a person, a colleague joins, the bot goes quiet. Outside your hours it takes an email address.',
                ],
              ].map(([name, what]) => (
                <div key={name}>
                  <dt className="text-lg font-semibold">{name}</dt>
                  <dd className="mt-1 text-[#b9c7da]">{what}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section
          className={`${WRAP} grid items-center gap-x-16 gap-y-10 py-16 md:py-24 lg:grid-cols-2`}
        >
          <div className="min-w-0">
            <h2 className={H2}>One line on your website</h2>
            <pre className="relative mt-6 thin-scroll overflow-x-auto rounded-md bg-rail px-4 py-3.5 font-mono text-sm text-white">
              {
                '<script src="https://your-sanad/widget.js"\n        data-bot="pk_…" async></script>'
              }
            </pre>
            <ul className="mt-6 grid max-w-[58ch] gap-3 text-soft">
              <li>
                {script ? `${Math.round(gzipSync(script).length / 1024)} KB compressed.` : 'Small.'}{' '}
                It loads after your page and brings no framework into it.
              </li>
              <li>
                It lives in its own shadow root, so your styles do not break it and it does not
                break yours. It takes the font of your page.
              </li>
              <li>
                English, Tamil, Tanglish, Hindi and Arabic, from right to left where that is right.
                The documents can be in another language than the question.
              </li>
              <li>You decide which websites may use it.</li>
            </ul>
          </div>
          <Link
            href="/kuruvi"
            prefetch={false}
            className="block overflow-hidden rounded-lg border border-edge"
          >
            <Image
              src="/home/website.webp"
              width={1860}
              height={1278}
              sizes="(min-width: 1024px) 620px, 100vw"
              alt="The website of Kuruvi Fibre with the chat open"
              className="w-full"
            />
          </Link>
        </section>

        <section id="plans" className="border-t border-line bg-page">
          <div
            className={`${WRAP} grid gap-x-16 gap-y-8 py-16 md:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}
          >
            <div>
              <h2 className={H2}>Plans</h2>
              <p className="mt-4 max-w-[46ch] text-soft">
                All functions are in every plan. This is a portfolio project: the limits work, but
                no payment is connected and nothing is charged.
              </p>
            </div>
            <div className="relative thin-scroll overflow-x-auto rounded-lg border border-line bg-white">
              <table className="w-full min-w-[26rem] text-left">
                <thead>
                  <tr>
                    {PLANS[0].map((name) => (
                      <th
                        key={name}
                        scope="col"
                        className="px-4 pt-4 pb-1 text-lg font-semibold md:px-6"
                      >
                        {name || <span className="sr-only">What</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PLANS.slice(1).map(([what, ...values]) => (
                    <tr key={what} className="border-b border-line last:border-0">
                      <th scope="row" className="px-4 py-3 font-normal text-soft md:px-6">
                        {what}
                      </th>
                      {values.map((value, i) => (
                        <td key={i} className="px-4 py-3 num md:px-6">
                          {value}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${WRAP} flex flex-wrap items-center gap-x-8 gap-y-3 py-8 text-soft`}>
        <Brand />
        <p>Sanad (سند) is Arabic for support, and for the paper that proves something.</p>
        <p className="lg:ml-auto">Kuruvi Fibre is made up.</p>
      </footer>
    </div>
  );
}

/** One square per question. The colour never stands alone: the legend below counts each kind. */
function Squares({
  title,
  good,
  middle,
  bad,
  words,
}: {
  title: string;
  good: number;
  middle: number;
  bad: number;
  words: [string, string, string];
}) {
  const kinds = [
    { n: good, text: words[0], look: 'bg-green', icon: <ClosedLink size={15} /> },
    { n: middle, text: words[1], look: 'bg-[#c3ccd7]', icon: <OpenLink size={15} /> },
    { n: bad, text: words[2], look: 'border-2 border-red', icon: null },
  ];
  return (
    <figure>
      <figcaption className="font-semibold">{title}</figcaption>
      <div aria-hidden className="mt-3 flex max-w-72 flex-wrap gap-1.5">
        {kinds.flatMap((kind, k) =>
          Array.from({ length: kind.n }, (_, i) => (
            <i key={`${k}-${i}`} className={`size-6 rounded-sm ${kind.look}`} />
          )),
        )}
      </div>
      <ul className="mt-4 grid gap-1.5">
        {kinds
          .filter((kind) => kind.text)
          .map((kind) => (
            <li key={kind.text} className="flex items-center gap-2">
              <i className={`size-3.5 rounded-xs ${kind.look}`} />
              <b className="font-semibold num">{kind.n}</b>
              <span className="text-soft">{kind.text}</span>
            </li>
          ))}
      </ul>
    </figure>
  );
}
