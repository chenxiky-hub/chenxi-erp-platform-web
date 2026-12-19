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
      // 统一入口：全部走网关 8080（网关内部路由四域：iam/procurement/product/approval）
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      }
    }
  }
})
