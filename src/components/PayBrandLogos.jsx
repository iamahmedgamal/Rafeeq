export function InstaPayLogo({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#4B1D7A" />
      <path d="M6 12.5L11 7l2 2.5-3 3 3 3-2 2.5-5-5.5zm12-1L13 17l-2-2.5 3-3-3-3 2-2.5 5 5.5z" fill="#00D2B8" />
    </svg>
  )
}

export function PayPalLogo({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#003087" />
      <path d="M8.5 18H6.3l1.8-11h4.8c2.1 0 3.4 1.1 3.1 3-.3 2.1-1.9 3.3-4.1 3.3H9.7L9 18h-.5zm1.7-6.7h1.6c1.2 0 2-.6 2.1-1.6.1-.8-.4-1.3-1.5-1.3h-1.7l-.5 2.9z" fill="#009CDE" />
      <path d="M10.8 18H8.9l1.4-8.5h3.9c1.7 0 2.7.9 2.4 2.4-.3 1.7-1.5 2.6-3.3 2.6h-1.8L10.8 18z" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  )
}
