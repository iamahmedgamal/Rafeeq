import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Preview-only config: the dashboard's own build is untouched.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { 'lucide-react': '/src/admin/lucideStub.jsx' } },
})
