// The storefront's texts travel in one language and without the dashboard's. A key that sits in the wrong file would show as its raw name.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { test } from 'node:test'

const src = join(import.meta.dirname, '../src')
const json = (lang, name) => JSON.parse(readFileSync(join(src, `i18n/locales/${lang}/${name}.json`), 'utf8'))
const files = readdirSync(src, { recursive: true, withFileTypes: true })
  .filter((file) => file.isFile() && /\.tsx?$/.test(file.name))
  .map((file) => ({ path: relative(src, join(file.parentPath, file.name)).replaceAll('\\', '/'), text: readFileSync(join(file.parentPath, file.name), 'utf8') }))

const keysOf = (value, prefix = '') =>
  Object.entries(value).flatMap(([key, inner]) => (inner && typeof inner === 'object' ? keysOf(inner, `${prefix}${key}.`) : [`${prefix}${key}`.replace(/_(zero|one|two|few|many|other)$/, '')]))

for (const name of ['common', 'admin', 'hub', 'hubShop']) {
  test(`${name}: the same keys in Arabic and English`, () => {
    assert.deepEqual([...new Set(keysOf(json('ar', name)))].sort(), [...new Set(keysOf(json('en', name)))].sort())
  })
}

test('no group is in two files', () => {
  assert.equal('admin' in json('ar', 'common'), false)
  const later = Object.keys(json('ar', 'hub'))
  assert.deepEqual(Object.keys(json('ar', 'hubShop')).filter((key) => later.includes(key)), [])
})

test('storefront pages use only the texts they load', () => {
  const shop = json('ar', 'hubShop')
  for (const { path, text } of files) {
    for (const [, group] of text.matchAll(/['"`]hub:(\w+)\./g)) assert.ok(group in shop, `${path} uses hub:${group}, which only partner pages load`)
  }
  for (const path of ['components/partners/PartnerBand.tsx', 'components/partners/ExampleTicket.tsx']) {
    const { text } = files.find((file) => file.path === path)
    for (const [, group] of text.matchAll(/\bt\('(\w+)/g)) assert.ok(group in shop, `${path} uses ${group}`)
  }
})

test('returns are promised for 14 days everywhere', () => {
  for (const [lang, late] of [['ar', /إرجاع[^"]{0,20}30/], ['en', /(30.?day[^"]{0,12}return|return[^"]{0,12}30 day)/i]]) {
    const { productDetail, cart } = json(lang, 'common')
    assert.match(productDetail.promo.title, /14/)
    assert.match(cart.trust.easyReturns, /14/)
    assert.doesNotMatch(JSON.stringify(json(lang, 'common')), late)
  }
})

test('zone names are Arabic', () => {
  const zones = json('ar', 'zones')
  assert.equal(zones.Cairo, 'القاهرة')
  for (const [name, arabic] of Object.entries(zones)) assert.match(arabic, /[\u0600-\u06FF]/, name)
})
