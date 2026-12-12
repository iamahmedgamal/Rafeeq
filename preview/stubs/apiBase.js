// Every API call answers from the fixture table, and anything unlisted is refused rather than sent anywhere.
export const PROD_API_ORIGIN = 'https://preview.invalid'
export const SITE_HOST = 'preview.invalid'
export const apiOrigin = () => ''
export function apiUrl(path) { return String(path || '') }
