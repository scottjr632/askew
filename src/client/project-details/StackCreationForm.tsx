import type { FormEventHandler } from 'react';
import { LoaderCircle } from 'lucide-react';
import { Button } from '@/client/components/ui/button';
import { Card, CardContent } from '@/client/components/ui/card';
import { Input } from '@/client/components/ui/input';
import { Label } from '@/client/components/ui/label';
import type { StackCreationStepId } from '@/client/project-details/constants';
import { DevServiceCard } from '@/client/project-details/DevServiceCard';
import { ErrorBanner } from '@/client/project-details/ErrorBanner';
import { StackCreationProgress } from '@/client/project-details/StackCreationProgress';
import type {
  RailwayEnvironment,
  StackPreviewData,
} from '@/client/project-details/types';

interface StackCreationFormProps {
  onSubmit: FormEventHandler<HTMLFormElement>;
  stackName: string;
  onStackNameChange: (value: string) => void;
  stackPreviewError: string | null;
  stackPreviewData: StackPreviewData | null;
  effectiveSelectedDevServiceName: string | undefined;
  onSelectDevServiceName: (value: string) => void;
  environmentMode: 'new' | 'existing';
  onEnvironmentModeChange: (mode: 'new' | 'existing') => void;
  railwayEnvironments: RailwayEnvironment[];
  effectiveSelectedEnvironmentId: string | undefined;
  onSelectEnvironmentId: (value: string) => void;
  stackServicesToDeploy: Array<{
    source: 'stack' | 'dev_server';
    name: string;
    kind: string;
    image?: string;
    dockerfile?: string;
    templateId?: string;
  }>;
  stackCreatePhase: 'idle' | 'running' | 'failed' | 'success';
  failedStackStepId: StackCreationStepId | null;
  runningStackStepIndex: number;
  isCreatingStack: boolean;
  createStackError: string | null;
  onCancel: () => void;
  canSubmit: boolean;
}

