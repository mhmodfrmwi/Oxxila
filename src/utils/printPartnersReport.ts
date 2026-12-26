// src/utils/printPartnersReport.ts — the partners report as a page ready to print or save as PDF. The browser draws the
// Arabic itself, so letters stay joined and in order.
import logoWordmark from '../assets/Oxxila.svg'
import { rankPartners } from '../components/admin/partners/report/ranking'
import type { PartnersReport, ProfitLine } from '../types/partner'
import { formatMoney } from './formatProductPrice'

type T = (key: string, options?: Record<string, unknown>) => string

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c])

export function partnersReportHtml(report: PartnersReport, t: T, lang: string, logo: string): string {
  const ar = lang === 'ar'
  const money = (n: number) => esc(formatMoney(n, lang))
  const num = (n: number) => new Intl.NumberFormat('en-US').format(n)
  const pct = (n: number | null | undefined) => (n == null ? '—' : `<bdi dir="ltr">${n}%</bdi>`)
  const net = (p: { net?: number | null } | undefined) => (p?.net == null ? `<span class="warn">${esc(t('report.incomplete'))}</span>` : `<b class="${p.net < 0 ? 'minus' : ''}">${money(p.net)}</b>`)
  const table = (title: string, note: string, heads: string[], rows: string[][]) =>
    rows.length
      ? `<section><h2>${esc(title)}</h2>${note ? `<p class="note">${esc(note)}</p>` : ''}<table><thead><tr>${heads.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`
      : ''
  const col = (key: string) => t(`report.col.${key}`)
  const { totals, profit, period } = report

  const cards: [string, string][] = [
    [t('report.print.sales'), money(totals.sales)],
    [t('report.print.share'), pct(totals.share)],
    [t('report.print.orders'), num(totals.orders)],
    [t('report.print.owed'), money(totals.total)],
    [t('report.print.paid'), money(totals.paid)],
    ...(profit ? ([[t('report.profit.net'), net(profit)]] as [string, string][]) : []),
  ]
  const lines: (keyof ProfitLine)[] = ['goods', 'commission', 'rewards', 'points', 'free', 'shipping']
  const profitRows = profit
    ? [
        [esc(t('report.profit.sales')), money(profit.sales)],
        ...lines.map((key) => {
          const partial = key in profit.partial && profit.partial[key as keyof typeof profit.partial]
          return [`${esc(t(`report.profit.${key}`))}${partial ? ` <span class="warn">${esc(t('report.partial'))}</span>` : ''}`, profit[key] || !partial ? `<bdi>${money(-(profit[key] as number) || 0)}</bdi>` : '—']
        }),
        [`<b>${esc(t('report.profit.net'))}</b>`, net(profit)],
        [esc(t('report.roi')), pct(profit.roi)],
      ]
    : []
  const amount = (p: ProfitLine, key: keyof ProfitLine) => (key in p.partial && p.partial[key as keyof typeof p.partial] ? `<span class="warn">${esc(t('report.incomplete'))}</span>` : `<bdi>${money(key === 'sales' ? p.sales : -(p[key] as number) || 0)}</bdi>`)
  const splitRows = profit
    ? [
        ...(['sales', ...lines] as (keyof ProfitLine)[]).map((key) => [esc(t(`report.profit.${key}`)), amount(profit.realised, key), amount(profit.expected, key), amount(profit, key)]),
        [`<b>${esc(t('report.profit.net'))}</b>`, net(profit.realised), net(profit.expected), net(profit)],
      ]
    : []
  const missing = profit?.missing.products.length ? `${t('report.profit.noCost', { count: profit.missing.products.length, n: num(profit.missing.products.length) })}: ${profit.missing.products.map((p) => (ar ? p.nameAr || p.nameEn : p.nameEn || p.nameAr)).join(ar ? '، ' : ', ')}` : ''
  const active = rankPartners(report.ranking, 'sales').filter((r) => r.orders || r.total || r.quality || r.visits || r.profit?.paid)

  return `<!DOCTYPE html>
<html lang="${ar ? 'ar' : 'en'}" dir="${ar ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap">
<title>${esc(t('report.print.file'))} ${esc(period.start)} ${esc(period.end)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#eceaf5;color:#1f1b3d;font:13px/1.6 "IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
main{max-width:1000px;margin:20px auto;background:#fff;border-radius:16px;padding:28px 32px}
header{display:flex;justify-content:space-between;align-items:center;gap:20px;border-bottom:2px solid #7b65fb;padding-bottom:16px}header img{height:26px}
h1{margin:0;font-size:21px}h2{margin:0 0 6px;font-size:15px}p{margin:0}.note{color:#5c5980;font-size:12px;margin-bottom:8px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:18px}.cards div{background:#f7f6fd;border:1px solid #e4e0f3;border-radius:12px;padding:10px 14px}.cards div>span{display:block;color:#5c5980;font-size:12px}.cards strong{font-size:17px}
section{margin-top:22px}table{width:100%;border-collapse:collapse;font-size:12px}th,td{padding:7px 8px;text-align:start;border-bottom:1px solid #e4e0f3}th{background:#f0edff;font-weight:600}tr{break-inside:avoid}thead{display:table-header-group}h2{break-after:avoid}
.warn{color:#8a6a00;background:#fdf6d8;border-radius:6px;padding:1px 6px;font-size:11px;white-space:nowrap}.minus{color:#c02b2b}footer{margin-top:22px;color:#5c5980;font-size:11px}
.bar{position:sticky;top:0;text-align:center;padding:12px;background:#eceaf5}.bar button{font:inherit;font-weight:600;color:#fff;background:#6a53ee;border:0;border-radius:12px;padding:10px 26px;cursor:pointer}
@page{size:A4;margin:12mm}@media print{body{background:#fff}main{margin:0;padding:0;max-width:none;border-radius:0}.bar{display:none}}
</style></head><body>
<div class="bar"><button onclick="window.print()">${esc(t('report.print.button'))}</button></div>
<main><header><div><h1>${esc(t('report.print.title'))}</h1><p class="note">${esc(t('report.print.period', { from: `\u2066${period.start}\u2069`, to: `\u2066${period.end}\u2069` }))}</p></div><img src="${esc(logo)}" alt="Oxxila"></header>
<div class="cards">${cards.map(([label, value]) => `<div><span>${esc(label)}</span><strong>${value}</strong></div>`).join('')}</div>
${profit ? table(t('report.profit.title'), missing, [t('report.print.line'), t('report.print.amount')], profitRows) : ''}
${profit ? table(t('report.split.title'), t('report.split.how'), [t('report.print.line'), t('report.split.realised'), t('report.split.expected'), t('report.split.total')], splitRows) + table(t('report.split.orders'), '', [t('report.split.state'), col('orders'), col('sales'), col('commission')], report.standing.map((s) => [esc(t(`report.split.${s.state}`)), num(s.orders), money(s.sales), money(s.commission)])) : ''}
${table(
  t('report.ranking'),
  t('report.byHelp.sales'),
  ['#', col('partner'), col('orders'), col('sales'), col('total'), ...(profit ? [col('net'), col('roi')] : []), col('stars'), col('conversion')],
  active.map((r, i) => [String(i + 1), esc(r.name), num(r.orders), money(r.sales), money(r.total), ...(profit ? [net(r.profit), pct(r.profit?.roi)] : []), r.quality?.stars == null ? '—' : `<bdi dir="ltr">${r.quality.stars} / 5</bdi>`, pct(r.visits?.conversion)]),
)}
${table(
  t('report.campaigns'),
  t('report.campaignsHelp'),
  [col('campaign'), col('partners'), col('orders'), col('sales'), col('cash'), ...(profit ? [col('free'), col('net'), col('roi')] : [])],
  report.campaigns.map((c) => [esc(ar ? c.titleAr : c.titleEn), num(c.partners), num(c.orders), money(c.sales), money(c.cash), ...(profit ? [money(c.free ?? 0), net(c), pct(c.roi)] : [])]),
)}
<footer>${esc(profit ? t('report.profit.how') : t('report.print.foot'))}</footer></main></body></html>`
}

/** Opens the page in a new window. False when the browser blocked it. */
export function printPartnersReport(report: PartnersReport, t: T, lang: string): boolean {
  const url = URL.createObjectURL(new Blob([partnersReportHtml(report, t, lang, new URL(logoWordmark, window.location.href).href)], { type: 'text/html;charset=utf-8' }))
  const opened = window.open(url, '_blank', 'width=1080,height=1100')
  window.setTimeout(() => URL.revokeObjectURL(url), opened ? 5 * 60_000 : 0)
  return Boolean(opened)
}
