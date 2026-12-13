import { config } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function start() {
  await connectDatabase();
  const server = createApp().listen(config.port, () => {
    console.log(`TenantOS Module 4 API running on http://localhost:${config.port} (${config.env})`);
  });

  // Close cleanly when the process is stopped (Ctrl+C)
  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down…`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error(`\nCould not start the server: ${err.message}`);
  if (/ECONNREFUSED|ServerSelection/i.test(err.message)) {
    console.error('MongoDB is not reachable. Start MongoDB, or check MONGODB_URI in backend/.env.');
  }
  process.exit(1);
});
