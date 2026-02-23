import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export function ErrorBanner({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-2 rounded-md border border-rose-900/50 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-300',
        className,
      )}
    >
      <AlertCircle size={13} className="shrink-0" />
      {children}
    </div>
  );
}
