export type StackStatus = 'ready' | 'provisioning' | 'stopped' | 'failed';

const statusConfig: Record<
  StackStatus,
  { label: string; dot: string; text: string }
> = {
  ready: {
    label: 'ready',
    dot: 'bg-fern-400',
    text: 'text-fern-400',
  },
  provisioning: {
    label: 'provisioning',
    dot: 'bg-dry-sage-400',
    text: 'text-dry-sage-400',
  },
  stopped: {
    label: 'stopped',
    dot: 'bg-dust-grey-600',
    text: 'text-dust-grey-500',
  },
  failed: {
    label: 'failed',
    dot: 'bg-red-500',
    text: 'text-red-400',
  },
};

export default function StatusBadge({ status }: { status: StackStatus }) {
  const cfg = statusConfig[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium ${cfg.text}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${cfg.dot} ${status === 'provisioning' ? 'animate-pulse' : ''}`}
      />
      {cfg.label}
    </span>
  );
}