export function StackCreationForm({
  onSubmit,
  stackName,
  onStackNameChange,
  stackPreviewError,
  stackPreviewData,
  effectiveSelectedDevServiceName,
  onSelectDevServiceName,
  environmentMode,
  onEnvironmentModeChange,
  railwayEnvironments,
  effectiveSelectedEnvironmentId,
  onSelectEnvironmentId,
  stackServicesToDeploy,
  stackCreatePhase,
  failedStackStepId,
  runningStackStepIndex,
  isCreatingStack,
  createStackError,
  onCancel,
  canSubmit,
}: StackCreationFormProps) {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="px-5 py-5">
        <form className="space-y-5" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label
              htmlFor="stack-name"
              className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide"
            >
              Stack name
            </Label>
            <Input
              id="stack-name"
              value={stackName}
              onChange={(event) => onStackNameChange(event.target.value)}
              placeholder={stackPreviewData?.stackName ?? 'askew-stack'}
            />
          </div>

          <div className="space-y-2">
            <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
              Dev service
            </Label>
            {stackPreviewError ? (
              <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                {stackPreviewError}
              </div>
            ) : stackPreviewData?.devServiceOptions.length ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {stackPreviewData.devServiceOptions.map((service) => {
                  const isSelected =
                    effectiveSelectedDevServiceName === service.name;
                  return (
                    <DevServiceCard
                      key={service.name}
                      name={service.name}
                      startDevCommand={service.startDevCommand}
                      installCommand={service.installCommand}
                      previewPort={service.previewPort}
                      agent={service.agent}
                      image={service.image}
                      dockerfile={service.dockerfile}
                      language={service.language}
                      selected={isSelected}
                      onClick={() => onSelectDevServiceName(service.name)}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                No dev services found. Add dev runtime metadata (
                <code>dev.path</code>, <code>dev.install_command</code>,{' '}
                <code>dev.start_dev_command</code>, <code>dev.preview_port</code>
                , or <code>language</code>) to a container service in
                askew.stack.toml.
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
              Environment
            </Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="xs"
                variant={
                  environmentMode === 'new' ? 'primary' : 'outline-dark'
                }
                onClick={() => onEnvironmentModeChange('new')}
              >
                New environment
              </Button>
              <Button
                type="button"
                size="xs"
                variant={
                  environmentMode === 'existing' ? 'primary' : 'outline-dark'
                }
                onClick={() => onEnvironmentModeChange('existing')}
              >
                Existing environment
              </Button>
            </div>
            <p className="text-xs text-dust-grey-500">
              {environmentMode === 'new'
                ? 'Creates a fresh environment with all services deployed.'
                : 'Reuses existing services and deploys a new dev server.'}
            </p>
          </div>

          <StackCreationProgress
            phase={stackCreatePhase}
            failedStepId={failedStackStepId}
            runningStepIndex={runningStackStepIndex}
            visible={
              isCreatingStack ||
              stackCreatePhase === 'failed' ||
              stackCreatePhase === 'success'
            }
          />

          {environmentMode === 'new' ? (
            <div className="space-y-2">
              <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
                Services to deploy
              </Label>
              {stackPreviewError ? (
                <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                  {stackPreviewError}
                </div>
              ) : stackServicesToDeploy.length ? (
                <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/60 divide-y divide-dust-grey-800">
                  {stackServicesToDeploy.map((service) => (
                    <div
                      key={`${service.source}-${service.name}`}
                      className="px-3 py-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-mono text-xs text-dust-grey-200 truncate">
                          {service.name}
                        </p>
                        <span className="text-[10px] uppercase tracking-wide text-dust-grey-500">
                          {service.kind === 'dev_server'
                            ? 'dev server'
                            : service.kind}
                        </span>
                      </div>
                      {service.image ? (
                        <p className="text-[11px] text-dust-grey-500 mt-1 truncate">
                          image: {service.image}
                        </p>
                      ) : null}
                      {service.dockerfile ? (
                        <p className="text-[11px] text-dust-grey-500 mt-1 truncate">
                          dockerfile: {service.dockerfile}
                        </p>
                      ) : null}
                      {service.templateId ? (
                        <p className="text-[11px] text-dust-grey-500 mt-1 truncate">
                          template: {service.templateId}
                        </p>
                      ) : null}
                    </div>
                  ))}
                  <div className="px-3 py-2 text-[11px] text-dust-grey-600">
                    Loaded from branch{' '}
                    <span className="font-mono text-dust-grey-500">
                      {stackPreviewData?.configBranch}
                    </span>
                    .
                  </div>
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                  No services were detected in askew.stack.toml.
                </div>
              )}
              {stackPreviewData?.relationships.length ? (
                <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 px-3 py-2">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-500 mb-1.5">
                    Relationships
                  </p>
                  <ul className="space-y-1">
                    {stackPreviewData.relationships.map((relationship) => (
                      <li
                        key={`${relationship.sourceService}.${relationship.targetEnvVar}`}
                        className="text-[11px] text-dust-grey-400 font-mono"
                      >
                        {relationship.sourceService}.{relationship.targetEnvVar}{' '}
                        -&gt; {relationship.referenceService}.
                        {relationship.referenceVariable}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          {environmentMode === 'existing' ? (
            <div className="space-y-2">
              <Label className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide">
                Select environment
              </Label>
              {railwayEnvironments.length ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {railwayEnvironments.map((environment) => (
                    <Button
                      key={environment.id}
                      type="button"
                      size="sm"
                      variant={
                        effectiveSelectedEnvironmentId === environment.id
                          ? 'primary'
                          : 'outline-dark'
                      }
                      className="justify-start"
                      onClick={() => onSelectEnvironmentId(environment.id)}
                    >
                      {environment.name}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-3 py-2.5 text-xs text-dust-grey-500">
                  No existing environments found.
                </div>
              )}
            </div>
          ) : null}

          {createStackError ? <ErrorBanner>{createStackError}</ErrorBanner> : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="outline-dark"
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="primary"
              disabled={!canSubmit}
            >
              {isCreatingStack ? (
                <LoaderCircle size={13} className="animate-spin" />
              ) : null}
              Create stack
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
