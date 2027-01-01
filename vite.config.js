import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 相对路径构建，直接兼容 GitHub Pages 任意仓库子路径
export default defineConfig({
  base: './',
  plugins: [vue()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
})
