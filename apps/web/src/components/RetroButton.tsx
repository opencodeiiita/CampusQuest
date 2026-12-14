import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type RetroButtonVariant = 'default' | 'primary' | 'success' | 'warning' | 'error';
export type RetroButtonSize = 'sm' | 'md';

interface RetroButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: RetroButtonVariant;
  size?: RetroButtonSize;
  active?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<RetroButtonVariant, string> = {
  default: '',
  primary: 'is-primary',
  success: 'is-success',
  warning: 'is-warning',
  error: 'is-error',
};

const SIZE_CLASSES: Record<RetroButtonSize, string> = {
  sm: '!px-2.5 !py-1.5 !text-[10px]',
  md: '!px-3.5 !py-2 !text-xs',
};

export function RetroButton({
  variant = 'default',
  size = 'md',
  active = false,
  className = '',
  type = 'button',
  children,
  ...props
}: RetroButtonProps) {
  const classes = [
    'nes-btn',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    active ? 'ring-2 ring-[var(--cq-gold-xp)]' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
