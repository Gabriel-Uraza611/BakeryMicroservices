import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type ButtonVariant = 'primary' | 'outline' | 'ghost';
type ButtonSize = 'default' | 'lg' | 'icon';

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-espresso-900 text-cream-50 shadow-[0_14px_30px_-14px_rgba(45,29,19,0.85)] hover:bg-espresso-800',
  outline:
    'border border-espresso-900/15 bg-white/70 text-espresso-900 hover:bg-white hover:border-espresso-900/25',
  ghost: 'text-espresso-700 hover:bg-espresso-900/5 hover:text-espresso-900',
};

const sizes: Record<ButtonSize, string> = {
  default: 'h-11 px-5 text-sm',
  lg: 'h-[3.25rem] px-6 text-[0.95rem]',
  icon: 'size-11 p-0',
};

export function Button({
  className,
  variant = 'primary',
  size = 'default',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition-all duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-oven-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50',
        'active:scale-[0.985] disabled:pointer-events-none disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  );
}
