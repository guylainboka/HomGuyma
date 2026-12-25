// Standalone test entry for the BUNDLED server (same bundling as the Electron main process).
// Used to verify the packaged server + SQLite works outside Electron, headlessly.
process.env.NODE_ENV = 'production';
const port = Number(process.env.HOMGUY_PORT) || 3117;

async function main() {
  const { startServer } = await import('../server');
  const { port: realPort } = await startServer({ port, host: '127.0.0.1' });
  console.log(`TEST_SERVER_READY port=${realPort}`);
}

main().catch((err) => {
  console.error('Test server failed:', err);
  process.exit(1);
});
