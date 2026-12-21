import { defineConfig } from 'vitepress'
import fs from 'node:fs'
import path from 'node:path'

interface ModuleMeta {
  slug: string
  name: string
  version: string
}

const SECTIONS = [
  { key: '01-ueberblick', title: '01 – Überblick' },
  { key: '02-nutzer-dokumentation', title: '02 – Nutzer Dokumentation' },
  { key: '03-administration', title: '03 – Administration' },
  { key: '04-entwicklung', title: '04 – Entwicklung' }
]

const CURRENT_BASE = process.env.VP_BASE || '/'
const CURRENT_VERSION = process.env.VP_VERSION || 'dev (main)'

function getVersionNav() {
  const versionsFile = path.resolve(__dirname, 'versions.json')
  if (!fs.existsSync(versionsFile)) {
    return { text: `Version: ${CURRENT_VERSION}`, items: [{ text: 'dev (main)', link: '/' }] }
  }
  const versions: Array<{ text: string; link: string }> = JSON.parse(
    fs.readFileSync(versionsFile, 'utf-8')
  )
  return {
    text: `Version: ${CURRENT_VERSION}`,
    items: versions.map((v) => ({
      text: v.text,
      link: v.link,
      target: '_self' // erzwingt echten Seitenwechsel zwischen den Sub-Builds
    }))
  }
}

function getModules(): ModuleMeta[] {
  const contentDir = path.resolve(__dirname, '../content')
  if (!fs.existsSync(contentDir)) return []

  const modules = fs.readdirSync(contentDir)
    .filter((slug) => fs.existsSync(path.join(contentDir, slug, 'meta.json')))
    .map((slug) => {
      const meta = JSON.parse(
        fs.readFileSync(path.join(contentDir, slug, 'meta.json'), 'utf-8')
      )
      return {
        slug,
        name: meta.name || slug,
        version: meta.version || ''
      }
    })

  return modules.sort((a, b) => {
    if (a.slug === 'core') return -1
    if (b.slug === 'core') return 1
    return a.name.localeCompare(b.name, 'de')
  })
}

function getSectionSidebar() {
  const contentDir = path.resolve(__dirname, '../content')
  const modules = getModules()

  return SECTIONS.map((section) => {
    const items = modules
      .filter((mod) =>
        fs.existsSync(path.join(contentDir, mod.slug, 'docs', `${section.key}.md`))
      )
      .map((mod) => {
        const subDir = path.join(contentDir, mod.slug, 'docs', section.key)
        const subItems = fs.existsSync(subDir) && fs.statSync(subDir).isDirectory()
          ? fs.readdirSync(subDir)
              .filter((f) => f.endsWith('.md'))
              .map((f) => {
                const baseName = f.replace(/\.md$/, '')
                return {
                  text: baseName,
                  link: `/content/${mod.slug}/docs/${section.key}/${baseName}`
                }
              })
          : []

        return {
          text: mod.version ? `${mod.name} (v${mod.version})` : mod.name,
          link: `/content/${mod.slug}/docs/${section.key}`,
          ...(subItems.length > 0 ? { collapsed: true, items: subItems } : {})
        }
      })

    return {
      text: section.title,
      collapsed: false,
      items
    }
  })
}

export default defineConfig({
  title: 'SidelineOS',
  description: 'Modulare Open-Source-Plattform für Coaching & Team-Organisation',
  base: CURRENT_BASE,
  cleanUrls: true,
  srcExclude: ['README.md', 'content/*/README.md', '**/handshakes/**', 'llms*.md'],
  ignoreDeadLinks: [
    /handshakes\//,
    /\.\.\/deploy\//,
    /Dockerfile/
  ],
  buildEnd(siteConfig) {
    const rootDir = path.resolve(__dirname, '..')

    const src = path.join(rootDir, 'docs/assets/sidelineos-logo.svg')
    const destDir = path.join(siteConfig.outDir, 'docs/assets')
    if (fs.existsSync(src)) {
      fs.mkdirSync(destDir, { recursive: true })
      fs.copyFileSync(src, path.join(destDir, 'sidelineos-logo.svg'))
    }

    for (const file of fs.readdirSync(rootDir)) {
      if (/^llms.*\.(md|txt)$/i.test(file)) {
        const fullPath = path.join(rootDir, file)
        if (fs.statSync(fullPath).isFile()) {
          fs.copyFileSync(fullPath, path.join(siteConfig.outDir, file))
        }
      }
    }
  },
  themeConfig: {
    logo: '/docs/assets/sidelineos-logo.svg',
    nav: [
      { text: 'Start', link: '/' },
      { text: 'Überblick', link: '/content/core/docs/01-ueberblick' },
      { text: 'Nutzer', link: '/content/core/docs/02-nutzer-dokumentation' },
      { text: 'Admin', link: '/content/core/docs/03-administration' },
      { text: 'Entwicklung', link: '/content/core/docs/04-entwicklung' },
      getVersionNav()
    ],
    sidebar: getSectionSidebar(),
    search: { provider: 'local' },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/moritztw/SidelineOS' }
    ]
  }
})
