// src/utils/printAdminOrderInvoice.ts
import logoIcon from "../assets/oxxila-logo-mark.svg";
import logoWordmark from "../assets/Oxxila.svg";
import type { AdminOrderDetail } from "../types/adminOrders";
import {
  formatAdminOrderDateTime,
  formatAdminOrderMoney,
} from "./adminOrdersFormat";
import { optimizeImageUrl } from "./productImage";

export interface OrderInvoiceLabels {
  documentTitle: string;
  brand: string;
  invoice: string;
  order: string;
  orderNumber: string;
  date: string;
  billTo: string;
  shipTo: string;
  customer: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  items: string;
  itemsCount: string;
  product: string;
  qty: string;
  unitPrice: string;
  lineTotal: string;
  subtotal: string;
  shipping: string;
  free: string;
  discount: string;
  couponDiscount: string;
  offersDiscount: string;
  pointsCredit: string;
  storeCredit: string;
  totalSavings: string;
  coupon: string;
  total: string;
  payment: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  carrier: string;
  carrierNotSelected: string;
  tracking: string;
  orderDetails: string;
  notProvided: string;
  contactUs: string;
  thankYou: string;
  thankYouSub: string;
  print: string;
  download: string;
  printFailed: string;
  languageEnglish: string;
  languageArabic: string;
  /** Values already translated for this sheet's language. */
  paymentMethodValue: string;
  paymentStatusValue: string;
  orderStatusValue: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function assetHref(importedUrl: string): string {
  return new URL(importedUrl, window.location.origin).href;
}

function formatAddress(order: AdminOrderDetail): string {
  const address = order.shippingAddress;
  if (!address) return order.zoneLabel ?? "—";
  return (
    [
      address.addressLine,
      // "Other" is a placeholder district, not part of the address.
      address.isOther ? "" : address.districtName,
      address.governorateName,
      address.countryName,
    ]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join("، ") ||
    order.zoneLabel ||
    "—"
  );
}

function resolveCarrierLabel(
  order: AdminOrderDetail,
  notSelected: string,
): string {
  const carrier = order.carrierName?.trim();
  if (order.hasAssignedCarrier && carrier) return carrier;
  return notSelected;
}

/** Item name in the sheet's language (Arabic name when there is one). */
function itemName(item: AdminOrderDetail["items"][number], locale: string): string {
  if (locale === "ar") return item.nameAr?.trim() || item.name;
  return item.nameEn?.trim() || item.name;
}

/** Discount lines: coupon / offers / points, or one combined line for older orders. */
function discountLines(order: AdminOrderDetail, labels: OrderInvoiceLabels) {
  const lines: { label: string; amount: number }[] = [];
  const couponTag = order.couponCode ? ` (${order.couponCode})` : "";
  const split = order.couponDiscountAmount != null || order.promotionDiscountAmount != null;
  if (split) {
    if ((order.couponDiscountAmount ?? 0) > 0) {
      lines.push({ label: `${labels.couponDiscount}${couponTag}`, amount: order.couponDiscountAmount ?? 0 });
    }
    if ((order.promotionDiscountAmount ?? 0) > 0) {
      lines.push({ label: labels.offersDiscount, amount: order.promotionDiscountAmount ?? 0 });
    }
  } else if (order.discountAmount > 0) {
    lines.push({
      label: order.couponCode ? `${labels.couponDiscount}${couponTag}` : labels.discount,
      amount: order.discountAmount,
    });
  }
  if (order.storeCreditApplied > 0) {
    lines.push({ label: labels.pointsCredit, amount: order.storeCreditApplied });
  }
  return lines;
}

function buildInvoiceSheet(
  order: AdminOrderDetail,
  labels: OrderInvoiceLabels,
  locale: string,
  logoIconUrl: string,
  logoWordmarkUrl: string,
): string {
  const money = (value: number) => formatAdminOrderMoney(value, locale);
  const date = formatAdminOrderDateTime(order.createdAt, locale);
  const carrierLabel = resolveCarrierLabel(order, labels.carrierNotSelected);
  const hasCarrier = Boolean(order.hasAssignedCarrier && order.carrierName);
  const pieces = order.items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const isPaid = order.paymentStatus === "paid";

  const itemRows =
    order.items.length === 0
      ? `<tr><td colspan="5" class="empty">—</td></tr>`
      : order.items
          .map((item, index) => {
            const qty = Number(item.quantity) || 0;
            const unit = Number(item.price) || 0;
            const image = item.image?.trim()
              ? `<img class="thumb" src="${escapeHtml(optimizeImageUrl(item.image.trim(), 120))}" alt="${escapeHtml(itemName(item, locale))}" />`
              : `<span class="thumb thumb-empty" aria-hidden="true"></span>`;
            return `<tr>
              <td class="idx">${index + 1}</td>
              <td>
                <div class="product">
                  ${image}
                  <span class="product-name">${escapeHtml(itemName(item, locale))}</span>
                </div>
              </td>
              <td class="center"><span class="qty">${qty}</span></td>
              <td class="end nowrap">${escapeHtml(money(unit))}</td>
              <td class="end nowrap strong">${escapeHtml(money(unit * qty))}</td>
            </tr>`;
          })
          .join("");

  const discounts = discountLines(order, labels);
  const savings = discounts.reduce((sum, line) => sum + line.amount, 0);
  const discountRows = discounts
    .map(
      (line) => `<div class="total-row">
          <span>${escapeHtml(line.label)}</span>
          <span class="save">−${escapeHtml(money(line.amount))}</span>
        </div>`,
    )
    .join("");

  const subtotal =
    order.subtotal > 0
      ? order.subtotal
      : order.items.reduce(
          (sum, item) =>
            sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
          0,
        );

  const phone = order.customerPhone
    ? `<a class="phone" dir="ltr" href="tel:${escapeHtml(order.customerPhone)}">${escapeHtml(order.customerPhone)}</a>`
    : `<span class="missing">${escapeHtml(labels.notProvided)}</span>`;
  const email = order.customerEmail
    ? `<span dir="ltr">${escapeHtml(order.customerEmail)}</span>`
    : `<span class="missing">${escapeHtml(labels.notProvided)}</span>`;

  const field = (label: string, value: string) => `<div class="field">
          <span class="field-label">${escapeHtml(label)}</span>
          <span class="field-value">${value}</span>
        </div>`;

  return `<article class="sheet" data-locale="${escapeHtml(locale)}">
      <header class="topbar">
        <div class="brand">
          <img class="icon" src="${logoIconUrl}" alt="" />
          <img class="wordmark" src="${logoWordmarkUrl}" alt="${escapeHtml(labels.brand)}" />
        </div>
        <div class="invoice-badge">
          <p class="kicker">${escapeHtml(labels.documentTitle)}</p>
          <p class="number" dir="ltr">${escapeHtml(order.orderNumber)}</p>
          <p class="date">${escapeHtml(date)}</p>
        </div>
      </header>

      <div class="status-strip">
        <div class="status-cell">
          <span class="field-label">${escapeHtml(labels.paymentMethod)}</span>
          <span class="status-value">${escapeHtml(labels.paymentMethodValue)}</span>
        </div>
        <div class="status-cell">
          <span class="field-label">${escapeHtml(labels.paymentStatus)}</span>
          <span class="chip ${isPaid ? "chip-ok" : "chip-wait"}">${escapeHtml(labels.paymentStatusValue)}</span>
        </div>
        <div class="status-cell">
          <span class="field-label">${escapeHtml(labels.orderStatus)}</span>
          <span class="status-value">${escapeHtml(labels.orderStatusValue)}</span>
        </div>
        <div class="status-cell">
          <span class="field-label">${escapeHtml(labels.carrier)}</span>
          <span class="status-value${hasCarrier ? "" : " muted-value"}">${escapeHtml(carrierLabel)}</span>
          ${order.trackingNumber?.trim() ? `<span class="tracking" dir="ltr">${escapeHtml(labels.tracking)}: ${escapeHtml(order.trackingNumber.trim())}</span>` : ""}
        </div>
      </div>

      <div class="body">
        <div class="parties">
          <section class="party">
            <h2>${escapeHtml(labels.customer)}</h2>
            <p class="name">${escapeHtml(order.customerName)}</p>
            ${field(labels.phone, phone)}
            ${field(labels.email, email)}
          </section>
          <section class="party">
            <h2>${escapeHtml(labels.shipTo)}</h2>
            <p class="address">${escapeHtml(formatAddress(order))}</p>
            ${field(labels.phone, phone)}
          </section>
        </div>

        <div class="section-head">
          <h2 class="section-title">${escapeHtml(labels.items)}</h2>
          <span class="section-meta">${escapeHtml(labels.itemsCount)}: ${pieces}</span>
        </div>
        <table class="items">
          <thead>
            <tr>
              <th class="idx">#</th>
              <th>${escapeHtml(labels.product)}</th>
              <th class="center">${escapeHtml(labels.qty)}</th>
              <th class="end">${escapeHtml(labels.unitPrice)}</th>
              <th class="end">${escapeHtml(labels.lineTotal)}</th>
            </tr>
          </thead>
          <tbody>${itemRows}</tbody>
        </table>

        <div class="bottom">
          <div class="note">
            <p class="note-main">${escapeHtml(labels.thankYou)}</p>
            <p class="note-sub">${escapeHtml(labels.thankYouSub)}</p>
            <p class="note-sub" dir="auto">${escapeHtml(labels.contactUs)}</p>
          </div>
          <div class="totals">
            <div class="totals-head">${escapeHtml(labels.orderDetails)}</div>
            <div class="totals-body">
              <div class="total-row">
                <span>${escapeHtml(labels.subtotal)}</span>
                <span>${escapeHtml(money(subtotal))}</span>
              </div>
              ${discountRows}
              <div class="total-row">
                <span>${escapeHtml(labels.shipping)}</span>
                <span${order.shippingPrice > 0 ? "" : ' class="save"'}>${escapeHtml(order.shippingPrice > 0 ? money(order.shippingPrice) : labels.free)}</span>
              </div>
              ${
                savings > 0
                  ? `<div class="total-row savings">
                <span>${escapeHtml(labels.totalSavings)}</span>
                <span>${escapeHtml(money(savings))}</span>
              </div>`
                  : ""
              }
            </div>
            <div class="grand">
              <span>${escapeHtml(labels.total)}</span>
              <span>${escapeHtml(money(order.totalPrice))}</span>
            </div>
          </div>
        </div>
      </div>
    </article>`;
}

function buildInvoiceHtml(
  order: AdminOrderDetail,
  labelsByLocale: { en: OrderInvoiceLabels; ar: OrderInvoiceLabels },
  initialLocale: string,
): string {
  const initial = initialLocale.startsWith("ar") ? "ar" : "en";
  const logoIconUrl = escapeHtml(assetHref(logoIcon));
  const logoWordmarkUrl = escapeHtml(assetHref(logoWordmark));
  const sheetEn = buildInvoiceSheet(
    order,
    labelsByLocale.en,
    "en",
    logoIconUrl,
    logoWordmarkUrl,
  );
  const sheetAr = buildInvoiceSheet(
    order,
    labelsByLocale.ar,
    "ar",
    logoIconUrl,
    logoWordmarkUrl,
  );
  const uiLabels = labelsByLocale[initial];

  return `<!DOCTYPE html>
<html lang="${initial}" dir="${initial === "ar" ? "rtl" : "ltr"}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
  <title>${escapeHtml(uiLabels.documentTitle)} ${escapeHtml(order.orderNumber)}</title>
  <style>
    :root {
      --ink: #1f1b3d;
      --text: #4a4770;
      --muted: #7c79a3;
      --line: #e4e0f3;
      --soft: #f7f6fd;
      --tint: #f0edff;
      --brand: #7b65fb;
      --brand-deep: #5b45d6;
      --save: #0d8a52;
      --save-bg: #e6f6ee;
      --wait: #8a6a00;
      --wait-bg: #fdf6d8;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      color: var(--ink);
      background: #eceaf5;
      font-family: "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .page { max-width: 820px; margin: 24px auto 36px; padding: 0 16px 20px; }
    .sheet {
      background: #fff;
      border: 1px solid var(--line);
      border-radius: 18px;
      overflow: hidden;
      box-shadow: 0 24px 48px -32px rgba(61, 48, 130, 0.35);
    }
    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 20px;
      padding: 26px 32px;
      background: linear-gradient(120deg, var(--tint) 0%, #fff 70%);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
    .brand img.icon { width: 46px; height: 46px; object-fit: contain; flex-shrink: 0; }
    .brand img.wordmark { height: 26px; width: auto; object-fit: contain; }
    .invoice-badge { text-align: end; flex-shrink: 0; }
    .invoice-badge .kicker {
      margin: 0;
      font-size: 12px;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--brand);
      font-weight: 700;
    }
    .invoice-badge .number { margin: 4px 0 0; font-size: 26px; font-weight: 800; color: var(--ink); }
    .invoice-badge .date { margin: 4px 0 0; font-size: 13px; color: var(--muted); }
    .status-strip {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      border-bottom: 1px solid var(--line);
    }
    .status-cell {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 14px 20px;
      border-inline-end: 1px solid var(--line);
      min-width: 0;
    }
    .status-cell:last-child { border-inline-end: none; }
    .field-label {
      font-size: 11px;
      letter-spacing: 0.06em;
      color: var(--muted);
      font-weight: 600;
    }
    .status-value { font-size: 14px; font-weight: 700; color: var(--ink); }
    .muted-value { color: var(--muted); font-weight: 500; font-style: italic; }
    .tracking { font-size: 11px; color: var(--muted); }
    .chip {
      align-self: flex-start;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
    }
    .chip-ok { background: var(--save-bg); color: var(--save); }
    .chip-wait { background: var(--wait-bg); color: var(--wait); }
    .body { padding: 26px 32px 30px; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 26px; }
    .party {
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 16px 18px;
      background: var(--soft);
    }
    .party h2 {
      margin: 0 0 10px;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--brand);
      font-weight: 700;
    }
    .party .name { margin: 0 0 10px; font-size: 17px; font-weight: 700; line-height: 1.35; }
    .party .address { margin: 0 0 10px; font-size: 14px; line-height: 1.6; color: var(--ink); font-weight: 600; }
    .field {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      padding: 7px 0;
      border-top: 1px dashed var(--line);
      font-size: 13px;
    }
    .field-value { color: var(--ink); font-weight: 600; text-align: end; word-break: break-word; }
    .field-value .phone { color: var(--ink); font-size: 15px; font-weight: 800; text-decoration: none; letter-spacing: 0.02em; }
    .field-value .missing { color: var(--muted); font-weight: 500; font-style: italic; }
    .section-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 10px; }
    .section-title {
      margin: 0;
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--brand);
      font-weight: 700;
    }
    .section-meta { font-size: 12px; color: var(--muted); }
    table.items {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      font-size: 13px;
      border: 1px solid var(--line);
      border-radius: 14px;
      overflow: hidden;
    }
    table.items thead th {
      background: var(--ink);
      color: #fff;
      font-size: 11px;
      letter-spacing: 0.05em;
      font-weight: 700;
      padding: 11px 12px;
      text-align: start;
    }
    table.items tbody td {
      padding: 10px 12px;
      border-top: 1px solid var(--line);
      vertical-align: middle;
      color: var(--text);
    }
    table.items tbody tr:nth-child(even) td { background: #fbfaff; }
    .idx { width: 36px; color: var(--muted); text-align: center; }
    .product { display: flex; align-items: center; gap: 12px; }
    .thumb {
      width: 46px;
      height: 46px;
      flex-shrink: 0;
      object-fit: cover;
      border-radius: 10px;
      border: 1px solid var(--line);
      background: var(--tint);
    }
    .thumb-empty { display: inline-block; }
    .product-name { font-weight: 600; color: var(--ink); line-height: 1.45; }
    .qty {
      display: inline-block;
      min-width: 30px;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--tint);
      color: var(--brand-deep);
      font-weight: 700;
    }
    .center { text-align: center; }
    .end { text-align: end; }
    .nowrap { white-space: nowrap; }
    .strong { font-weight: 700; color: var(--ink) !important; }
    .empty { padding: 18px; color: var(--muted); text-align: center; }
    .bottom {
      display: grid;
      grid-template-columns: 1fr 320px;
      gap: 20px;
      align-items: end;
      margin-top: 22px;
    }
    .note { padding: 4px 2px; }
    .note-main { margin: 0; color: var(--brand-deep); font-size: 15px; font-weight: 700; line-height: 1.6; }
    .note-sub { margin: 6px 0 0; color: var(--muted); font-size: 12px; line-height: 1.55; }
    .totals { border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: #fff; }
    .totals-head {
      padding: 10px 16px;
      background: var(--soft);
      border-bottom: 1px solid var(--line);
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      font-weight: 700;
    }
    .totals-body { padding: 10px 16px 12px; }
    .total-row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 5px 0;
      font-size: 14px;
      color: var(--muted);
    }
    .total-row span:last-child { color: var(--ink); font-weight: 600; white-space: nowrap; }
    .total-row span.save, .total-row .save { color: var(--save) !important; }
    .total-row.savings {
      margin-top: 6px;
      padding-top: 8px;
      border-top: 1px dashed var(--line);
      font-size: 12px;
    }
    .total-row.savings span:last-child { color: var(--save); }
    .grand {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding: 14px 16px;
      background: var(--brand);
      color: #fff;
      font-size: 15px;
      font-weight: 700;
    }
    .grand span:last-child { font-size: 20px; font-weight: 800; white-space: nowrap; }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: center;
      gap: 12px;
      margin-top: 20px;
    }
    .lang-switch {
      display: inline-flex;
      padding: 4px;
      border-radius: 10px;
      background: #fff;
      border: 1px solid var(--line);
      box-shadow: 0 8px 24px rgba(61, 48, 130, 0.08);
    }
    .lang-btn {
      appearance: none;
      border: none;
      cursor: pointer;
      min-width: 88px;
      padding: 10px 16px;
      border-radius: 8px;
      background: transparent;
      color: var(--muted);
      font-size: 14px;
      font-weight: 600;
    }
    .lang-btn.active { background: var(--brand); color: #fff; }
    .lang-btn:hover:not(.active) { background: var(--soft); color: var(--ink); }
    .sheet[hidden] { display: none !important; }
    .print-btn {
      appearance: none;
      border: none;
      cursor: pointer;
      min-width: 220px;
      padding: 14px 28px;
      border-radius: 8px;
      background: var(--brand);
      color: #fff;
      font-size: 15px;
      font-weight: 700;
    }
    .print-btn:hover { filter: brightness(1.05); }
    .download-btn {
      appearance: none;
      border: 1.5px solid var(--brand);
      cursor: pointer;
      min-width: 180px;
      padding: 13px 24px;
      border-radius: 8px;
      background: #fff;
      color: var(--brand);
      font-size: 15px;
      font-weight: 700;
    }
    .download-btn:hover { background: var(--soft); }
    .action-group { display: inline-flex; flex-wrap: wrap; gap: 10px; }
    @media (max-width: 720px) {
      .topbar { flex-direction: column; align-items: flex-start; padding: 22px; }
      .invoice-badge { text-align: start; }
      .status-strip { grid-template-columns: 1fr 1fr; }
      .status-cell:nth-child(2n) { border-inline-end: none; }
      .parties, .bottom { grid-template-columns: 1fr; }
      .body { padding: 20px 18px 24px; }
    }
    @media print {
      body { background: #fff; }
      .page { margin: 0; max-width: none; padding: 0; }
      .sheet { border: none; border-radius: 0; box-shadow: none; }
      .sheet[hidden] { display: none !important; }
      .actions { display: none !important; }
      table.items tr { break-inside: avoid; }
      @page { margin: 10mm; }
    }
  </style>
</head>
<body>
  <div class="page">
    <div id="invoice-en"${initial === "en" ? "" : " hidden"}>${sheetEn}</div>
    <div id="invoice-ar"${initial === "ar" ? "" : " hidden"}>${sheetAr}</div>

    <div class="actions">
      <div class="lang-switch" role="group" aria-label="Invoice language">
        <button type="button" class="lang-btn${initial === "en" ? " active" : ""}" data-locale="en" onclick="setInvoiceLocale('en')">
          ${escapeHtml(uiLabels.languageEnglish)}
        </button>
        <button type="button" class="lang-btn${initial === "ar" ? " active" : ""}" data-locale="ar" onclick="setInvoiceLocale('ar')">
          ${escapeHtml(uiLabels.languageArabic)}
        </button>
      </div>
      <div class="action-group">
        <button type="button" class="download-btn" id="download-btn" onclick="downloadInvoice()">
          ${escapeHtml(uiLabels.download)}
        </button>
        <button type="button" class="print-btn" id="print-btn" onclick="window.print()">
          ${escapeHtml(uiLabels.print)}
        </button>
      </div>
    </div>
  </div>
  <script>
    var invoiceOrderNumber = ${JSON.stringify(order.orderNumber)};

    function currentInvoiceLocale() {
      return document.getElementById('invoice-ar').hidden ? 'en' : 'ar';
    }

    function updateActionLabels(locale) {
      var isAr = locale === 'ar';
      var labels = ${JSON.stringify({
        en: {
          print: labelsByLocale.en.print,
          download: labelsByLocale.en.download,
        },
        ar: {
          print: labelsByLocale.ar.print,
          download: labelsByLocale.ar.download,
        },
      })};
      var printBtn = document.getElementById('print-btn');
      var downloadBtn = document.getElementById('download-btn');
      if (printBtn) printBtn.textContent = isAr ? labels.ar.print : labels.en.print;
      if (downloadBtn) downloadBtn.textContent = isAr ? labels.ar.download : labels.en.download;
    }

    function setInvoiceLocale(locale) {
      var isAr = locale === 'ar';
      document.documentElement.lang = isAr ? 'ar' : 'en';
      document.documentElement.dir = isAr ? 'rtl' : 'ltr';
      document.getElementById('invoice-en').hidden = isAr;
      document.getElementById('invoice-ar').hidden = !isAr;
      document.querySelectorAll('.lang-btn').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-locale') === locale);
      });
      updateActionLabels(locale);
    }

    function downloadInvoice() {
      var locale = currentInvoiceLocale();
      var isAr = locale === 'ar';
      var source = document.getElementById(isAr ? 'invoice-ar' : 'invoice-en');
      var styles = document.querySelector('style').textContent;
      var html = '<!DOCTYPE html><html lang="' + locale + '" dir="' + (isAr ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>Invoice ' + invoiceOrderNumber + '</title><style>' + styles + '.actions{display:none!important;}</style></head><body><div class="page">' + source.innerHTML + '</div></body></html>';
      var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      var link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'oxxila-invoice-' + invoiceOrderNumber.replace(/[^a-zA-Z0-9-]+/g, '') + '-' + locale + '.html';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    }
  </script>
</body>
</html>`;
}

/**
 * Opens a print-ready invoice preview. Print starts only when the user
 * clicks the Print button in that window.
 */
export function printAdminOrderInvoice(
  order: AdminOrderDetail,
  labelsByLocale: { en: OrderInvoiceLabels; ar: OrderInvoiceLabels },
  initialLocale = "en",
): boolean {
  const html = buildInvoiceHtml(order, labelsByLocale, initialLocale);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const printWindow = window.open(url, "_blank", "width=920,height=1100");

  if (!printWindow) {
    URL.revokeObjectURL(url);
    return false;
  }

  const revoke = () => URL.revokeObjectURL(url);
  printWindow.addEventListener("beforeunload", revoke, { once: true });
  window.setTimeout(revoke, 5 * 60_000);
  return true;
}
