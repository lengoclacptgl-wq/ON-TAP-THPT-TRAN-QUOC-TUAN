import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function contentIndexPlugin(): Plugin {
  const scriptPath = path.resolve(__dirname, 'scripts/build-content-index.mjs');
  const contentDir = path.resolve(__dirname, 'content');
  let timer: ReturnType<typeof setTimeout> | null = null;

  const rebuild = () => {
    try {
      execFileSync(process.execPath, [scriptPath], { stdio: 'inherit' });
    } catch (err) {
      console.error('[content-index] Lỗi khi cập nhật chỉ mục nội dung:', err);
    }
  };

  return {
    name: 'kntt-content-index-plugin',
    configureServer(server) {
      server.watcher.add(contentDir);
      const triggerRebuild = (filePath: string) => {
        if (!filePath.startsWith(contentDir)) return;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          rebuild();
        }, 150);
      };
      server.watcher.on('add', triggerRebuild);
      server.watcher.on('change', triggerRebuild);
      server.watcher.on('unlink', triggerRebuild);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), contentIndexPlugin()],
  server: {
    port: 5173,
    fs: {
      allow: ['.'],
    },
  },
});
