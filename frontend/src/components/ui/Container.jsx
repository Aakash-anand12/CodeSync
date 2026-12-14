import { cn } from '../../lib/cn.js';

export default function Container({ className, children }) {
  return <div className={cn('mx-auto w-full max-w-6xl px-5 sm:px-8', className)}>{children}</div>;
}
