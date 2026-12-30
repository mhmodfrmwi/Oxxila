// Asks for what the checkout form needs (payment methods, governorates) while the app is still on its way;
// takeEarlyAnswer (src/lib/earlyAnswers.ts) picks the answers up. Not a module: vite.config.ts puts this text into
// index.html, with the API's address for __API__.
;(function (api) {
  if (!/^\/(en\/)?checkout\/payment\/?$/.test(location.pathname)) return
  try {
    // Nothing in the bag: the page sends the shopper back to the cart.
    if (!localStorage.getItem('oxxila_access_token') && !localStorage.getItem('oxxila_guest_cart')) return
  } catch (e) {
    return
  }
  var answers = (window.__earlyAnswers = {})
  function ask(path) {
    return (answers[path] = fetch(api + path, { credentials: 'include' })
      .then(function (response) {
        return response.ok ? response.json() : null
      })
      .then(function (payload) {
        return payload && payload.success ? payload : null
      })
      .catch(function () {
        return null
      }))
  }
  ask('/payments/gateways/enabled')
  ask('/shipping/countries').then(function (countries) {
    var first = countries && countries.data && countries.data[0]
    if (first) ask('/shipping/countries/' + first._id + '/governorates')
  })
})(__API__)
