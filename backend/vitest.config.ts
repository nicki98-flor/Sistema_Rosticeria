import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';
import * as os from 'os';
import * as path from 'path';

export default defineConfig({
  cacheDir: path.join(os.tmpdir(), 'vitest-rosticeria'),
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
  },
});
