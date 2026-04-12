const VARIANTS = {
  primary: [
    'h-12 px-10 rounded-lg',
    'bg-white text-gray-900',
    'border border-white/80',
    'shadow-[0_4px_24px_rgba(0,0,0,0.4)]',
    'font-black text-sm tracking-[0.2em] uppercase',
    'hover:bg-gray-100',
    'active:scale-95',
  ],
  ghost: [
    'h-10 px-3 rounded-lg',
    'bg-transparent text-white/50',
    'border border-transparent',
    'font-black text-xs tracking-[0.2em] uppercase',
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
