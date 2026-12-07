import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // The browser only ever talks to one URL: /graphql. Vite forwards it to the gateway.
    proxy: { '/graphql': 'http://localhost:4000' },
  },
});
