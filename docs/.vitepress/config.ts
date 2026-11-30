import { defineConfig } from 'vitepress';
import tricksSidebar from './tricks-sidebar.json' with { type: 'json' };

const APP = 'https://horizonrl.github.io/stick-craft/';

export default defineConfig({
  title: 'Stickcraft Docs',
  description: 'Learn FPV tricks stick by stick: guides, the trick reference and how Stickcraft works.',
  base: '/stick-craft/docs/',
  outDir: '../dist/docs',
  cleanUrls: false,
  lastUpdated: true,
  sitemap: { hostname: 'https://horizonrl.github.io/stick-craft/docs/' },
  appearance: 'dark',
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/stick-craft/docs/logo.svg' }],
    ['meta', { name: 'theme-color', content: '#06141a' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:image', content: 'https://horizonrl.github.io/stick-craft/docs/screens/fpv.jpg' }],
  ],
  themeConfig: {
    logo: '/logo.svg',
    siteTitle: 'Stickcraft',
    nav: [
      { text: 'Guide', link: '/guide/getting-started', activeMatch: '/guide/' },
      { text: 'Tricks', link: '/tricks/', activeMatch: '/tricks/' },
      { text: 'Reference', link: '/reference/architecture', activeMatch: '/reference/' },
      { text: 'Open the app', link: APP },
    ],
    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Getting started', link: '/guide/getting-started' },
            { text: 'Connect your radio', link: '/guide/connect-radio' },
            { text: 'Reading a trick', link: '/guide/reading-a-trick' },
            { text: 'Practice mode', link: '/guide/practice' },
            { text: 'Training plan', link: '/guide/training-plan' },
            { text: 'FAQ & troubleshooting', link: '/guide/faq' },
          ],
        },
      ],
      '/tricks/': tricksSidebar,
      '/reference/': [
        {
          text: 'How it works',
          items: [
            { text: 'Architecture', link: '/reference/architecture' },
            { text: 'Flight model', link: '/reference/flight-model' },
            { text: 'Authoring tricks', link: '/reference/authoring' },
            { text: 'Development', link: '/reference/development' },
          ],
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/HorizonRL/stick-craft' }],
    search: { provider: 'local' },
    outline: { level: [2, 3] },
    footer: {
      message: 'Fly responsibly and follow your local drone laws.',
      copyright: '© 2026 HorizonRL. All rights reserved.',
    },
  },
});
