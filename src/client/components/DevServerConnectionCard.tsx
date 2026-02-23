import { Button } from '@/client/components/ui/button';
import { cn } from '@/lib/utils';
import { Copy, ExternalLink, Globe, LoaderCircle } from 'lucide-react';
import { useState } from 'react';

export interface DevServerConnection {
  serviceId: string;
  serviceName: string;
  deploymentStatus: string | null;
  opencodeUrl: string | null;
  opencodeSyncStatus: string | null;
  previewUrl: string | null;
  previewSyncStatus: string | null;
  previewPort: number | null;
}

export function DevServerConnectionCard({
  devServer,
  railwayEnvironmentUrl,
  railwaySshCommand,
  isCreatingPublicDomain,
  onCreatePublicDomain,
}: {
  devServer: DevServerConnection;
  railwayEnvironmentUrl?: string;
  railwaySshCommand?: string;
  isCreatingPublicDomain?: boolean;
  onCreatePublicDomain?: () => void;
}) {
  const isReady =
    devServer.deploymentStatus === 'SUCCESS' ||
    devServer.deploymentStatus === 'RUNNING' ||
    devServer.deploymentStatus === 'SLEEPING';
  const hasPreviewEndpoint = devServer.previewPort !== null;
  const hasOpenCodeUrl = Boolean(devServer.opencodeUrl);
  const hasOpenCodeDomain =
    devServer.opencodeSyncStatus === 'ACTIVE' ||
    devServer.opencodeSyncStatus === 'CREATING';
  const hasPreviewUrl = hasPreviewEndpoint
    ? Boolean(devServer.previewUrl)
    : true;
  const hasAllRequiredUrls = hasOpenCodeDomain && hasPreviewUrl;
  const hasAnyUrl = hasOpenCodeUrl || Boolean(devServer.previewUrl);

  if (hasAnyUrl) {
    return (
      <ConnectedState
        opencodeUrl={devServer.opencodeUrl}
        previewUrl={devServer.previewUrl}
        previewSyncStatus={devServer.previewSyncStatus}
        previewPort={devServer.previewPort}
        serviceName={devServer.serviceName}
        hasAllRequiredUrls={hasAllRequiredUrls}
        railwaySshCommand={railwaySshCommand}
        isCreatingPublicDomain={isCreatingPublicDomain}
        onCreatePublicDomain={onCreatePublicDomain}
      />
    );
  }

  return (
    <PendingState
      isReady={isReady}
      hasPreviewEndpoint={hasPreviewEndpoint}
      serviceName={devServer.serviceName}
      railwayEnvironmentUrl={railwayEnvironmentUrl}
      railwaySshCommand={railwaySshCommand}
      isCreatingPublicDomain={isCreatingPublicDomain}
      onCreatePublicDomain={onCreatePublicDomain}
    />
  );
}

