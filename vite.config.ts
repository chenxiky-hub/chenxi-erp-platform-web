import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 5174,
    // 允许 cpolar 穿透域名访问（真实 OAuth2 联调用；免费版随机域名，必要时更新）
    allowedHosts: true,
    proxy: {
      // 采购域走 18081，其余走 iam 18080
      '/api/po': {
        target: 'http://localhost:18081',
        changeOrigin: true
      },
      '/api': {
        target: 'http://localhost:18080',
        changeOrigin: true
      }
    }
  }
})
