import { defineConfig } from 'vite';

// Match the GitHub Pages project path in development and production.
// build:portable overrides it with relative URLs for other static hosts.
export default defineConfig({
  base: '/Getaway/',
});
