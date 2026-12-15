// The site's own pages, in the order the navigation shows them. The React landing page reads this list, and the
// static pages that cannot import it carry the same links in their markup; tests/siteNavParity.test.mjs fails when
// the two drift, so a link added on one side and forgotten on the other turns the build red instead of shipping.
// Ahmed's decision: the site introduces the app and nothing else. The guide pages are off the site, so the nav
// carries only the pages that are still here: the introduction, support, and the privacy policy.
export const SITE_NAV = Object.freeze([
  { href: '/', ar: 'الرئيسية', en: 'Home' },
  { href: '/support/', ar: 'ادعم رفيق', en: 'Support Rafeeq' },
  { href: '/privacy', ar: 'سياسة الخصوصية', en: 'Privacy' },
])
