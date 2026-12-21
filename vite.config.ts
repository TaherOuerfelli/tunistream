import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
      },
      devOptions: {
        enabled: true,
      },
      includeAssets: ['favicon.svg', 'favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'Tunistream',
        short_name: 'Tunistream',
        description: 'Watch movies / series / anime and much more',
        theme_color: '#0d121d',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
  assetsInclude: ['**/*.srt'], // Add this line to include .srt files
})

