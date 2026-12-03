import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' makes the build work from any sub-path (GitHub Pages serves it at /<repo>/)
export default defineConfig({
  base: './',
  plugins: [react()],
});
