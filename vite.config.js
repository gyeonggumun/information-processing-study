import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react(), {
    name: 'release-checks',
    apply: 'build',
    configResolved({ env }) {
      if (process.env.VERCEL_ENV !== 'production') return;
      const url = env.VITE_SUPABASE_URL;
      const key = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
      if (!URL.canParse(url) || new URL(url).protocol !== 'https:') {
        throw new Error('운영 VITE_SUPABASE_URL에 HTTPS 프로젝트 주소를 설정하세요.');
      }
      if (!key || key.startsWith('sb_secret_')) {
        throw new Error('운영 VITE_SUPABASE_PUBLISHABLE_KEY에 공개 키를 설정하세요.');
      }
    },
    transformIndexHtml() {
      const sha = process.env.VERCEL_GIT_COMMIT_SHA;
      if (!/^[a-f0-9]{40}$/.test(sha)) return;
      return [{ tag: 'meta', attrs: { name: 'app-revision', content: sha } }];
    },
  }],
});
