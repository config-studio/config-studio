import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'scripts/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      'no-empty': 'off',
      'no-useless-escape': 'off',
      'no-control-regex': 'off',
      'no-useless-assignment': 'off',
      'prefer-rest-params': 'off',
      'no-self-assign': 'off',
      'preserve-caught-error': 'off',
      'prefer-const': 'warn',
    },
  },
  {
    files: ['src/components/**/*.{ts,tsx}', 'src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='fetch']",
          message: 'Direct fetch() is forbidden inside components/features. Use src/services/api/* instead.',
        },
        {
          selector: "NewExpression[callee.name='WebSocket']",
          message: 'Direct new WebSocket() is forbidden inside components/features. Use a hook or transport service instead.',
        },
      ],
    },
  }
);
