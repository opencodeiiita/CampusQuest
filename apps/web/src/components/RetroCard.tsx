import type { ReactNode } from 'react';

export type RetroCardVariant = 'default' | 'dark' | 'accent' | 'gold';

interface RetroCardProps {
  title?: string;
  variant?: RetroCardVariant;
  rounded?: boolean;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<RetroCardVariant, string> = {
  default: '',
  dark: 'is-dark',
  accent: 'border-[var(--cq-accent)]',
  gold: 'border-[var(--cq-gold-xp)]',
};

export function RetroCard({
  title,
  variant = 'default',
  rounded = true,
  className = '',
  children,
}: RetroCardProps) {
  const classes = [
    'nes-container',
    rounded ? 'is-rounded' : '',
    title ? 'with-title' : '',
    VARIANT_CLASSES[variant],
    'p-4 sm:p-5',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      {title ? <p className="title">{title}</p> : null}
      {children}
    </div>
  );
}
