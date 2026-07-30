import { BackgroundApp } from './app';

const app = new BackgroundApp();

void app.start().catch((error: unknown) => {
  console.error('[VisualAgent] background failed to start', error);
});

export { app };
