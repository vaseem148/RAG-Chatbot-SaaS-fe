import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  prettier,
  {
    rules: {
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
      // Pictures of pages come from our own API with a session, next/image cannot fetch them.
      '@next/next/no-img-element': 'off',
    },
  },
  // The widget runs on Preact without the React compiler, which this rule is for.
  { files: ['widget/**'], rules: { 'react-hooks/immutability': 'off' } },
  globalIgnores(['.next/**', 'coverage/**', 'next-env.d.ts', 'public/**']),
]);