function ConnectedState({
  opencodeUrl,
  previewUrl,
  previewSyncStatus,
  previewPort,
  serviceName,
  hasAllRequiredUrls,
  railwaySshCommand,
  isCreatingPublicDomain,
  onCreatePublicDomain,
}: {
  opencodeUrl: string | null;
  previewUrl: string | null;
  previewSyncStatus: string | null;
  previewPort: number | null;
  serviceName: string;
  hasAllRequiredUrls: boolean;
  railwaySshCommand?: string;
  isCreatingPublicDomain?: boolean;
  onCreatePublicDomain?: () => void;
}) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const attachCommand = opencodeUrl ? `opencode attach ${opencodeUrl}` : null;

  async function copyValue(field: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // clipboard not available
    }
  }

  return (
    <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-dust-grey-800">
        <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-fern-400" />
        <p className="text-xs font-medium text-dust-grey-200">Dev server</p>
        <span className="text-[11px] font-mono text-dust-grey-500">
          {serviceName}
        </span>
      </div>

      <div className="divide-y divide-dust-grey-800/60">
        <EndpointRow
          label="Preview"
          url={previewUrl}
          syncStatus={previewSyncStatus}
          copied={copiedField === 'preview'}
          disabled={previewPort === null}
          disabledText="No app dev command configured"
          secondaryLabel={
            previewPort !== null ? `port ${previewPort}` : undefined
          }
          onCopy={(url) => copyValue('preview', url)}
        />
        {attachCommand ? (
          <CopyableField
            label="Attach"
            value={attachCommand}
            copied={copiedField === 'attach'}
            onCopy={() => copyValue('attach', attachCommand)}
          />
        ) : null}
        {railwaySshCommand ? (
          <CopyableField
            label="SSH"
            value={railwaySshCommand}
            copied={copiedField === 'ssh'}
            onCopy={() => copyValue('ssh', railwaySshCommand)}
          />
        ) : null}
      </div>

      {!hasAllRequiredUrls && onCreatePublicDomain ? (
        <div className="px-3 py-2.5 border-t border-dust-grey-800">
          <Button
            type="button"
            size="xs"
            variant="primary"
            onClick={onCreatePublicDomain}
            disabled={isCreatingPublicDomain}
          >
            {isCreatingPublicDomain ? (
              <LoaderCircle size={13} className="animate-spin" />
            ) : (
              <Globe size={13} />
            )}
            {isCreatingPublicDomain ? 'Creating...' : 'Generate public URLs'}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function PendingState({
  isReady,
  hasPreviewEndpoint,
  serviceName,
  railwayEnvironmentUrl,
  railwaySshCommand,
  isCreatingPublicDomain,
  onCreatePublicDomain,
}: {
  isReady: boolean;
  hasPreviewEndpoint: boolean;
  serviceName: string;
  railwayEnvironmentUrl?: string;
  railwaySshCommand?: string;
  isCreatingPublicDomain?: boolean;
  onCreatePublicDomain?: () => void;
}) {
  const [copiedSsh, setCopiedSsh] = useState(false);

  async function copyRailwaySsh() {
    if (!railwaySshCommand) {
      return;
    }
    try {
      await navigator.clipboard.writeText(railwaySshCommand);
      setCopiedSsh(true);
      setTimeout(() => setCopiedSsh(false), 1500);
    } catch {
      // clipboard not available
    }
  }

  return (
    <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/50 px-3 py-3 space-y-2.5">
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'shrink-0 w-1.5 h-1.5 rounded-full',
            isReady ? 'bg-dry-sage-400 animate-pulse' : 'bg-dust-grey-600',
          )}
        />
        <p className="text-xs font-medium text-dust-grey-300">Dev server</p>
        <span className="text-[11px] font-mono text-dust-grey-600">
          {serviceName}
        </span>
      </div>
      <p className="text-[11px] text-dust-grey-500">
        {isReady
          ? hasPreviewEndpoint
            ? 'Running, but public URLs are not ready yet. Generate domains to connect and preview.'
            : 'Running, but no OpenCode public URL yet. Generate a domain to connect.'
          : 'Waiting for the dev server to start.'}
      </p>
      <div className="flex items-center gap-2">
        {onCreatePublicDomain ? (
          <Button
            type="button"
            size="xs"
            variant="primary"
            onClick={onCreatePublicDomain}
            disabled={isCreatingPublicDomain}
          >
            {isCreatingPublicDomain ? (
              <LoaderCircle size={13} className="animate-spin" />
            ) : (
              <Globe size={13} />
            )}
            {isCreatingPublicDomain ? 'Creating...' : 'Generate public URLs'}
          </Button>
        ) : null}
        {railwayEnvironmentUrl ? (
          <Button asChild size="xs" variant="outline-dark">
            <a href={railwayEnvironmentUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={13} />
              Railway
            </a>
          </Button>
        ) : null}
      </div>
      {railwaySshCommand ? (
        <CopyableField
          label="SSH"
          value={railwaySshCommand}
          copied={copiedSsh}
          onCopy={copyRailwaySsh}
        />
      ) : null}
    </div>
  );
}

function EndpointRow({
  label,
  url,
  syncStatus,
  copied,
  onCopy,
  secondaryLabel,
  disabled,
  disabledText,
}: {
  label: string;
  url: string | null;
  syncStatus: string | null;
  copied: boolean;
  onCopy: (url: string) => void;
  secondaryLabel?: string;
  disabled?: boolean;
  disabledText?: string;
}) {
  if (disabled) {
    return (
      <div className="flex items-center gap-3 px-3 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600 shrink-0 w-14">
          {label}
        </span>
        <span className="text-[11px] text-dust-grey-500">
          {disabledText ?? 'Unavailable'}
        </span>
      </div>
    );
  }

  if (!url) {
    return (
      <div className="flex items-center gap-3 px-3 py-2.5">
        <span className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600 shrink-0 w-14">
          {label}
        </span>
        <span className="text-[11px] text-dust-grey-500 font-mono truncate">
          waiting for domain
          {secondaryLabel ? ` (${secondaryLabel})` : ''}
          {syncStatus ? ` [${syncStatus.toLowerCase()}]` : ''}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <span className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600 shrink-0 w-14">
        {label}
      </span>
      <span className="text-[11px] text-dust-grey-300 font-mono truncate flex-1 min-w-0">
        {url}
      </span>
      <div className="flex items-center gap-1 shrink-0">
        {copied ? (
          <span className="text-[10px] text-fern-400 font-medium px-1">
            copied
          </span>
        ) : (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={() => onCopy(url)}
            title={`Copy ${label} URL`}
            className="text-dust-grey-500 hover:text-dust-grey-200"
          >
            <Copy size={11} />
          </Button>
        )}
        <Button asChild size="icon-xs" variant="ghost">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            title={`Open ${label.toLowerCase()}`}
            className="text-dust-grey-500 hover:text-dust-grey-200"
          >
            <ExternalLink size={11} />
          </a>
        </Button>
      </div>
    </div>
  );
}

function CopyableField({
  label,
  value,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <span className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600 shrink-0 w-14">
        {label}
      </span>
      <span className="text-[11px] text-dust-grey-400 font-mono truncate flex-1 min-w-0">
        {value}
      </span>
      {copied ? (
        <span className="shrink-0 text-[10px] text-fern-400 font-medium px-1">
          copied
        </span>
      ) : (
        <Button
          type="button"
          size="icon-xs"
          variant="ghost"
          onClick={onCopy}
          title={`Copy ${label.toLowerCase()} command`}
          className="shrink-0 text-dust-grey-500 hover:text-dust-grey-200"
        >
          <Copy size={11} />
        </Button>
      )}
    </div>
  );
}
