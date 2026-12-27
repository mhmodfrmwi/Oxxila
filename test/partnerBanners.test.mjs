// The public partners banners, rendered for real in both languages: no sample codes, and every number from the programme settings.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { createInstance } from 'i18next'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

process.env.BASE_URL ||= 'http://localhost/api/v1'
const root = join(import.meta.dirname, '..')
const json = (lang, name) => JSON.parse(readFileSync(join(root, `src/i18n/locales/${lang}/${name}.json`), 'utf8'))
/** The storefront's part and the partner pages' part, as the app merges them. */
const hub = (lang) => ({ ...json(lang, 'hub'), ...json(lang, 'hubShop') })

/** Letters then a number, the way partner codes look: NADA10, SARA25. */
const CODE = /(?<![A-Za-z0-9_#-])[A-Z]{3,}\d{1,3}(?![A-Za-z0-9_-])/g
/** Look like a code and are not one. */
const NOT_CODES = new Set(['SPF50', 'SPF30', 'EAN13', 'SHA256', 'SHA1', 'UTF8', 'WEBP2'])
const codesIn = (text) => (text.match(CODE) ?? []).filter((word) => !NOT_CODES.has(word))

let vite
let view
before(async () => {
  vite = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
  const load = (path) => vite.ssrLoadModule(path)
  const [{ PartnerBandView }, { ProgramHero }, { I18nextProvider }, { MemoryRouter }] = await Promise.all([
    load('/src/components/partners/PartnerBand.tsx'), load('/src/components/partners/ProgramHero.tsx'), import('react-i18next'), import('react-router-dom'),
  ])
  view = async (name, lang, props) => {
    const i18n = createInstance()
    await i18n.init({ lng: lang, resources: { [lang]: { hub: hub(lang), common: json(lang, 'common') } }, defaultNS: 'common', interpolation: { escapeValue: false } })
    const Component = name === 'band' ? PartnerBandView : ProgramHero
    const html = renderToStaticMarkup(createElement(I18nextProvider, { i18n }, createElement(MemoryRouter, null, createElement(Component, props))))
    return { html, text: html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') }
  }
})
after(() => vite?.close())

const program = (over = {}) => ({
  applicationsOpen: true,
  tiers: [{ key: 'basic', nameAr: 'أساسي', nameEn: 'Basic', minMonthlySales: 0, commissionRate: 17 }],
  discount: { type: 'percentage', value: 13 },
  minWithdrawal: 500, reviewDays: 3, reapplyDays: 30, payoutDays: 3, returnDays: 14,
  ...over,
})
const PHRASE = { ar: 'كود خصم باسمك', en: 'A code in your name' }

for (const lang of ['ar', 'en']) {
  for (const name of ['band', 'hero']) {
    test(`${name} (${lang}): the ticket holds the phrase, no code, and the live discount`, async () => {
      const { html, text } = await view(name, lang, { program: program() })
      assert.match(html, new RegExp(`pp-tk-code phrase">${PHRASE[lang]}<`))
      assert.deepEqual(codesIn(text), [])
      assert.ok(text.includes('13%'), text)
      const other = await view(name, lang, { program: program({ discount: { type: 'fixed', value: 75 } }) })
      assert.ok(other.text.includes('75') && !other.text.includes('%'), other.text)
    })
  }

  test(`dashboard texts and placeholders win, empty ones fall back (${lang})`, async () => {
    const L = lang === 'ar' ? 'Ar' : 'En'
    const banners = {
      home: { enabled: true, showCode: false, image: 'https://cdn/x.webp', [`title1${L}`]: 'New {discount} / {rate}', [`title2${L}`]: '  ' },
      page: { showCode: true, image: '', averageOrder: 450 },
    }
    const { html, text } = await view('band', lang, { program: program({ banners }) })
    assert.ok(text.includes('New 13% / 17%'), text)
    assert.ok(text.includes(hub(lang).band.title2))
    assert.ok(html.includes('https://cdn/x.webp'))
    assert.ok(!html.includes('pp-tk-code'), 'the ticket is switched off')
  })
}

test('before the programme has loaded, no ticket and no numbers are guessed', async () => {
  const { html, text } = await view('hero', 'ar', { program: null })
  assert.ok(!html.includes('pp-tk-code'))
  assert.ok(!/\d/.test(text), text)
})

const files = (dir) => readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && /\.(tsx?|json|html)$/.test(f.name))
  .map((f) => join(f.parentPath, f.name))

test('no sample code is written anywhere in the source or the translations', () => {
  const found = [...files('src'), join(root, 'index.html')].flatMap((file) => codesIn(readFileSync(file, 'utf8')).map((code) => `${file.slice(root.length + 1)}: ${code}`))
  assert.deepEqual(found, [])
})

test('no code is built from a word and a number, like `NADA${discount}`', () => {
  const found = files('src').filter((file) => /[`'"][A-Z]{3,}(\$\{|['"]\s*\+)/.test(readFileSync(file, 'utf8'))).map((file) => file.slice(root.length + 1))
  assert.deepEqual(found, [])
})

test('public partner texts carry no typed percentage', () => {
  for (const lang of ['ar', 'en']) {
    const { band, program: page, codeInName } = hub(lang)
    assert.doesNotMatch(JSON.stringify({ band, page, codeInName }), /[\d٠-٩]\s*[%٪]|[%٪]\s*[\d٠-٩]/)
  }
})
