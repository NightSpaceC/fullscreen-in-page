import globals from 'globals';

import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

import idMatch from 'eslint-plugin-id-match';

const tamperMonkey = {
  // eslint-disable-next-line id-match/properties-match
  Tampermonkey: 'readonly',
  unsafeWindow: 'writable',
  // eslint-disable-next-line id-match/properties-match
  GM_addElement: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_addStyle: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_setValue: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_setValues: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_addValueChangeListener: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_removeValueChangeListener: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_getValue: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_getValues: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_deleteValue: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_deleteValues: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_listValues: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_getResourceText: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_getResourceURL: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_registerMenuCommand: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_unregisterMenuCommand: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_xmlhttpRequest: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_download: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_saveTab: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_getTab: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_getTabs: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_info: 'writable',
  // eslint-disable-next-line id-match/properties-match
  GM_log: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_openInTab: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_notification: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_setClipboard: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_webRequest: 'readonly',
  // eslint-disable-next-line id-match/properties-match
  GM_cookie: 'writable',
  // eslint-disable-next-line id-match/properties-match
  GM_audio: 'writable',
  // eslint-disable-next-line id-match/properties-match
  GM: 'readonly',
};

export default defineConfig([
  {
    ignores: ['dist/**'],
  },

  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    languageOptions: { parser: tseslint.parser },
  },
  {
    files: ['src/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    languageOptions: { parserOptions: { projectService: true } },
  },

  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      'array-callback-return': 'error',
      'constructor-super': 'error',
      'for-direction': 'warn',
      'getter-return': 'error',
      'no-async-promise-executor': 'warn',
      'no-class-assign': 'error',
      'no-compare-neg-zero': 'error',
      'no-cond-assign': ['warn', 'always'],
      'no-const-assign': 'error',
      'no-constant-binary-expression': ['warn', { checkRelationalComparisons: true }],
      'no-constant-condition': 'warn',
      'no-constructor-return': 'error',
      'no-debugger': 'error',
      'no-dupe-args': 'error',
      '@typescript-eslint/no-dupe-class-members': 'error',
      'no-dupe-else-if': 'warn',
      'no-dupe-keys': 'error',
      'no-duplicate-case': 'warn',
      'no-duplicate-imports': 'warn',
      'no-empty-character-class': 'warn',
      'no-empty-pattern': 'warn',
      'no-ex-assign': 'error',
      'no-fallthrough': 'warn',
      'no-func-assign': 'error',
      'no-import-assign': 'error',
      'no-inner-declarations': ['error', 'both', { blockScopedFunctions: 'disallow' }],
      'no-invalid-regexp': 'error',
      'no-irregular-whitespace': [
        'error',
        {
          skipComments: false,
          skipJSXText: false,
        },
      ],
      'no-loss-of-precision': 'error',
      'no-misleading-character-class': 'error',
      'no-new-native-nonconstructor': 'error',
      'no-obj-calls': 'error',
      'no-promise-executor-return': 'error',
      'no-prototype-builtins': 'error',
      'no-self-assign': 'error',
      'no-self-compare': 'error',
      'no-setter-return': 'error',
      'no-sparse-arrays': 'error',
      'no-template-curly-in-string': 'warn',
      'no-this-before-super': 'error',
      'no-unassigned-vars': 'error',
      'no-undef': 'error',
      'no-unexpected-multiline': 'error',
      'no-unmodified-loop-condition': 'warn',
      'no-unreachable': 'warn',
      'no-unreachable-loop': 'warn',
      'no-unsafe-finally': 'error',
      'no-unsafe-negation': 'warn',
      'no-unsafe-optional-chaining': 'error',
      '@typescript-eslint/no-unused-private-class-members': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          varsIgnorePattern: '^_',
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          reportUsedIgnorePattern: true,
        },
      ],
      '@typescript-eslint/no-use-before-define': ['error', { ignoreTypeReferences: false }],
      'no-useless-assignment': 'warn',
      'no-useless-backreference': 'error',
      'require-atomic-updates': 'warn',
      'use-isnan': [
        'error',
        {
          enforceForSwitchCase: true,
          enforceForIndexOf: true,
        },
      ],
      'valid-typeof': ['error', { requireStringLiterals: true }],

      'arrow-body-style': ['error', 'as-needed'],
      'block-scoped-var': 'error',
      '@typescript-eslint/class-methods-use-this': [
        'warn',
        {
          enforceForClassFields: false,
          ignoreOverrideMethods: true,
          ignoreClassesThatImplementAnInterface: true,
        },
      ],
      curly: ['error', 'all'],
      'default-case': 'warn',
      'default-case-last': 'warn',
      eqeqeq: ['error', 'always'],
      'func-name-matching': [
        'error',
        {
          considerPropertyDescriptor: true,
          includeCommonJSModuleExports: true,
        },
      ],
      'func-names': 'error',
      'func-style': 'error',
      'grouped-accessor-pairs': ['error', 'anyOrder', { enforceForTSTypes: true }],
      'logical-assignment-operators': ['warn', 'always', { enforceForIfStatements: true }],
      'no-alert': 'error',
      '@typescript-eslint/no-array-constructor': 'warn',
      'no-caller': 'error',
      'no-case-declarations': 'error',
      'no-console': 'error',
      'no-delete-var': 'error',
      'no-else-return': 'warn',
      'no-empty': ['warn', { allowEmptyCatch: true }],
      'no-empty-static-block': 'warn',
      'no-eq-null': 'error',
      'no-eval': 'warn',
      'no-extend-native': 'warn',
      'no-extra-bind': 'warn',
      'no-extra-boolean-cast': 'warn',
      'no-extra-label': 'warn',
      'no-global-assign': 'error',
      'no-implicit-coercion': 'error',
      'no-implicit-globals': ['error', { lexicalBindings: false }],
      '@typescript-eslint/no-invalid-this': 'error',
      'no-iterator': 'error',
      'no-label-var': 'error',
      'no-lone-blocks': 'warn',
      'no-lonely-if': 'warn',
      'no-multi-assign': 'error',
      'no-new': 'warn',
      'no-new-func': 'warn',
      'no-new-wrappers': 'error',
      'no-nonoctal-decimal-escape': 'error',
      'no-object-constructor': 'error',
      'no-plusplus': 'error',
      'no-proto': 'error',
      '@typescript-eslint/no-redeclare': 'error',
      'no-return-assign': ['error', 'always'],
      'no-script-url': 'warn',
      'no-undefined': 'error',
      'no-unneeded-ternary': 'warn',
      '@typescript-eslint/no-unused-expressions': 'warn',
      'no-unused-labels': 'warn',
      'no-useless-call': 'warn',
      'no-useless-catch': 'warn',
      'no-useless-computed-key': 'warn',
      'no-useless-concat': 'warn',
      '@typescript-eslint/no-useless-constructor': 'warn',
      'no-useless-escape': 'error',
      'no-useless-rename': 'warn',
      'no-useless-return': 'warn',
      'no-var': 'error',
      'no-void': 'error',
      'no-with': 'error',
      'object-shorthand': 'warn',
      'one-var': ['error', 'never'],
      'operator-assignment': 'warn',
      'prefer-arrow-callback': 'warn',
      'prefer-const': 'warn',
      'prefer-exponentiation-operator': 'warn',
      'prefer-numeric-literals': 'warn',
      'prefer-object-has-own': 'warn',
      'prefer-object-spread': 'warn',
      'prefer-regex-literals': 'warn',
      'prefer-rest-params': 'error',
      'prefer-spread': 'warn',
      'prefer-template': 'warn',
      'preserve-caught-error': 'warn',
      'require-unicode-regexp': ['error', { requireFlag: 'u' }],
      'require-yield': 'warn',
      strict: 'error',
      'symbol-description': 'warn',
      'vars-on-top': 'error',
      yoda: ['warn', 'never', { exceptRange: true }],

      '@typescript-eslint/adjacent-overload-signatures': 'warn',
      '@typescript-eslint/array-type': ['warn', { default: 'array' }],
      '@typescript-eslint/consistent-generic-constructors': 'warn',
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        {
          objectLiteralTypeAssertions: 'never',
          arrayLiteralTypeAssertions: 'never',
        },
      ],
      '@typescript-eslint/method-signature-style': 'error',
      '@typescript-eslint/no-confusing-non-null-assertion': 'warn',
      '@typescript-eslint/no-duplicate-enum-values': 'warn',
      '@typescript-eslint/no-empty-object-type': [
        'error',
        {
          allowInterfaces: 'always',
          allowObjectTypes: 'always',
        },
      ],
      '@typescript-eslint/no-extra-non-null-assertion': 'warn',
      '@typescript-eslint/no-extraneous-class': 'warn',
      '@typescript-eslint/no-import-type-side-effects': 'warn',
      '@typescript-eslint/no-inferrable-types': 'warn',
      '@typescript-eslint/no-invalid-void-type': 'error',
      '@typescript-eslint/no-misused-new': 'warn',
      '@typescript-eslint/no-namespace': 'error',
      '@typescript-eslint/no-non-null-asserted-nullish-coalescing': 'error',
      '@typescript-eslint/no-non-null-asserted-optional-chain': 'error',
      '@typescript-eslint/no-require-imports': 'error',
      '@typescript-eslint/no-this-alias': 'warn',
      '@typescript-eslint/no-unnecessary-parameter-property-assignment': 'warn',
      '@typescript-eslint/no-unnecessary-type-constraint': 'warn',
      '@typescript-eslint/no-unsafe-declaration-merging': 'error',
      '@typescript-eslint/no-unsafe-function-type': 'error',
      '@typescript-eslint/no-useless-empty-export': 'warn',
      '@typescript-eslint/no-wrapper-object-types': 'error',
      '@typescript-eslint/parameter-properties': ['warn', { prefer: 'parameter-property' }],
      '@typescript-eslint/prefer-as-const': 'warn',
      '@typescript-eslint/prefer-for-of': 'warn',
      '@typescript-eslint/prefer-function-type': 'error',
      '@typescript-eslint/prefer-literal-enum-member': 'error',
      '@typescript-eslint/prefer-namespace-keyword': 'error',
      '@typescript-eslint/triple-slash-reference': [
        'error',
        {
          lib: 'never',
          types: 'never',
        },
      ],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs,jsx}'],
    rules: {
      'consistent-return': 'error',

      'dot-notation': 'warn',
      'no-implied-eval': 'warn',
      'no-throw-literal': 'error',
      'prefer-destructuring': 'warn',
      'prefer-promise-reject-errors': 'error',
      'require-await': 'warn',
    },
  },
  {
    files: ['src/**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    rules: {
      // '@typescript-eslint/consistent-return': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/dot-notation': ['warn', { allowIndexSignaturePropertyAccess: true }],
      '@typescript-eslint/no-implied-eval': 'warn',
      '@typescript-eslint/only-throw-error': ['error', { allowThrowingUnknown: false }],
      '@typescript-eslint/prefer-destructuring': 'warn',
      '@typescript-eslint/prefer-promise-reject-errors': 'error',
      '@typescript-eslint/require-await': 'warn',

      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/consistent-type-exports': ['error', { fixMixedExportsWithInlineTypeSpecifier: true }],
      '@typescript-eslint/no-array-delete': 'error',
      '@typescript-eslint/no-base-to-string': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreVoidOperator: true }],
      '@typescript-eslint/no-deprecated': 'warn',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-meaningless-void-operator': ['warn', { checkNever: true }],
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/no-misused-spread': 'error',
      '@typescript-eslint/no-redundant-type-constituents': 'warn',
      '@typescript-eslint/no-unnecessary-boolean-literal-compare': 'warn',
      '@typescript-eslint/no-unnecessary-condition': [
        'warn',
        {
          allowConstantLoopConditions: 'always',
          checkTypePredicates: true,
        },
      ],
      '@typescript-eslint/no-unnecessary-qualifier': 'warn',
      '@typescript-eslint/no-unnecessary-template-expression': 'warn',
      '@typescript-eslint/no-unnecessary-type-assertion': 'warn',
      '@typescript-eslint/no-unnecessary-type-conversion': 'warn',
      // '@typescript-eslint/no-unnecessary-type-parameters': 'error',
      '@typescript-eslint/no-unsafe-enum-comparison': 'error',
      '@typescript-eslint/no-unsafe-unary-minus': 'error',
      '@typescript-eslint/no-useless-default-assignment': 'warn',
      '@typescript-eslint/non-nullable-type-assertion-style': 'warn',
      '@typescript-eslint/prefer-find': 'warn',
      '@typescript-eslint/prefer-includes': 'warn',
      '@typescript-eslint/prefer-nullish-coalescing': 'warn',
      '@typescript-eslint/prefer-readonly': 'warn',
      '@typescript-eslint/prefer-reduce-type-parameter': 'warn',
      '@typescript-eslint/prefer-regexp-exec': 'warn',
      '@typescript-eslint/prefer-return-this-type': 'warn',
      '@typescript-eslint/prefer-string-starts-ends-with': 'warn',
      '@typescript-eslint/related-getter-setter-pairs': 'warn',
      '@typescript-eslint/require-array-sort-compare': 'error',
      '@typescript-eslint/restrict-plus-operands': 'error',
      '@typescript-eslint/return-await': ['error', 'always'],
      '@typescript-eslint/strict-boolean-expressions': 'error',
      '@typescript-eslint/strict-void-return': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': ['warn', { requireDefaultForNonUnion: true }],
      '@typescript-eslint/unbound-method': 'error',
    },
  },
  eslintConfigPrettier,

  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    plugins: { 'id-match': idMatch },
    rules: {
      'id-match/imports-match': ['warn', '^_?(?:(?:[a-z]+|\\d+)(?:[A-Z][a-z]*|\\d+)*)?$'],
      'id-match/vars-match': ['warn', '^_?(?:(?:[a-z]+|[A-Z][a-z]*|\\d+)(?:[A-Z][a-z]*|\\d+)*)?$'],
      'id-match/functions-match': ['warn', '^_?(?:(?:[a-z]+|[A-Z][a-z]*|\\d+)(?:[A-Z][a-z]*|\\d+)*)?$'],
      'id-match/properties-match': ['warn', '^_?(?:(?:[a-z]+|\\d+)(?:[A-Z][a-z]*|\\d+)*)?$'],
      'id-match/classes-match': ['warn', '^_?(?:[A-Z][a-z]*)(?:[A-Z][a-z]*|\\d+)*$'],
      'id-match/members-match': ['warn', '^_?(?:(?:[a-z]+|\\d+)(?:[A-Z][a-z]*|\\d+)*)?$'],
      'id-match/parameters-match': ['warn', '^_?(?:(?:[a-z]+|\\d+)(?:[A-Z][a-z]*|\\d+)*)?$'],
      'id-match/exports-match': ['warn', '^_?(?:(?:[A-Za-z][a-z]*|\\d+)(?:[A-Z][a-z]*|\\d+)*)?$'],
    },
  },
  {
    files: ['**/*.{ts,mts,cts,tsx}'],
    rules: {
      'id-match/interfaces-match': ['warn', '^_?(?:[A-Z][a-z]*)(?:[A-Z][a-z]*|\\d+)*$'],
      'id-match/type-aliases-match': ['warn', '^_?(?:[A-Z][a-z]*)(?:[A-Z][a-z]*|\\d+)*$'],
      'id-match/enumerations-match': ['warn', '^_?(?:[A-Z][a-z]*)(?:[A-Z][a-z]*|\\d+)*$'],
    },
  },

  {
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    languageOptions: { globals: { ...globals.browser, ...tamperMonkey } },
  },
]);
