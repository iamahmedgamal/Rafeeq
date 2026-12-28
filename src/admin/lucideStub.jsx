// Icons are not part of what this preview measures; lucide-react is not installed in this checkout,
// so each icon renders an empty box of the same size to keep spacing honest.
const Icon = ({ size = 24, className = '', ...rest }) => <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" {...rest}><rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
export const ArrowDownUp = Icon
export const Download = Icon
export const Inbox = Icon
export const Info = Icon
export const Smartphone = Icon
export const Star = Icon
export const TrendingUp = Icon
export const Users = Icon
export default Icon
