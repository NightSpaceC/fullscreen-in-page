import pino from 'pino/browser';

const logger = import.meta.env.DEV
  ? pino({
      level: 'trace',
      browser: {
        asObjectBindingsOnly: true,
      },
      transport: {
        target: 'pino-pretty',
      },
    })
  : pino({
      browser: {
        asObjectBindingsOnly: true,
      },
    });
export default logger;
