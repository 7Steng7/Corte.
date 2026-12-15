import type { ComponentProps } from 'react'

const variants = {
  primary: 'bg-accent text-on-accent hover:bg-accent-hover',
  light: 'bg-ink text-canvas hover:bg-white',
  subtle: 'border border-field-line bg-surface text-ink hover:bg-raised',
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof variants
}

export function Button({ variant = 'primary', type = 'button', className = '', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2.5 text-center text-sm leading-5 font-semibold transition-colors disabled:opacity-60 ${variants[variant]} ${className}`}
      {...props}
    />
  )
}
