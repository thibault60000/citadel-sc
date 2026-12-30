// lints the site (app/)
import js from '@eslint/js'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  { basePath: '..', ignores: ['**/node_modules/**', '**/.next/**', '**/dist/**', '**/target/**', 'data-snapshot/**'] },
  {
    basePath: '..',
    files: ['app/{src,scripts,tests}/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    plugins: { 'react-hooks': hooks },
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      ...hooks.configs.recommended.rules,
      // TypeScript already reports unknown names
      'no-undef': 'off',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
      // a longer file is split by topic (CONTRIBUTING.md, Conventions)
      'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    // data tables, not code
    basePath: '..',
    files: ['app/src/lib/changelog.ts', 'app/src/lib/events/expo.ts'],
    rules: { 'max-lines': 'off' },
  },
)
