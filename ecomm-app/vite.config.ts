import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import dotenv from 'dotenv'
import { defineConfig, type Plugin } from 'vite'

dotenv.config()

const resolvedBackendUrl =
  process.env.BASE_URL ?? process.env.API_URL ?? 'http://16.179.215.71'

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
        return [
          `export const BASE_URL = ${JSON.stringify(resolvedBackendUrl)};`,
          `export const API_URL = ${JSON.stringify(resolvedBackendUrl)};`,
        ].join('\n')
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  envPrefix: ['VITE_', 'API_', 'BASE_'],
  define: {
    'process.env.BASE_URL': JSON.stringify(resolvedBackendUrl),
    'process.env.API_URL': JSON.stringify(resolvedBackendUrl),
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
