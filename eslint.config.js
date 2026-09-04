import js from '@eslint/js'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'coverage'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommendedTypeChecked,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      /*
       * Deliberately off. Safari + VoiceOver strip list semantics from a <ul>
       * whose list-style is none, which is every navigation list we have.
       * An explicit role="list" restores them, so it is not redundant in
       * practice — the reset stylesheet pairs with it via ul[role='list'].
       */
      'jsx-a11y/no-redundant-roles': 'off',

      /*
       * Allow tabIndex on role="region". A horizontally scrolling container
       * that is not focusable cannot be scrolled by keyboard at all, which
       * fails WCAG 2.1.1 — so a focusable labelled region is the fix, not the
       * violation. Every other non-interactive element still triggers the rule.
       */
      'jsx-a11y/no-noninteractive-tabindex': [
        'error',
        { tags: [], roles: ['region'], allowExpressionValues: true },
      ],
    },
  },
  {
    // Config files run in Node and are not part of the app's type project.
    files: ['*.config.{js,ts}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
  {
    /*
     * Appwrite Functions. Deployed separately, written in plain Node ESM, and
     * outside the app's TypeScript project — but they are the code that writes
     * orders, so they are held to the same unused-variable and correctness
     * rules the rest of the repository is.
     */
    files: ['functions/**/*.js'],
    extends: [js.configs.recommended, tseslint.configs.disableTypeChecked],
    languageOptions: { ecmaVersion: 2022, sourceType: 'module', globals: globals.node },
    rules: {
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
)
