// The site's own pages, in the order the navigation shows them. The React landing page reads this list, and the
// static pages that cannot import it carry the same links in their markup; tests/siteNavParity.test.mjs fails when
// the two drift, so a link added on one side and forgotten on the other turns the build red instead of shipping.
export const SITE_NAV = Object.freeze([
  { href: '/services/', ar: 'دليل الخدمات', en: 'Services' },
  { href: '/transit/', ar: 'المواصلات', en: 'Transit' },
  { href: '/schools/', ar: 'المدارس', en: 'Schools' },
])
