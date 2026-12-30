// Asks for the guest cart's prices while the app is still on its way; previewGuestCart (src/api/cart.ts) picks the
// answer up. Not a module: vite.config.ts puts this text into index.html, with the API's address for __API__.
;(function (api) {
  if (!/^\/(en\/)?(cart|checkout\/payment)\/?$/.test(location.pathname)) return
  try {
    if (localStorage.getItem('oxxila_access_token')) return
    // Same reading as readGuestLines in CartContext.tsx.
    var items = JSON.parse(localStorage.getItem('oxxila_guest_cart') || '[]')
      .map(function (line) {
        return { productId: String(line.productId || ''), quantity: Math.floor(Number(line.quantity)) }
      })
      .filter(function (line) {
        return /^[a-f\d]{24}$/i.test(line.productId) && line.quantity > 0
      })
    if (!items.length) return
    var early = { items: JSON.stringify(items), cart: null }
    early.answer = fetch(api + '/cart/preview', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items }),
    })
      .then(function (response) {
        return response.ok ? response.json() : null
      })
      .then(function (payload) {
        if (!payload || !payload.success || !payload.data) return null
        early.cart = payload.data
        return payload
      })
      .catch(function () {
        return null
      })
    window.__earlyCart = early
  } catch (e) {}
})(__API__)
