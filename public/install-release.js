// The install page reads the published release when the page opens, from the same endpoint the download button and
// the app's own update check use (/api/account?action=android_release). The version, the build and the size written
// into the page at build time are only what was published when the site was last built, so a release that lands after
// that build used to leave the page naming an older version than the file the button hands over (19 Dec 2026: the page
// said 2.10.56 while releases/latest served 2.11.1). The built text stays as the fallback, and when the read fails the
// page says so in words instead of pretending the number is the latest.
(function () {
  var en = (document.documentElement.lang || 'ar').toLowerCase().indexOf('en') === 0
  var line = document.querySelector('.apk-release')
  var button = document.querySelector('a.apk-dl')
  var valid = function (d) {
    return !!d && d.packageName === 'eg.rafeeq.app' && /^\d+\.\d+\.\d+$/.test(String(d.version || '')) &&
      Number.isSafeInteger(d.build) && d.build > 0 && typeof d.apkUrl === 'string' && /^https:\/\//.test(d.apkUrl)
  }
  var mb = function (bytes) { var v = Number(bytes) / 1e6; return isFinite(v) && v > 0 ? v.toFixed(1) : '' }
  var markFallback = function () {
    if (!line) return
    var note = en
      ? ' (the last version known when this page was built; the button downloads the newest published file)'
      : ' (آخر نسخة معروفة وقت بناء الصفحة، والزرار بينزّل أحدث ملف منشور)'
    if (line.textContent.indexOf(note) === -1) line.textContent += note
  }
  // The store link is WRITTEN into the page's own markup, so a reader with no JavaScript - a slow connection, a
  // browser that blocks scripts, a data-saving mode - still has a way in (26 Dec 2026, main: a page that does not work
  // without JS is a broken page). This only updates the address: if the published settings name another Rafeeq
  // listing, that one replaces the written link, and a fetch that fails leaves the written link exactly as it is.
  var playBox = document.querySelector('.play-primary')
  var playLink = playBox ? playBox.querySelector('a') : null
  var playListing = function (value) {
    if (typeof value !== 'string') return false
    var url
    try { url = new URL(value) } catch (e) { return false }
    return url.origin === 'https://play.google.com' && url.pathname === '/store/apps/details' &&
      url.searchParams.getAll('id').length === 1 && url.searchParams.get('id') === 'eg.rafeeq.app'
  }
  if (playBox && playLink && window.fetch) {
    fetch('/api/account?action=site_settings', { headers: { accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null })
      .then(function (payload) {
        var settings = payload && payload.settings ? payload.settings : {}
        // Only Rafeeq's own listing is ever accepted: a settings row that names another app must not turn this button
        // into a link to someone else's.
        if (!playListing(settings.playStoreUrl)) return
        playLink.setAttribute('href', settings.playStoreUrl)
      })
      .catch(function () {})
  }
  if (!window.fetch) return markFallback()
  fetch('/api/account?action=android_release', { headers: { accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null })
    .then(function (d) {
      if (!valid(d)) return markFallback()
      var size = mb(d.size)
      var build = en ? 'build ' + d.build : 'بناء ' + d.build
      var sizeText = size ? (en ? size + ' MB' : size + ' ميجابايت') : ''
      if (line) {
        line.textContent = (en ? 'Latest published release: ' : 'آخر إصدار منشور للتحميل: ') + d.version +
          ' · ' + build + (sizeText ? ' · ' + sizeText : '')
      }
      if (button) {
        button.textContent = (en ? 'Download Rafeeq ' : 'حمّل رفيق ') + d.version + (sizeText ? ' · ' + sizeText : '')
        button.setAttribute('href', d.apkUrl)
      }
      // The verification section names the file this page hands over. If the served release is a different file from
      // the one the page was built around, a stale hash would tell the reader their correct download is tampered with -
      // so the hash is replaced with the served one, and when the endpoint carries no hash the section is removed
      // rather than left pointing at another build.
      var hash = String(d.apkSha256 || '')
      var sections = document.querySelectorAll('section')
      for (var i = 0; i < sections.length; i++) {
        var code = sections[i].querySelector('code[dir="ltr"]')
        if (!code) continue
        if (/^[0-9a-f]{64}$/.test(hash)) {
          code.textContent = hash
          var copy = sections[i].querySelector('button.copy')
          if (copy) copy.setAttribute('data-copy', hash)
        } else {
          sections[i].parentNode.removeChild(sections[i])
        }
        break
      }
    })
    .catch(markFallback)
})()
