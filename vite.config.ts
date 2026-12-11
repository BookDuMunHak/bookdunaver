import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
const headers = { 'X-Robots-Tag': 'noindex, nofollow' }
export default defineConfig({ base: '/bookdunaver/', plugins: [react(), tailwind()], server: { headers }, preview: { headers } })
