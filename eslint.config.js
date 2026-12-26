import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

const ENGINE = 'packages/engine/src/**/*.ts';
const PURE = 'The engine must stay pure: pass this value in from the caller.';

export default tseslint.config(
  { ignores: ['**/dist/', '**/coverage/', 'design/'] },
  js.configs.recommended,
  tseslint.configs.strict,
  { files: ['apps/app/src/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  {
    files: [ENGINE],
    rules: {
      'no-restricted-globals': [
        'error',
        ...[
          'Date',
          'performance',
          'crypto',
          'process',
          'window',
          'document',
          'fetch',
          'WebSocket',
          'setTimeout',
          'setInterval',
          'setImmediate',
          'queueMicrotask',
          'globalThis',
        ].map((name) => ({ name, message: PURE })),
      ],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random', message: PURE }],
    },
  },
  {
    files: [ENGINE],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^[^.]', message: 'The engine has no dependencies.' }] },
      ],
    },
  },
  prettier,
);
