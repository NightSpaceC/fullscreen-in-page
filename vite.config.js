import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

export default defineConfig({
  base: './',
  plugins: [
    monkey({
      entry: 'src/main.ts',
      userscript: {
        // 页面上下文执行（无沙箱），hook 才能被站点代码感知。
        grant: 'none',
        'run-at': 'document-start',
        match: ['*://*/*'],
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
