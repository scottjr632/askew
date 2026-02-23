import { cn } from '@/lib/utils';

export function DevServiceCard({
  name,
  startDevCommand,
  installCommand,
  previewPort,
  agent,
  image,
  dockerfile,
  language,
  selected,
  onClick,
}: {
  name: string;
  startDevCommand?: string;
  installCommand?: string;
  previewPort?: number;
  agent?: string;
  image?: string;
  dockerfile?: string;
  language?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cn(
        'group rounded-md border px-4 py-3 text-left transition-colors cursor-pointer',
        selected
          ? 'border-pine-teal-700 bg-pine-teal-950/40'
          : 'border-dust-grey-700 bg-dust-grey-900 hover:border-dust-grey-600',
      )}
      onClick={onClick}
    >
      <div className="flex items-center justify-between gap-2">
        <p
          className={cn(
            'text-sm font-medium truncate',
            selected ? 'text-pine-teal-300' : 'text-dust-grey-200',
          )}
        >
          {name}
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          {agent ? (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                selected
                  ? 'bg-pine-teal-900/60 text-pine-teal-400'
                  : 'bg-dust-grey-800 text-dust-grey-500',
              )}
            >
              {agent}
            </span>
          ) : null}
          {language ? (
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                selected
                  ? 'bg-pine-teal-900/60 text-pine-teal-400'
                  : 'bg-dust-grey-800 text-dust-grey-500',
              )}
            >
              {language}
            </span>
          ) : null}
        </div>
      </div>
      <div className="mt-2 space-y-1">
        <DevServiceDetail
          label="opencode"
          value="opencode serve --hostname 0.0.0.0 --port $PORT"
          selected={selected}
        />
        {startDevCommand ? (
          <DevServiceDetail
            label="app"
            value={startDevCommand}
            selected={selected}
          />
        ) : null}
        {previewPort ? (
          <DevServiceDetail
            label="preview_port"
            value={String(previewPort)}
            selected={selected}
          />
        ) : null}
        {installCommand ? (
          <DevServiceDetail
            label="install"
            value={installCommand}
            selected={selected}
          />
        ) : null}
        {image ? (
          <DevServiceDetail label="image" value={image} selected={selected} />
        ) : null}
        {dockerfile ? (
          <DevServiceDetail
            label="dockerfile"
            value={dockerfile}
            selected={selected}
          />
        ) : null}
      </div>
    </button>
  );
}

function DevServiceDetail({
  label,
  value,
  selected,
}: {
  label: string;
  value: string;
  selected: boolean;
}) {
  return (
    <p className="flex items-baseline gap-1.5 text-[11px] font-mono truncate">
      <span
        className={cn(
          'shrink-0',
          selected ? 'text-pine-teal-500' : 'text-dust-grey-600',
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'truncate',
          selected ? 'text-pine-teal-300/80' : 'text-dust-grey-400',
        )}
      >
        {value}
      </span>
    </p>
  );
}
