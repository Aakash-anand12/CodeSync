import { cn } from '../../lib/cn.js';

const VARIANTS = {
  primary:
    'bg-accent-strong text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-400 hover:shadow-indigo-400/30 focus-visible:outline-indigo-300',
  secondary: 'border border-line bg-white/5 text-slate-100 hover:border-white/20 hover:bg-white/10 focus-visible:outline-slate-300',
  ghost: 'text-slate-300 hover:bg-white/5 hover:text-white focus-visible:outline-slate-300',
  danger: 'bg-rose-600 text-white hover:bg-rose-500 focus-visible:outline-rose-300',
};

const SIZES = {
  sm: 'h-9 px-3.5 text-sm gap-1.5',
  md: 'h-11 px-5 text-sm gap-2',
  lg: 'h-12 px-6 text-base gap-2',
};

export default function Button({ as: Component = 'button', variant = 'primary', size = 'md', className, ...props }) {
  return (
    <Component
      className={cn(
        'inline-flex items-center justify-center rounded-xl font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-40',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    />
  );
}
