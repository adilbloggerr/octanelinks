// Hostinger's LiteSpeed loader uses require(); start ESM asynchronously.
void import('./apps/web/server.ts').catch(error => {
  console.error('[server] startup failed', error);
  process.exitCode = 1;
});
