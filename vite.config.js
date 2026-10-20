import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: 'demo',
  plugins: [react()],
  // Library source uses JSX inside .js files (webpack/babel handles this for the build).
  oxc: {
    include: /\.(js|jsx|ts|tsx)$/,
    exclude: /node_modules/,
    lang: 'jsx',
  },
  optimizeDeps: {
    rolldownOptions: {
      moduleTypes: { '.js': 'jsx' },
    },
  },
  resolve: {
    alias: {
      '@xinosolutions/react-datatable': path.resolve(__dirname, 'src/index.js'),
    },
  },
  server: {
    fs: {
      allow: [__dirname],
    },
  },
});
