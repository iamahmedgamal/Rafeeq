import { useEffect, useState } from 'react'
import ConfirmModal from './ui/ConfirmModal'
import { subscribeConfirm, resolveConfirm, currentConfirm } from '../utils/askConfirm'

// Renders the app's own confirmation dialog for any screen that called askConfirm. Mounted once, so the
// dialog is portalled to the body and cannot be clipped by a card or a transformed ancestor.
export default function ConfirmHost() {
  const [ask, setAsk] = useState(currentConfirm())
  useEffect(() => subscribeConfirm(setAsk), [])
  return (
    <ConfirmModal
      open={!!ask}
      title={ask?.title}
      message={ask?.message}
      confirmText={ask?.confirmText}
      cancelText={ask?.cancelText}
      danger={!!ask?.danger}
      onConfirm={() => resolveConfirm(true)}
      onCancel={() => resolveConfirm(false)}
    />
  )
}
