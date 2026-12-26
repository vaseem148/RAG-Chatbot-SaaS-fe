/** Builds public/widget.js: one file, no other request, nothing in it that the page could collide with. */
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));

/** Styles go into the file as text, without the spaces and comments. */
const styles = {
  name: 'styles',
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, async ({ path }) => {
      const { code } = await esbuild.transform(await readFile(path, 'utf8'), {
        loader: 'css',
        minify: true,
        target: ['chrome111', 'safari16.4', 'firefox121'],
      });
      return { contents: code, loader: 'text' };
    });
  },
};

const options = {
  entryPoints: [here('src/index.tsx')],
  outfile: here('../public/widget.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  charset: 'utf8',
  target: ['chrome111', 'safari16.4', 'firefox121'],
  jsx: 'automatic',
  jsxImportSource: 'preact',
  legalComments: 'none',
  plugins: [styles],
  logLevel: 'warning',
};

if (process.argv.includes('--watch')) {
  const context = await esbuild.context(options);
  await context.watch();
  console.log('Watching widget/ and shared/');
} else {
  await esbuild.build(options);
  const file = await readFile(options.outfile);
  const size = gzipSync(file).length / 1024;
  console.log(
    `public/widget.js  ${(file.length / 1024).toFixed(1)} KB, ${size.toFixed(1)} KB compressed`,
  );
  const LIMIT = 28;
  if (size > LIMIT) {
    console.error(
      `The widget is over ${LIMIT} KB compressed. It loads on other people's websites: find out what grew.`,
    );
    process.exitCode = 1;
  }
}
