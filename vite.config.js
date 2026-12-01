import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

export default defineConfig({
  base: './',
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        require: [],
        resource: {},
        match: ['*://*/*'],
        'run-at': 'document-start',
        connect: [],
      },
      clientAlias: '#GM',
    }),
  ],
  resolve: {
    extensions: [],
  },
  json: {
    stringify: false,
  },
  clearScreen: false,

  server: {
    forwardConsole: false,

    open: false,
  },

  build: {
    systemjs: 'inline',
  },
});
