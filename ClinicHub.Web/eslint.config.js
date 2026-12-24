import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import moduleBorders from './eslint/moduleBorders.js'
import uiValues from './eslint/uiValues.js'
import { refuseSwitchingOff } from './eslint/lintComments.js'

// No comment switches these off; a comment that names another rule keeps working
refuseSwitchingOff('src', ['modules/borders', 'ui/values'])

export default tseslint.config(
  { ignores: ['dist', 'dist-harness', '**/.vite'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
  // The gallery's examples keep small components beside their list; nothing reloads them in place
  { files: ['e2e/harness/**'], rules: { 'react-refresh/only-export-components': 'off' } },
  moduleBorders,
  uiValues,
)
