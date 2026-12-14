import { LoaderCircle } from 'lucide-react';
import { cn } from '../../lib/cn.js';

export default function Spinner({ className }) {
  return <LoaderCircle className={cn('size-4 animate-spin', className)} aria-hidden="true" />;
}
