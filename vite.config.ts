import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Let ngrok tunnels reach the dev server (Vite blocks unknown hosts by default). The leading dot
    // allows any subdomain, so a new random tunnel name works without editing this again.
    // `vite preview` uses the same list unless preview.allowedHosts is set.
    allowedHosts: ['.ngrok-free.dev', '.ngrok-free.app', '.ngrok.app', '.ngrok.io'],
  },
  build: {
    // The library file (React, three.js and its add-ons) is ~1.4 MB, ~390 KB compressed. That's
    // expected for a 3D site, and it stays cached between deploys, so only warn if it grows past this.
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      // Three pages: the gallery, the viewer and the editor.
      input: { gallery: 'index.html', main: 'view.html', editor: 'editor.html' },
      output: {
        // Libraries go in their own files, so browsers keep them cached when only the app code changes.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/](three|three-stdlib|@react-three|camera-controls|troika|maath)/ },
            { name: 'vendor', test: /node_modules/ },
          ],
        },
      },
    },
  },
})
