import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Copy, ExternalLink, Globe, LoaderCircle } from 'lucide-react';
import { useState } from 'react';

export interface DevServerConnection {
  serviceId: string;
  serviceName: string;
  deploymentStatus: string | null;
  connectionUrl: string | null;
}

export function DevServerConnectionCard({
  devServer,
  railwayEnvironmentUrl,
  isCreatingPublicDomain,
  onCreatePublicDomain,
}: {
  devServer: DevServerConnection;
  railwayEnvironmentUrl?: string;
  isCreatingPublicDomain?: boolean;
  onCreatePublicDomain?: () => void;
}) {
  const isReady =
    devServer.deploymentStatus === 'SUCCESS' ||
    devServer.deploymentStatus === 'RUNNING' ||
    devServer.deploymentStatus === 'SLEEPING';

  if (devServer.connectionUrl) {
    return (
      <ConnectedState
        url={devServer.connectionUrl}
        serviceName={devServer.serviceName}
      />
    );
  }

  return (
    <PendingState
      isReady={isReady}
      serviceName={devServer.serviceName}
      railwayEnvironmentUrl={railwayEnvironmentUrl}
      isCreatingPublicDomain={isCreatingPublicDomain}
      onCreatePublicDomain={onCreatePublicDomain}
    />
  );
}

function ConnectedState({
  url,
  serviceName,
}: {
  url: string;
  serviceName: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard not available
    }
  }

  return (
    <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 px-3 py-3 space-y-2.5">
      <div className="flex items-center gap-2">
        <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-fern-400" />
        <p className="text-xs font-medium text-dust-grey-200">Dev server</p>
        <span className="text-[11px] font-mono text-dust-grey-500">
          {serviceName}
        </span>
      </div>
      <div className="flex items-center gap-2 rounded border border-dust-grey-800 bg-dust-grey-900 px-2.5 py-1.5">
        <p className="text-[11px] text-dust-grey-300 font-mono truncate flex-1 min-w-0">
          {url}
        </p>
        {copied ? (
          <span className="shrink-0 text-[10px] text-fern-400 font-medium">
            copied
          </span>
        ) : (
          <Button
            type="button"
            size="icon-xs"
            variant="ghost"
            onClick={copyUrl}
            title="Copy URL"
          >
            <Copy size={12} />
          </Button>
        )}
      </div>
      <div className="flex items-center gap-2">
        <Button asChild size="xs" variant="outline-dark">
          <a href={url} target="_blank" rel="noreferrer">
            <ExternalLink size={13} />
            Open
          </a>
        </Button>
      </div>
    </div>
  );
}

function PendingState({
  isReady,
  serviceName,
  railwayEnvironmentUrl,
  isCreatingPublicDomain,
  onCreatePublicDomain,
}: {
  isReady: boolean;
  serviceName: string;
  railwayEnvironmentUrl?: string;
  isCreatingPublicDomain?: boolean;
  onCreatePublicDomain?: () => void;
}) {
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
          ? 'Running, but no public URL yet. Generate a domain to connect.'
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
            {isCreatingPublicDomain ? 'Creating...' : 'Generate public URL'}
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
    </div>
  );
}
