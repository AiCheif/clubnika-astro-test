import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://aicheif.github.io',
  base: process.env.ASTRO_BASE || '/clubnika-astro-test',
  trailingSlash: 'always',
});