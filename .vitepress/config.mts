import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'

function getModuleSidebar() {
  const contentDir = path.resolve(__dirname, '../content')
  if (!fs.existsSync(contentDir)) return []

  return fs.readdirSync(contentDir)
    .filter((slug) => fs.existsSync(path.join(contentDir, slug, 'meta.json')))
    .map((slug) => {
      const meta = JSON.parse(
        fs.readFileSync(path.join(contentDir, slug, 'meta.json'), 'utf-8')
      )
      return {
        text: `${meta.name} (v${meta.version})`,
        collapsed: false,
        items: [
          { text: '01 – Überblick', link: `/content/${slug}/docs/01-ueberblick` },
          { text: '02 – Nutzer', link: `/content/${slug}/docs/02-nutzer-dokumentation` },
          { text: '03 – Administration', link: `/content/${slug}/docs/03-administration` },
          { text: '04 – Entwicklung', link: `/content/${slug}/docs/04-entwicklung` }
        ]
      }
    })
}

export default defineConfig({
  title: 'SidelineOS',
  description: 'Modulare Open-Source-Plattform für Coaching & Team-Organisation',
  base: '/',
  cleanUrls: true,
  srcExclude: ['README.md', 'content/*/README.md', '**/handshakes/**'],
  ignoreDeadLinks: [
    /handshakes\//
  ],
  themeConfig: {
    logo: '/docs/assets/sidelineos-logo.svg',
    nav: [
      { text: 'Start', link: '/' },
      { text: 'Docs-as-Code Standard', link: '/docs/docs-as-code-standard' }
    ],
    sidebar: getModuleSidebar(),
    search: { provider: 'local' },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/moritztw/SidelineOS' }
    ]
  }
})
