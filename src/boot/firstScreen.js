// The first screen on phones, drawn from the HTML alone while the app and its styles are still on their way:
// the header's outline with the page's main photo and title where the app will put them. React replaces it.
// Not a module: vite.config.ts puts this text into index.html as it is, with the build's values for __BUILD__.
// Measures come from Layout, HeroSection, ProductHero, ShopHeroCarousel, ProductGrid, CartItemRow and PaymentPageContent below 481px; the logo is the same file they use.
;(function (build) {
  var english = document.documentElement.lang === 'en'
  var path = location.pathname.replace(/^\/en(?=\/|$)/, '') || '/'
  var splash = document.querySelector('.boot-splash')
  if (!splash || !matchMedia('(max-width: 480px)').matches) return

  function read(id) {
    try {
      return JSON.parse(document.getElementById(id).textContent)
    } catch (e) {
      return null
    }
  }
  function esc(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
  }

  // The photo the server asked for with the page (photoPreload in services/seo/html.js), so it is one download.
  var photos = document.querySelectorAll('link[rel="preload"][as="image"][imagesrcset]')
  var photo = photos[0]
  function photoTag(photo) {
    return '<img alt="" fetchpriority="high" sizes="' + esc(photo.getAttribute('imagesizes')) + '" srcset="' + esc(photo.getAttribute('imagesrcset')) + '" src="' + esc(photo.getAttribute('href')) + '">'
  }

  function stored(key) {
    try {
      return JSON.parse(localStorage.getItem(key))
    } catch (e) {
      return null
    }
  }
  // A guest's cart, with the names and photos kept from the last time it was priced. The prices come fresh.
  function cartRows() {
    var lines = stored('oxxila_guest_cart')
    var look = stored('oxxila_guest_cart_look')
    if (!Array.isArray(lines) || !Array.isArray(look) || localStorage.getItem('oxxila_access_token')) return ''
    return lines
      .slice(0, 3)
      .map(function (line) {
        var item = look.filter(function (l) {
          return l.id === line.productId
        })[0]
        return item ? '<div class="fs-line"><i></i><img alt="" src="' + esc(item.photo) + '"><p>' + esc(english ? item.en : item.ar) + '</p></div>' : ''
      })
      .join('')
  }

  var content = ''
  if (path === '/' && build.photo) {
    var text = english ? build.en : build.ar
    content =
      '<div class="fs-home"><h2>' + esc(text.title) + '</h2><p>' + esc(text.subtitle) + '</p><i></i><i></i>' +
      '<svg viewBox="78 150 374 330"><image href="' + build.photo + '" width="500" height="500"/></svg></div>'
  } else if (path.indexOf('/products/') === 0) {
    var heading = document.querySelector('[data-seo-body] h1')
    if (!photo || !read('page-product')) return
    content =
      '<div class="fs-product"><b></b><div class="fs-card"><div class="fs-photo">' + photoTag(photo) + '</div><div class="fs-info"><b></b><h2>' + esc(heading ? heading.textContent : '') + '</h2></div></div></div>'
  } else if (/^\/shop\/?$/.test(path) && photo && read('page-banners')) {
    content = '<div class="fs-shop"><div>' + photoTag(photo) + '</div><b></b></div>'
  } else if (/^\/categories\/?$/.test(path) && photo && read('page-products')) {
    content = '<div class="fs-list"><b></b><div><u></u><b></b></div><u></u><ul>'
    for (var i = 0; i < photos.length; i++) content += '<li><div>' + photoTag(photos[i]) + '</div><b></b><b></b></li>'
    content += '</ul></div>'
  } else if (/^\/cart\/?$/.test(path)) {
    var rows = cartRows()
    if (rows) content = '<div class="fs-cart"><b></b><h2>' + esc((english ? build.en : build.ar).cart) + '</h2><u></u>' + rows + '</div>'
  } else if (/^\/checkout\/payment\/?$/.test(path) && Array.isArray(stored('oxxila_guest_cart')) && !localStorage.getItem('oxxila_access_token')) {
    var pay = (english ? build.en : build.ar).pay
    content =
      '<div class="fs-pay"><b></b><h2>' + esc(pay.title) + '</h2><p>' + esc(pay.guestNote) + ' <a>' + esc(pay.guestSignIn) + '</a></p><h3>' + esc(pay.shippingTitle) +
      '</h3><div><span>' + esc(pay.name) + '</span><u></u><span>' + esc(pay.phoneLabel) + '</span><u></u><b></b><u></u></div></div>'
  }
  if (!content) return

  // The server does not fill in the cart: there the bar last seen is used, as in useTopBar.ts.
  var kept = stored('oxxila_top_bar')
  var bar = read('page-top-bar') || (kept && Date.now() - kept.at < 864e5 ? kept.data : null)
  var slide = null
  try {
    if (bar && bar.settings.enabled && !(bar.settings.dismissible && sessionStorage.getItem('oxxila-promo-bar-dismissed'))) {
      slide = bar.slides.filter(function (s) {
        return s.audience !== 'customers' && !(s.endsAt && new Date(s.endsAt) <= new Date())
      })[0]
    }
  } catch (e) {}

  var screen = document.createElement('div')
  screen.className = 'first-screen'
  screen.setAttribute('aria-hidden', 'true')
  screen.innerHTML =
    (slide ? '<div class="fs-bar" style="background:' + (build.bars[slide.theme] || build.bars.violet) + '"></div>' : '') +
    '<div class="fs-head"><img alt="" src="/favicon.svg"></div>' +
    '<div class="fs-tools"><b></b><u></u><b></b></div>' + content
  splash.parentNode.replaceChild(screen, splash)
  window.__firstScreen = true
})(__BUILD__)
