import { defineConfig } from 'vite';

// Served from https://<user>.github.io/Getaway/, so everything lives under that prefix
export default defineConfig({
    base: '/Getaway/',
    // NO_HMR=1: pages under test don't reload when somebody saves a file
    server: process.env.NO_HMR ? { hmr: false } : {},
    build: { chunkSizeWarningLimit: 900 },
});
