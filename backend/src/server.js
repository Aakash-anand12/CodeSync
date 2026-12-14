import { createServer } from './createServer.js';
import { env } from './config/env.js';

const { httpServer, close } = createServer();

httpServer.listen(env.port, () => {
  console.log(`CodeSync backend running on http://localhost:${env.port} (${env.nodeEnv})`);
  console.log(`Allowed frontend origin(s): ${env.clientOrigins.join(', ')}`);
});

httpServer.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${env.port} is already in use. Stop the other process or change PORT in backend/.env.`);
    process.exit(1);
  }
  throw err;
});

// Graceful shutdown (Ctrl+C locally, SIGTERM on Render)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    console.log(`\n${signal} received, shutting down...`);
    await close();
    process.exit(0);
  });
}
