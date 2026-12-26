// Development launcher: npm run dev → tsx dev.ts
// The Express app itself lives in server.ts and is reusable by the Electron desktop app.
import { startServer } from './server.ts';

startServer().catch((err) => {
  console.error('Failed to start HomGuyma server:', err);
  process.exit(1);
});
