// What the page of all the apps shows for this one.
import { lastWork } from '../../ui/lastWork'
import state from '../../state/readvoxa'

export const read = async () => ({ about: state.short, worked: await lastWork(state.repo).catch(() => null) })
