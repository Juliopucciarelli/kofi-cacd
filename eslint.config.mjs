// Lint do monorepo. As supressões ficam em ferramentas/checar-supressoes.mjs,
// porque uma diretiva do próprio ESLint silenciaria a regra que a proíbe (BASE-03).
import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const ARQUIVOS_WEB = ['apps/web/**/*.{ts,tsx,js,jsx,mjs}'];

const apenasNoWeb = (configs) =>
  configs.map((config) => ({ ...config, files: config.files ?? ARQUIVOS_WEB }));

// CASCA-03 e N6: cor e medida só por token do design system. Procura em cada texto do arquivo
// hexadecimal, rgb()/hsl() e valor arbitrário do Tailwind (`p-[13px]`); variante `data-[...]:` passa.
const COR_SOLTA = [
  { padrao: /(?<![\w&])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/i, tipo: 'cor hexadecimal' },
  { padrao: /\b(?:rgba?|hsla?)\(/i, tipo: 'cor rgb()/hsl()' },
  { padrao: /(?<![\w-])[\w-]+-\[[^\]\s]+\](?!:)/, tipo: 'valor arbitrário do Tailwind' },
];

const semCorSolta = {
  meta: { type: 'problem', schema: [] },
  create(contexto) {
    const conferir = (no, texto) => {
      const achado = COR_SOLTA.find(({ padrao }) => padrao.test(texto));
      if (achado) {
        contexto.report({ node: no, message: `${achado.tipo} solta: use um token de packages/ui/src/estilos/tokens.css.` });
      }
    };
    return {
      Literal: (no) => typeof no.value === 'string' && conferir(no, no.value),
      TemplateElement: (no) => conferir(no, no.value.raw),
      JSXText: (no) => conferir(no, no.value),
    };
  },
};

export default defineConfig([
  globalIgnores([
    '**/node_modules/**',
    '**/dist/**',
    '**/.next/**',
    '**/coverage/**',
    '**/next-env.d.ts',
    'packages/db/src/gerado/**',
    'ferramentas/exemplos/**',
  ]),
  js.configs.recommended,
  tseslint.configs.strict,
  ...apenasNoWeb(nextVitals),
  ...apenasNoWeb(nextTs),
  {
    // O react fica só em apps/web; a detecção a partir da raiz não o acha.
    settings: { next: { rootDir: 'apps/web/' }, react: { version: '19' } },
  },
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-console': 'error',
    },
  },
  {
    // BASE-02: packages/core só tem regras puras.
    files: ['packages/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@kofi/db', '@kofi/db/*', '@kofi/ui', '@kofi/ui/*', '@kofi/integracoes', '@kofi/integracoes/*'],
              message: 'packages/core não importa db, ui nem integracoes.',
            },
            {
              group: ['next', 'next/*', 'react', 'react/*', 'react-dom', 'react-dom/*'],
              message: 'packages/core não importa next nem react.',
            },
          ],
        },
      ],
    },
  },
  {
    // N10: só consultas/usuarios.ts escreve e lê dados_fiscais_usuario, sempre cifrando.
    files: ['**/*.{ts,tsx}'],
    ignores: ['packages/db/src/consultas/usuarios.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          property: 'dados_fiscais_usuario',
          message: 'Use gravarDadosFiscais/lerDadosFiscais de @kofi/db: os dados fiscais vão cifrados (N10).',
        },
      ],
    },
  },
  {
    // R13: a cifra usa node:crypto e nunca entra no bundle do navegador.
    files: ['apps/web/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [{ name: '@kofi/core/cripto', message: 'A cifra roda só no servidor (apps/web/servidor).' }] },
      ],
    },
  },
  {
    files: ['apps/web/**/*.tsx', 'packages/ui/**/*.tsx'],
    plugins: { kofi: { rules: { 'sem-cor-solta': semCorSolta } } },
    rules: { 'kofi/sem-cor-solta': 'error' },
  },
  {
    // Scripts de ferramenta escrevem no terminal.
    files: ['ferramentas/**/*.mjs', 'scripts/**/*.mjs'],
    rules: { 'no-console': 'off' },
  },
]);
