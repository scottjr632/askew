import { Badge } from '@/client/components/ui/badge';
import { cn } from '@/lib/utils';

export type StackStatus = 'ready' | 'provisioning' | 'stopped' | 'failed';

const statusConfig: Record<
  StackStatus,
  { label: string; dot: string; text: string; border: string; bg: string }
> = {
  ready: {
    label: 'ready',
    dot: 'bg-fern-400',
    text: 'text-fern-400',
    border: 'border-fern-700/60',
    bg: 'bg-fern-900/20',
  },
  provisioning: {
    label: 'provisioning',
    dot: 'bg-dry-sage-400',
    text: 'text-dry-sage-400',
    border: 'border-dry-sage-700/60',
    bg: 'bg-dry-sage-900/20',
  },
  stopped: {
    label: 'stopped',
    dot: 'bg-dust-grey-600',
    text: 'text-dust-grey-500',
    border: 'border-dust-grey-700/70',
    bg: 'bg-dust-grey-900/20',
  },
  failed: {
    label: 'failed',
    dot: 'bg-red-500',
    text: 'text-red-400',
    border: 'border-red-500/50',
    bg: 'bg-red-950/30',
  },
};

export default function StatusBadge({ status }: { status: StackStatus }) {
  const cfg = statusConfig[status];

  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1.5 rounded-md px-2 py-1 text-xs font-medium',
        cfg.text,
        cfg.border,
        cfg.bg,
      )}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${status === 'provisioning' ? 'animate-pulse' : ''}`}
      />
      {cfg.label}
    </Badge>
  );
}
