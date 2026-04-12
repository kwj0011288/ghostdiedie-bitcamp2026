const VARIANTS = {
  primary: [
    'h-14 px-10 rounded-full',
    'bg-white text-gray-900',
    'border border-white/80',
    'shadow-lg',
    'font-bold text-base tracking-wide',
    'hover:bg-gray-100',
    'active:bg-gray-200',
  ],
  ghost: [
    'h-10 px-3 rounded-lg',
    'bg-transparent text-white/70',
    'border border-transparent',
    'font-medium text-sm tracking-wide',
    'hover:text-white hover:bg-white/8',
    'active:bg-white/12',
  ],
}

export default function Button({ children, onClick, disabled = false, variant = 'primary', className = '', type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-2',
        'whitespace-nowrap',
        'focus:outline-none',
        'disabled:opacity-40 disabled:cursor-not-allowed',
        'transition-all duration-150',
        ...(VARIANTS[variant] ?? VARIANTS.primary),
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}
