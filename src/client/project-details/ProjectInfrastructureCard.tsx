import type { ReactNode } from 'react';
import { LoaderCircle, Train } from 'lucide-react';
import { Button } from '@/client/components/ui/button';
import { Card, CardContent } from '@/client/components/ui/card';
import { ErrorBanner } from '@/client/project-details/ErrorBanner';
import type { ProjectDetailProject } from '@/client/project-details/types';

export function ProjectInfrastructureCard({
  project,
  isCreatingRailwayProject,
  createRailwayError,
  onCreateRailwayProject,
}: {
  project: ProjectDetailProject;
  isCreatingRailwayProject: boolean;
  createRailwayError: string | null;
  onCreateRailwayProject: () => void;
}) {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="p-0 divide-y divide-dust-grey-800">
        <FieldGroup label="Infrastructure">
          {project.railwayProjectID ? (
            <FieldRow label="Railway project">
              <span className="font-mono text-sm text-dust-grey-200 truncate block">
                {project.railwayProjectID}
              </span>
            </FieldRow>
          ) : (
            <FieldRow label="Railway project">
              <span className="text-sm text-dust-grey-600">Not linked</span>
            </FieldRow>
          )}
        </FieldGroup>

        {!project.railwayProjectID ? (
          <div className="px-5 py-4">
            <div className="rounded-md border border-dashed border-dust-grey-700 bg-dust-grey-900/60 px-4 py-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-dust-grey-200">
                    Railway project required
                  </p>
                  <p className="text-xs text-dust-grey-500 mt-0.5">
                    Create a Railway project before deploying stacks.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={onCreateRailwayProject}
                  disabled={isCreatingRailwayProject}
                >
                  {isCreatingRailwayProject ? (
                    <LoaderCircle size={13} className="animate-spin" />
                  ) : null}
                  <Train size={13} />
                  Create Railway project
                </Button>
              </div>
              {createRailwayError ? (
                <ErrorBanner className="mt-3">{createRailwayError}</ErrorBanner>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="px-5 py-2.5">
          <span className="text-xs text-dust-grey-600">ID {project.id}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function FieldGroup({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="px-5 py-4">
      <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-600 mb-3">
        {label}
      </p>
      <dl className="space-y-3">{children}</dl>
    </div>
  );
}

function FieldRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-xs text-dust-grey-500 shrink-0">{label}</dt>
      <dd className="text-right min-w-0 break-all">{children}</dd>
    </div>
  );
}
