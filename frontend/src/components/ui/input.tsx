import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      className={cn(
        'h-12 w-full rounded-2xl border border-espresso-900/15 bg-white/80 px-4 text-[0.95rem] text-espresso-900',
        'placeholder:text-espresso-700/40 shadow-[inset_0_1px_2px_rgba(45,29,19,0.04)] transition-all duration-200',
        'focus:border-oven-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-oven-500/15',
        'disabled:cursor-not-allowed disabled:opacity-60',
        'aria-invalid:border-red-400 aria-invalid:ring-red-500/10',
        className,
      )}
      {...props}
    />
  );
}
