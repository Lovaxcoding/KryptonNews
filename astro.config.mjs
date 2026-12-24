// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import expressiveCode from 'astro-expressive-code';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://lovaxcoding.github.io',
  base: '/Krypton8s',
  output: 'static',
  trailingSlash: 'always',

  vite: {
    plugins: [tailwindcss()],
  },

  integrations: [
    expressiveCode({
      themes: ['github-dark', 'github-light'],
      useDarkModeMediaQuery: false,

      // Le thème sombre est celui par défaut.
      // Le thème clair est activé par la classe .light sur <html>.
      themeCssSelector: (theme) =>
        theme.type === 'light' ? '.light' : false,

      styleOverrides: {
        borderRadius: '0.75rem',
        codeFontFamily:
          '"JetBrains Mono", "Fira Code", ui-monospace, monospace',
        codeFontSize: '0.875rem',
        codeLineHeight: '1.7rem',
      },
    }),

    mdx(),
  ],
});
