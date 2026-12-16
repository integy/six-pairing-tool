import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs'

// src/data/missions.json is the single source of truth for mission data.
// Emitting a copy lets the static 11th-missions.html page read the same file.
const missions = JSON.parse(
  readFileSync(new URL('./src/data/missions.json', import.meta.url), 'utf8'),
)
const layouts = JSON.parse(
  readFileSync(new URL('./src/data/layouts.json', import.meta.url), 'utf8'),
)

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'emit-missions-json',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'missions.json',
          source: JSON.stringify(missions, null, 2),
        })
        this.emitFile({
          type: 'asset',
          fileName: 'layouts.json',
          source: JSON.stringify(layouts),
        })
      },
    },
  ],
})
