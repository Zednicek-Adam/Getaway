import { defineConfig } from 'vite';

// Served from https://<user>.github.io/Getaway/, so everything lives under that prefix
export default defineConfig({
    base: '/Getaway/',
    build: { chunkSizeWarningLimit: 900 },
});
