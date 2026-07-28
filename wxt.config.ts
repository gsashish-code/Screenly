import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Screenly — Screen & Cam Recorder',
    description:
      'Record your browser tab or screen with an optional webcam bubble overlay, like Loom.',
    permissions: ['tabCapture', 'storage', 'activeTab', 'tabs'],
  },
});
