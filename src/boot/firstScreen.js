// The first screen on phones, drawn from the HTML alone while the app and its styles are still on their way:
// the header's outline with the page's main photo and title where the app will put them. React replaces it.
// Not a module: vite.config.ts puts this text into index.html as it is, with the build's values for __BUILD__.
// Measures come from Layout, HeroSection, ProductHero and ShopHeroCarousel below 481px; the logo is the same file they use.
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
  var photo = document.querySelector('link[rel="preload"][as="image"][imagesrcset]')
  function photoTag() {
    return '<img alt="" fetchpriority="high" sizes="' + esc(photo.getAttribute('imagesizes')) + '" srcset="' + esc(photo.getAttribute('imagesrcset')) + '" src="' + esc(photo.getAttribute('href')) + '">'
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
      '<div class="fs-product"><b></b><div class="fs-card"><div class="fs-photo">' + photoTag() + '</div><div class="fs-info"><b></b><h2>' + esc(heading ? heading.textContent : '') + '</h2></div></div></div>'
  } else if (/^\/shop\/?$/.test(path) && photo && read('page-banners')) {
    content = '<div class="fs-shop"><div>' + photoTag() + '</div><b></b></div>'
  }
  if (!content) return

  var bar = read('page-top-bar')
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
