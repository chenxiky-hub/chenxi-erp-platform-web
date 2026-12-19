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
    host: '127.0.0.1',  // 显式 IPv4：Windows 上 vite 默认可能只绑 [::1]（IPv6），浏览器解析 localhost→127.0.0.1 会连不上
    // 允许 cpolar 穿透域名访问（真实 OAuth2 联调用；免费版随机域名，必要时更新）
    allowedHosts: true,
    proxy: {
      // 采购域走 18081，其余走 iam 18080
      // 注意：/api/pr 是「前缀匹配」，会吞掉 /api/product！必须用正则锚定路径边界
      '^/api/pr(/|$)': {
        target: 'http://localhost:18081',
        changeOrigin: true
      },
      '/api/po': {
        target: 'http://localhost:18081',
        changeOrigin: true
      },
      '/api/req': {
        target: 'http://localhost:18081',
        changeOrigin: true
      },
      '/api/approval': {
        target: 'http://localhost:18083',
        changeOrigin: true
      },
      '/api/product': {
        target: 'http://localhost:18082',
        changeOrigin: true
      },
      '/api/masterdata': {
        target: 'http://localhost:18082',
        changeOrigin: true
      },
      '/api': {
        target: 'http://localhost:18080',
        changeOrigin: true
      }
    }
  }
})
