# Sanad web

**A chatbot for any website that shows the sentence behind every answer, and says so when it does not know.**
Sanad (سند) is Arabic for "support": the document that stands behind a claim.

This repository is the web app and the chat widget: Next.js, React, TypeScript, Tailwind, and Preact for the widget.
API (Python, FastAPI, PostgreSQL): **[RAG-Chatbot-SaaS-be](https://github.com/vaseem148/RAG-Chatbot-SaaS-be)**

![An answer, and the page it comes from with the sentence marked](docs/start.webp)

> "Kuruvi Fibre", the internet provider in the demo, is made up. So are its documents, visitors and staff.

## What is in it

|                                                        |                                                                                                                          |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| ![Home of the desk](docs/home.webp)                    | **The desk.** What happened, and what needs a person today.                                                              |
| ![A document with a marked sentence](docs/source.webp) | **Sources.** Upload PDF, Word, Excel, CSV, Markdown or a website. Open any answer at its page, with the sentence marked. |
| ![Two sources that disagree](docs/conflicts.webp)      | **Conflicts.** Two documents say different things. Pick the right one and the bot follows.                               |
| ![The exam](docs/exam.webp)                            | **Exam.** Your own questions, asked again after every change, so a new file cannot quietly break an old answer.          |
| ![Reports](docs/reports.webp)                          | **Reports.** Questions a day, busy hours, languages, and which source does the work.                                     |

There is also the list of unanswered questions (answer one, and the bot knows it from then on), a live inbox where a
person takes over a chat, a playground that shows each step of an answer, and setup for people, API keys, webhooks and
allowed websites.

## Put the chat on a website

```html
<script src="https://your-sanad.example/widget.js" data-bot="YOUR_BOT_KEY" async></script>
```

The desk shows this line with your key under **Widget**. The website has to be on the list of allowed websites.

- One file, 52.6 KB, 19.7 KB compressed. No framework is needed on the page.
- It lives in a shadow root: the styles of the website do not reach in, and its own do not leak out.
- English, Tamil, Tamil in Latin letters, Hindi and Arabic, with right-to-left layout.
- A source opens inside the chat, at the page, with the sentence marked.

## Quick start

Needs Node 22.12 or newer and pnpm. Start the [API](https://github.com/vaseem148/RAG-Chatbot-SaaS-be) first; it listens
on port 4021.

```bash
pnpm install
pnpm dev            # http://localhost:3021
```

Press **Open the demo desk**. You get a company of your own with documents, conversations and reports. It is removed
after 24 hours.

## How it is built

```
src/app          the start page, sign-in, and the desk: /desk/{workspace}/{bot}/...
src/components   desk parts, charts (plain SVG and CSS, no chart library), form controls
src/lib          calls to the API, cached data, live events
shared           answers, evidence and the document page, used by the desk and by the widget
widget           the embeddable chat, bundled by esbuild into public/widget.js
scripts          a walk through the app in a real browser, and the pictures of this page
```

- The browser only talks to this server, which passes `/api/*` on. The session cookie stays first-party.
- Yellow means evidence and nothing else. A closed link is a claim with a source, an open link is "I don't know".
- The desk listens to one event stream. A new chat, a handover or a finished file appears without a reload.

## Tests

```bash
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test
pnpm drive          # needs both servers and Chrome or Edge
```

`pnpm drive` does what a visitor and a team would do: ask, open the source, upload a file and ask about it, settle a
conflict, block and allow a website, get "I don't know", answer that question, take over a chat. Then it opens 17 pages at
390, 768 and 1440 pixels and looks for errors and for anything wider than the screen. 21 checks, about a minute.

## Deploy

On Vercel, set `API_URL` to the address of the API and deploy; [vercel.json](vercel.json) holds the rest. `API_URL` is
read when the app is built. For your own server there is a [Dockerfile](Dockerfile).

## Limits

- Changing the plan charges nobody. No payment provider is connected.
- Over plain HTTP/1.1 a browser allows six connections to one address, so many open desk tabs wait for each other. Over
  HTTPS with HTTP/2 this does not happen.
- The Docker image and the Vercel setup have not been run yet.

## License

MIT, see [LICENSE](LICENSE).
