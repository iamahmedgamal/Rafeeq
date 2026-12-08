import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { createContentClient } from '../utils/appContentClient.js'
import { validateSiteContentPublication } from '../utils/siteContent.js'
export const siteContentApi = createContentClient({ getToken: () => auth.currentUser?.getIdToken() || '', url: apiUrl('/api/account'), kind: 'siteContent', validateValue: validateSiteContentPublication })
