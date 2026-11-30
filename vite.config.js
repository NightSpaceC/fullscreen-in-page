import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

export default defineConfig({
  base: './',
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        match: [],
        require: [],
        resource: {},
        connect: [],
      },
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
