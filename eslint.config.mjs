import js from '@eslint/js';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';

// Auto-imported Element Plus globals injected by unplugin-auto-import at Vite build time
const AUTO_IMPORT_GLOBALS = {
  ElMessage: 'readonly',
  ElMessageBox: 'readonly',
  ElLoading: 'readonly',
  ElNotification: 'readonly',
};

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      '.serena/**',
      'deploy/**',
      'public/**',
      'coverage/**',
    ],
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  {
    files: ['src/**/*.{js,mjs,vue}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.es2022,
        ...AUTO_IMPORT_GLOBALS,
      },
    },
    rules: {
      // High-risk rules enforced as error (new occurrences fail closed via baseline gate)
      'no-debugger': 'error',
      'no-const-assign': 'error',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'error',
      'no-unreachable': 'error',
      'vue/no-parsing-error': 'error',
      'vue/valid-template-root': 'error',

      // Legacy-noisy rules reported as warn so existing code is visible without bulk rewrites
      'no-undef': 'warn',
      'no-unused-vars': ['warn', { args: 'none', ignoreRestSiblings: true }],
      'no-empty': 'warn',
      'no-useless-escape': 'warn',
      'no-prototype-builtins': 'warn',
      'vue/no-deprecated-slot-attribute': 'warn',
      'vue/no-deprecated-v-on-native-modifier': 'warn',
      'vue/no-mutating-props': 'warn',
      'vue/no-unused-vars': 'warn',
      'vue/multi-word-component-names': 'off',
      'vue/require-v-for-key': 'warn',
      'vue/valid-v-for': 'warn',
      'vue/no-reserved-component-names': 'warn',
      'vue/return-in-computed-property': 'warn',
    },
  },
  {
    files: ['eslint.config.mjs', 'scripts/**/*.mjs', 'tests/**/*.mjs'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.node,
        ...globals.es2022,
      },
    },
    rules: {
      'no-debugger': 'error',
      'no-undef': 'error',
      'no-const-assign': 'error',
      'no-unreachable': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
];
