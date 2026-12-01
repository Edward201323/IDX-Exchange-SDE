import js from '@eslint/js';

const nodeGlobals = {
  require: 'readonly', module: 'writable', exports: 'writable', process: 'readonly',
  console: 'readonly', __dirname: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly',
  Buffer: 'readonly', URL: 'readonly', URLSearchParams: 'readonly', fetch: 'readonly',
};

const jestGlobals = {
  describe: 'readonly', test: 'readonly', it: 'readonly', expect: 'readonly', jest: 'readonly',
  beforeEach: 'readonly', afterEach: 'readonly', beforeAll: 'readonly', afterAll: 'readonly',
};

export default [
  js.configs.recommended,
  {
    rules: {
      // Express error handlers need the 4-arg signature; unused args are prefixed with _.
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      // Input validation deliberately rejects control characters with \x00-\x1f ranges.
      'no-control-regex': 'off',
    },
  },
  {
    files: ['src/**/*.js', 'scripts/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs', globals: nodeGlobals },
  },
  {
    files: ['test/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs', globals: { ...nodeGlobals, ...jestGlobals } },
  },
];
