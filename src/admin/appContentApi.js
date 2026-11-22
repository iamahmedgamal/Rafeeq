import { auth } from '../firebase'
import { apiUrl } from '../utils/apiBase'
import { createAppContentClient } from '../utils/appContentClient.js'
export const appContentApi = createAppContentClient({ getToken: () => auth.currentUser?.getIdToken() || '', url: apiUrl('/api/account') })
