import { Layers, LoaderCircle, Train } from 'lucide-react';
import { DevServerConnectionCard } from '@/client/components/DevServerConnectionCard';
import { ErrorBanner } from '@/client/project-details/ErrorBanner';
import {
  getRailwayEnvironmentUrl,
} from '@/client/project-details/helpers';
import type {
  ProjectDetailStack,
  StackDomainUrlOverride,
  StackRuntimeStatus,
} from '@/client/project-details/types';
import { ServiceRuntimeList } from '@/client/components/ServiceRuntimeList';
import { Button } from '@/client/components/ui/button';
import { Card, CardContent } from '@/client/components/ui/card';
import { cn } from '@/lib/utils';
import { quoteForShell } from '@/lib/utils/quoteForShell';

export function StacksCard({
  stacks,
  stackRuntimeStatusByStackId,
  projectRailwayProjectId,
  deletingStackId,
  shuttingDownStackId,
  publishingDomainStackId,
  publicDomainUrlOverrides,
  restartingServiceIds,
  shuttingDownServiceIds,
  deleteStackError,
  onDeleteStack,
  onCreatePublicDomainForStack,
  onShutdownAllServicesForStack,
  onRestartStackService,
  onShutdownStackService,
}: {
  stacks: ProjectDetailStack[];
  stackRuntimeStatusByStackId: Map<number, StackRuntimeStatus>;
  projectRailwayProjectId: string;
  deletingStackId: number | null;
  shuttingDownStackId: number | null;
  publishingDomainStackId: number | null;
  publicDomainUrlOverrides: Partial<Record<number, StackDomainUrlOverride>>;
  restartingServiceIds: Set<string>;
  shuttingDownServiceIds: Set<string>;
  deleteStackError: string | null;
  onDeleteStack: (input: {
    stackId: number;
    stackName: string;
    environmentName: string | null;
  }) => void;
  onCreatePublicDomainForStack: (stackId: number) => void;
  onShutdownAllServicesForStack: (input: {
    stackId: number;
    stackName: string;
  }) => void;
  onRestartStackService: (input: {
    stackId: number;
    serviceId: string;
    serviceName: string;
  }) => void;
  onShutdownStackService: (input: {
    stackId: number;
    serviceId: string;
    serviceName: string;
  }) => void;
}) {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="p-0">
        {deleteStackError ? (
          <ErrorBanner className="m-4">{deleteStackError}</ErrorBanner>
        ) : null}
        {stacks.length ? (
          <ul className="divide-y divide-dust-grey-800">
            {stacks.map((stack) => {
              const stackRuntimeStatus = stackRuntimeStatusByStackId.get(stack.id);
              const isProvisioning =
                stackRuntimeStatus && !stackRuntimeStatus.isSettled;
              const railwayEnvUrl = stack.railwayEnvironmentID
                ? getRailwayEnvironmentUrl(
                    projectRailwayProjectId,
                    stack.railwayEnvironmentID,
                  )
                : undefined;

              return (
                <li key={stack.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'shrink-0 w-2 h-2 rounded-full',
                          isProvisioning
                            ? 'bg-dry-sage-400 animate-pulse'
                            : 'bg-fern-400',
                        )}
                      />
                      <p className="text-sm font-medium text-dust-grey-100 truncate">
                        {stack.name}
                      </p>
                      <span className="text-xs text-dust-grey-500 truncate hidden sm:inline">
                        {stack.railwayEnvironmentName ?? 'Unknown environment'}
                      </span>
                      {isProvisioning ? (
                        <span className="shrink-0 text-[10px] font-medium text-dry-sage-400">
                          provisioning
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        size="xs"
                        variant="outline-dark"
                        disabled={
                          shuttingDownStackId === stack.id || Boolean(isProvisioning)
                        }
                        onClick={() =>
                          onShutdownAllServicesForStack({
                            stackId: stack.id,
                            stackName: stack.name,
                          })
                        }
                      >
                        {shuttingDownStackId === stack.id ? (
                          <LoaderCircle size={13} className="animate-spin" />
                        ) : null}
                        Shutdown all
                      </Button>
                      {railwayEnvUrl ? (
                        <Button asChild size="xs" variant="outline-dark">
                          <a
                            href={railwayEnvUrl}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <Train size={13} />
                            Environment
                          </a>
                        </Button>
                      ) : null}
                      {railwayEnvUrl ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="destructive"
                          disabled={deletingStackId === stack.id}
                          onClick={() =>
                            onDeleteStack({
                              stackId: stack.id,
                              stackName: stack.name,
                              environmentName: stack.railwayEnvironmentName,
                            })
                          }
                        >
                          {deletingStackId === stack.id ? (
                            <LoaderCircle size={13} className="animate-spin" />
                          ) : null}
                          Delete
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {stack.agent || stack.devService ? (
                    <div className="flex items-center gap-2 mt-1.5 ml-[18px]">
                      {stack.agent ? (
                        <span className="inline-flex items-center rounded-full bg-dust-grey-800 px-2 py-0.5 text-[10px] font-medium text-dust-grey-500">
                          {stack.agent}
                        </span>
                      ) : null}
                      {stack.devService ? (
                        <span className="text-[11px] font-mono text-dust-grey-600 truncate">
                          {stack.devService}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {stackRuntimeStatus?.services.length ||
                  stackRuntimeStatus?.devServer ? (
                    <div className="mt-3 space-y-2 ml-[18px]">
                      {stackRuntimeStatus.devServer ? (
                        <DevServerConnectionCard
                          devServer={{
                            ...stackRuntimeStatus.devServer,
                            opencodeUrl:
                              publicDomainUrlOverrides[stack.id]?.opencodeUrl ??
                              stackRuntimeStatus.devServer.opencodeUrl,
                            previewUrl:
                              publicDomainUrlOverrides[stack.id]?.previewUrl ??
                              stackRuntimeStatus.devServer.previewUrl,
                          }}
                          isCreatingPublicDomain={
                            publishingDomainStackId === stack.id
                          }
                          onCreatePublicDomain={() =>
                            onCreatePublicDomainForStack(stack.id)
                          }
                          railwayEnvironmentUrl={railwayEnvUrl}
                          railwaySshCommand={
                            stack.railwayEnvironmentName
                              ? `railway ssh --project ${quoteForShell(projectRailwayProjectId)} --environment ${quoteForShell(stack.railwayEnvironmentName)} --service ${quoteForShell(stackRuntimeStatus.devServer.serviceName)}`
                              : undefined
                          }
                        />
                      ) : null}
                      {stackRuntimeStatus.services.length ? (
                        <ServiceRuntimeList
                          services={stackRuntimeStatus.services}
                          restartingServiceIds={restartingServiceIds}
                          shuttingDownServiceIds={shuttingDownServiceIds}
                          onRestartService={(service) =>
                            onRestartStackService({
                              stackId: stack.id,
                              serviceId: service.serviceId,
                              serviceName: service.serviceName,
                            })
                          }
                          onShutdownService={(service) =>
                            onShutdownStackService({
                              stackId: stack.id,
                              serviceId: service.serviceId,
                              serviceName: service.serviceName,
                            })
                          }
                        />
                      ) : null}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center">
            <Layers size={18} className="text-dust-grey-700 mx-auto mb-2" />
            <p className="text-sm text-dust-grey-400">No stacks yet</p>
            <p className="text-xs text-dust-grey-600 mt-0.5">
              Deploy services from your{' '}
              <code className="text-dust-grey-500">askew.stack.toml</code> into
              a Railway environment.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
