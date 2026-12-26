// Build-time metadata describes a snapshot, not the file a mutable latest alias now returns.
// Only a verified receipt for the canonical versioned website artifact enables live labels/hash.
(function () {
  var en = (document.documentElement.lang || 'ar').toLowerCase().indexOf('en') === 0
  var line = document.querySelector('.apk-release')
  var button = document.querySelector('a.apk-dl')
  var fallbackHref = button ? button.getAttribute('href') : ''
  var verification = document.querySelector('[data-apk-verification]')
  var sizeNote = document.querySelector('.apk-size-note')
  var root = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/'
  var signer = '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
  var valid = function (d) {
    return !!d && d.packageName === 'eg.rafeeq.app' && typeof d.version === 'string' && /^\d+\.\d+\.\d+$/.test(d.version) &&
      Number.isSafeInteger(d.build) && d.build > 0 && d.apkUrl === root + 'v' + d.version + '/rafeeq.apk' &&
      typeof d.apkSha256 === 'string' && /^[0-9a-f]{64}$/.test(d.apkSha256) && d.signer === signer
  }
  var mb = function (bytes) { var v = Number(bytes) / 1e6; return isFinite(v) && v > 0 ? v.toFixed(1) : '' }
  var clearVerification = function () {
    if (verification) {
      verification.hidden = true
      verification.textContent = ''
    }
    if (sizeNote) { sizeNote.hidden = true; sizeNote.textContent = '' }
  }
  var markFallback = function () {
    // Do not attach an old digest, size or version label to a mutable download URL.
    clearVerification()
    if (button) { button.setAttribute('href', fallbackHref); button.textContent = en ? 'Download Rafeeq' : 'حمّل رفيق' }
    if (!line) return
    line.textContent = en
      ? 'The current website release could not be verified. The download link is the official release link; no version or file fingerprint is confirmed.'
      : 'تعذّر التحقق من إصدار الموقع الحالي. ده رابط التحميل الرسمي، لكن رقم الإصدار وبصمة الملف مش متأكدين دلوقتي.'
  }
  var append = function (tag, text, parent) {
    var element = document.createElement(tag)
    element.textContent = text
    parent.appendChild(element)
    return element
  }
  var showVerification = function (d) {
    if (!verification) return
    verification.textContent = ''
    append('h2', en ? 'Check the file' : 'التأكد من الملف', verification)
    append('p', en ? 'SHA-256 of the exact versioned file linked above:' : 'بصمة SHA-256 للملف المحدد في رابط الإصدار اللي فوق:', verification)
    var hashRow = function (value) {
      var row = append('p', '', verification); row.className = 'hash'
      var copy = append('button', en ? 'Copy' : 'نسخ', row); copy.type = 'button'; copy.className = 'copy'; copy.setAttribute('data-copy', value)
      var code = append('code', value, row); code.dir = 'ltr'
    }
    hashRow(d.apkSha256)
    append('p', en ? 'Expected signing certificate fingerprint:' : 'بصمة شهادة توقيع التطبيق المتوقعة:', verification)
    hashRow(d.signer)
    append('p', en ? 'If the fingerprint differs, stop installation and contact support.' : 'لو البصمة مختلفة، وقف التثبيت وتواصل مع الدعم.', verification)
    verification.hidden = false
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
  // Play-only build prunes the whole APK block. Never request or expose APK data there.
  if (!button) return
  clearVerification()
  if (!window.fetch) return markFallback()
  fetch('/api/account?action=android_release', { headers: { accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null })
    .then(function (d) {
      if (!valid(d)) return markFallback()
      var size = mb(d.size)
      var build = en ? 'build ' + d.build : 'بناء ' + d.build
      var sizeText = size ? (en ? size + ' MB' : size + ' ميجابايت') : ''
      if (line) {
        var prefix = d.stale === true ? (en ? 'Last verified release (may not be the newest): ' : 'آخر إصدار متحقق منه (ممكن يكون فيه إصدار أحدث): ') : (en ? 'Latest published release: ' : 'آخر إصدار منشور للتحميل: ')
        line.textContent = prefix + d.version + ' · ' + build + (sizeText ? ' · ' + sizeText : '')
      }
      button.setAttribute('href', d.apkUrl)
      button.textContent = (en ? 'Download Rafeeq ' : 'حمّل رفيق ') + d.version + (sizeText ? ' · ' + sizeText : '')
      if (sizeNote && sizeText) { sizeNote.textContent = ' (' + (en ? 'the file is about ' : 'الملف حوالي ') + sizeText + ')'; sizeNote.hidden = false }
      showVerification(d)
    })
    .catch(markFallback)
})()
