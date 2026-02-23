import { cn } from '@/lib/utils';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/client/components/ui/button';

export interface StackRuntimeServiceStatus {
  serviceId: string;
  serviceName: string;
  deploymentId: string | null;
  deploymentStatus: string | null;
  containerStatuses: string[];
  isStarting: boolean;
}

export function ServiceRuntimeList({
  services,
  restartingServiceIds,
  shuttingDownServiceIds,
  onRestartService,
  onShutdownService,
}: {
  services: StackRuntimeServiceStatus[];
  restartingServiceIds?: Set<string>;
  shuttingDownServiceIds?: Set<string>;
  onRestartService?: (service: StackRuntimeServiceStatus) => void;
  onShutdownService?: (service: StackRuntimeServiceStatus) => void;
}) {
  if (!services.length) {
    return null;
  }

  return (
    <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 overflow-hidden">
      <div className="px-3 py-2 border-b border-dust-grey-800">
        <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600">
          Services
        </p>
      </div>
      <ul className="divide-y divide-dust-grey-800/60">
        {services.map((service) => (
          <ServiceRow
            key={service.serviceId}
            service={service}
            isRestarting={Boolean(restartingServiceIds?.has(service.serviceId))}
            isShuttingDown={Boolean(shuttingDownServiceIds?.has(service.serviceId))}
            onRestartService={onRestartService}
            onShutdownService={onShutdownService}
          />
        ))}
      </ul>
    </div>
  );
}

function ServiceRow({
  service,
  isRestarting,
  isShuttingDown,
  onRestartService,
  onShutdownService,
}: {
  service: StackRuntimeServiceStatus;
  isRestarting: boolean;
  isShuttingDown: boolean;
  onRestartService?: (service: StackRuntimeServiceStatus) => void;
  onShutdownService?: (service: StackRuntimeServiceStatus) => void;
}) {
  const deploymentStatus = service.deploymentStatus;
  const tone = deploymentStatus ? getStatusTone(deploymentStatus) : 'neutral';
  const isActive = tone === 'active';
  const isBuilt = deploymentStatus ? isSuccessStatus(deploymentStatus) : false;
  const canRestart = !isRestarting && !isShuttingDown;
  const canShutdown =
    Boolean(service.deploymentId) && isBuilt && !isShuttingDown && !isRestarting;

  return (
    <li className="flex items-center gap-3 px-3 py-2">
      <StatusDot tone={tone} animate={isActive} />
      <span className="font-mono text-xs text-dust-grey-200 truncate min-w-0 flex-1">
        {service.serviceName}
      </span>
      <div className="flex items-center gap-2 shrink-0">
        {isActive ? (
          <LoaderCircle size={11} className="animate-spin text-dry-sage-400" />
        ) : null}
        <span
          className={cn(
            'text-[10px] font-medium uppercase tracking-wide',
            tone === 'success' && 'text-fern-400',
            tone === 'failure' && 'text-rose-300',
            tone === 'active' && 'text-dry-sage-400',
            tone === 'neutral' && 'text-dust-grey-500',
          )}
        >
          {deploymentStatus ? formatStatus(deploymentStatus) : 'pending'}
        </span>
        {onRestartService ? (
          <Button
            type="button"
            size="xs"
            variant="outline-dark"
            disabled={!canRestart}
            onClick={() => onRestartService(service)}
          >
            {isRestarting ? (
              <LoaderCircle size={13} className="animate-spin" />
            ) : null}
            Restart
          </Button>
        ) : null}
        {onShutdownService ? (
          <Button
            type="button"
            size="xs"
            variant="outline-dark"
            disabled={!canShutdown}
            onClick={() => onShutdownService(service)}
          >
            {isShuttingDown ? (
              <LoaderCircle size={13} className="animate-spin" />
            ) : null}
            Shutdown
          </Button>
        ) : null}
      </div>
    </li>
  );
}

type StatusTone = 'success' | 'failure' | 'active' | 'neutral';

function StatusDot({ tone, animate }: { tone: StatusTone; animate?: boolean }) {
  return (
    <span
      className={cn(
        'shrink-0 w-1.5 h-1.5 rounded-full',
        tone === 'success' && 'bg-fern-400',
        tone === 'failure' && 'bg-rose-400',
        tone === 'active' && 'bg-dry-sage-400',
        tone === 'neutral' && 'bg-dust-grey-600',
        animate && 'animate-pulse',
      )}
    />
  );
}

function getStatusTone(status: string): StatusTone {
  if (isSuccessStatus(status)) {
    return 'success';
  }

  if (isFailureStatus(status)) {
    return 'failure';
  }

  if (isActiveStatus(status)) {
    return 'active';
  }

  return 'neutral';
}

function formatStatus(status: string) {
  return status.toLowerCase().replace(/_/g, ' ');
}

function isSuccessStatus(status: string) {
  return status === 'SUCCESS' || status === 'RUNNING' || status === 'SLEEPING';
}

function isFailureStatus(status: string) {
  return (
    status === 'FAILED' ||
    status === 'CRASHED' ||
    status === 'EXITED' ||
    status === 'REMOVED'
  );
}

function isActiveStatus(status: string) {
  return (
    status === 'BUILDING' ||
    status === 'DEPLOYING' ||
    status === 'INITIALIZING' ||
    status === 'QUEUED' ||
    status === 'WAITING' ||
    status === 'NEEDS_APPROVAL' ||
    status === 'CREATED' ||
    status === 'RESTARTING' ||
    status === 'REMOVING'
  );
}
