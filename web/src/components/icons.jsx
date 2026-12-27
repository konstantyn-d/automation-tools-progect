// One outline icon set: a 20 × 20 box, thin round strokes, the colour of the text around it.
function Icon({ size = 2, className = '', children, fill = false }) {
  const px = Math.round(8 + size * 4)
  return (
    <svg
      className={`icon ${className}`}
      viewBox="0 0 20 20"
      width={px}
      height={px}
      fill={fill ? 'currentColor' : 'none'}
      stroke={fill ? 'none' : 'currentColor'}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const LockIcon = (p) => <Icon {...p}><rect x="4" y="9" width="12" height="8" rx="2" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></Icon>
export const CheckIcon = (p) => <Icon {...p}><path d="m4 10.5 4 4 8-9" /></Icon>
export const PlayIcon = (p) => <Icon {...p} fill><path d="M6 4.2v11.6c0 .8.9 1.3 1.6.8l8.4-5.8a1 1 0 0 0 0-1.6L7.6 3.4C6.9 2.9 6 3.4 6 4.2Z" /></Icon>
export const PauseIcon = (p) => <Icon {...p} fill><rect x="5" y="4" width="3.5" height="12" rx="1" /><rect x="11.5" y="4" width="3.5" height="12" rx="1" /></Icon>
export const GridIcon = (p) => <Icon {...p}><rect x="3" y="3" width="5.5" height="5.5" rx="1" /><rect x="11.5" y="3" width="5.5" height="5.5" rx="1" /><rect x="3" y="11.5" width="5.5" height="5.5" rx="1" /><rect x="11.5" y="11.5" width="5.5" height="5.5" rx="1" /></Icon>
export const CartIcon = (p) => <Icon {...p}><path d="M2.5 3.5h2l2 9h8.5l2-6.5H5.2" /><circle cx="7.5" cy="16" r="1" /><circle cx="14" cy="16" r="1" /></Icon>
export const DocIcon = (p) => <Icon {...p}><path d="M5 2.5h7l3.5 3.5v11.5H5z" /><path d="M8 9.5h5M8 13h5" /></Icon>
export const BankIcon = (p) => <Icon {...p}><path d="M3 7.5 10 3l7 4.5zM4.5 7.5v7M8.2 7.5v7M11.8 7.5v7M15.5 7.5v7M3 17h14" /></Icon>
export const PeopleIcon = (p) => <Icon {...p}><circle cx="7.5" cy="7" r="2.7" /><path d="M2.5 16.5c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5M13 4.6a2.7 2.7 0 0 1 0 4.9M14.5 12.3c1.900.6 3 2.1 3 4.2" /></Icon>
export const ChatIcon = (p) => <Icon {...p}><path d="M3 4h14v9.5H9L5.5 17v-3.5H3z" /></Icon>
export const CloseIcon = (p) => <Icon {...p}><path d="m5 5 10 10M15 5 5 15" /></Icon>
export const SearchIcon = (p) => <Icon {...p}><circle cx="9" cy="9" r="5.5" /><path d="m13.2 13.2 3.8 3.8" /></Icon>
export const ArrowIcon = (p) => <Icon {...p}><path d="M4 10h12M11 5l5 5-5 5" /></Icon>
export const WarnIcon = (p) => <Icon {...p}><path d="M10 3 2.5 16.5h15z" /><path d="M10 8.5v3.5M10 14.3v.1" /></Icon>
export const ChevronIcon = (p) => <Icon {...p}><path d="m5 7.5 5 5 5-5" /></Icon>
