import { cn } from '@/lib/utils';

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
}: {
  services: StackRuntimeServiceStatus[];
}) {
  return (
    <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 divide-y divide-dust-grey-800">
      {services.map((service) => (
        <div key={service.serviceId} className="px-3 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-dust-grey-200 truncate">
              {service.serviceName}
            </span>
            <DeploymentStatusPill status={service.deploymentStatus} />
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {service.containerStatuses.length ? (
              service.containerStatuses.map((status, index) => (
                <ContainerStatusPill
                  key={`${service.serviceId}-${index}-${status}`}
                  status={status}
                />
              ))
            ) : (
              <span className="text-[11px] text-dust-grey-600">
                Waiting for container instances
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function DeploymentStatusPill({ status }: { status: string | null }) {
  if (!status) {
    return (
      <span className="inline-flex items-center rounded-full border border-dust-grey-700 bg-dust-grey-900 px-2 py-0.5 text-[10px] font-medium text-dust-grey-500">
        no deployment
      </span>
    );
  }

  const tone = getStatusTone(status);
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide',
        tone.borderClassName,
        tone.backgroundClassName,
        tone.textClassName,
      )}
    >
      {status.toLowerCase()}
    </span>
  );
}

function ContainerStatusPill({ status }: { status: string }) {
  const tone = getStatusTone(status);
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide',
        tone.borderClassName,
        tone.backgroundClassName,
        tone.textClassName,
      )}
    >
      {status.toLowerCase()}
    </span>
  );
}

function getStatusTone(status: string): {
  borderClassName: string;
  backgroundClassName: string;
  textClassName: string;
} {
  if (isSuccessStatus(status)) {
    return {
      borderClassName: 'border-fern-700/60',
      backgroundClassName: 'bg-fern-900/20',
      textClassName: 'text-fern-400',
    };
  }

  if (isFailureStatus(status)) {
    return {
      borderClassName: 'border-rose-900/50',
      backgroundClassName: 'bg-rose-950/30',
      textClassName: 'text-rose-300',
    };
  }

  if (isActiveStatus(status)) {
    return {
      borderClassName: 'border-dry-sage-700/60',
      backgroundClassName: 'bg-dry-sage-900/20',
      textClassName: 'text-dry-sage-400',
    };
  }

  return {
    borderClassName: 'border-dust-grey-700',
    backgroundClassName: 'bg-dust-grey-900',
    textClassName: 'text-dust-grey-500',
  };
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
