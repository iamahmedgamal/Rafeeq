// Stands in for src/firebase.js: the same exports, no initialisation and no network.
import { USER } from './auth.js'
export const auth = { currentUser: USER }
export const db = { __preview: true }
export const ensureAuth = async () => USER
export const app = { __preview: true }
