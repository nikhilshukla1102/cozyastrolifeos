import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import { createHash } from 'node:crypto';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'cozyastro-offline',
        apply: 'build',
        closeBundle(error?: Error) {
          const dir = path.resolve(import.meta.dirname,'dist');
          if (error || !fs.existsSync(path.join(dir,'assets'))) return;
          const files=['/index.html','/manifest.webmanifest','/cozy.svg','/third-party-readings.txt',...fs.readdirSync(path.join(dir,'assets')).filter(file=>/\.(js|css|woff2)$/.test(file)).map(file=>'/assets/'+file)];
          const images = path.resolve(import.meta.dirname, 'src/assets/images');
          if(fs.existsSync(images)){
            for (const item of fs.readdirSync(images)) {
              if (/\.(jpg|png|svg|webp)$/i.test(item)) files.push('/src/assets/images/'+item);
            }
          }
          const hash=createHash('sha256');
          const code=fs.readFileSync('offline-worker.js','utf8');
          for(const file of files) hash.update(fs.readFileSync(path.join(file.startsWith('/src/')?import.meta.dirname:dir,file)));
          const version=hash.update(code).digest('hex').slice(0,16);
          fs.writeFileSync(path.join(dir,'sw.js'), 'const version="cozyastro-v'+version+'", files='+JSON.stringify(files)+';\n'+code);
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
