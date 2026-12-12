// Every permission granted, so a preview renders the screen instead of a permission wall.
import { USER } from './auth.js'
export const can = () => true
export const useAuthRole = () => ({ role: 'owner', user: USER, loading: false, permissions: { all: true } })
export const readAuthRole = async () => ({ role: 'owner' })
