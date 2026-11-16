export function InstaPayLogo({ className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ipGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5B2D90" />
          <stop offset="55%" stopColor="#C2185B" />
          <stop offset="100%" stopColor="#F57C00" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#ipGrad)" />
      <path d="M17.5 6.5L10 17h6l-1.5 8.5L22 15h-6l1.5-8.5z" fill="#fff" />
      <circle cx="24" cy="24" r="2.5" fill="#00E5C3" />
    </svg>
  )
}

export function PayPalLogo({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#003087" d="M7.5 20H4.3a.6.6 0 0 1-.6-.7L6.2 4.6a.9.9 0 0 1 .9-.7h5.7c2.6 0 4.2 1.2 3.8 3.6-.5 3-2.5 4.4-5.4 4.4H9.4l-1 6.2a.9.9 0 0 1-.9.9z" />
      <path fill="#0079C1" d="M10.4 20H7.8l1-6.1h1.7c2.4 0 4.2-1 4.7-3.6.7.5 1.1 1.4.9 2.6-.5 2.9-2.5 4.3-5.2 4.3H9.8l-.4 2.8z" />
    </svg>
  )
}
