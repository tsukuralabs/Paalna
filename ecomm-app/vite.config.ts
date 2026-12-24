import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import dotenv from 'dotenv'
import { defineConfig, type Plugin } from 'vite'

dotenv.config()

function envModulePlugin(): Plugin {
  const virtualId = '@env'
  const resolvedVirtualId = '\0@env'

  return {
    name: 'virtual-env-module',
    resolveId(id) {
      if (id === virtualId) return resolvedVirtualId
    },
    load(id) {
      if (id === resolvedVirtualId) {
        const apiUrl = process.env.API_URL ?? 'https://localhost:4000'
        return `export const API_URL = ${JSON.stringify(apiUrl)};\n`
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  envPrefix: ['VITE_', 'API_'],
  define: {
    'process.env.API_URL': JSON.stringify(
      process.env.API_URL ?? 'https://localhost:4000',
    ),
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    envModulePlugin(),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
})
