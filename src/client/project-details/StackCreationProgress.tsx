import { AlertCircle, CheckCircle2, Circle, LoaderCircle } from 'lucide-react';
import { STACK_CREATION_STEPS } from '@/client/project-details/constants';
import type { StackCreationStepId } from '@/client/project-details/constants';
import { cn } from '@/lib/utils';

export function StackCreationProgress({
  phase,
  failedStepId,
  runningStepIndex,
  visible,
}: {
  phase: 'idle' | 'running' | 'failed' | 'success';
  failedStepId: StackCreationStepId | null;
  runningStepIndex: number;
  visible: boolean;
}) {
  if (!visible) {
    return null;
  }

  const failedStepIndex = failedStepId
    ? STACK_CREATION_STEPS.findIndex((step) => step.id === failedStepId)
    : -1;

  return (
    <div className="rounded-md border border-dust-grey-800 bg-dust-grey-900/50 px-3 py-3">
      <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-500 mb-2">
        Stack creation progress
      </p>
      <ul className="space-y-1.5">
        {STACK_CREATION_STEPS.map((step, index) => {
          let status: 'pending' | 'in_progress' | 'complete' | 'failed' =
            'pending';

          if (phase === 'running') {
            if (index < runningStepIndex) {
              status = 'complete';
            } else if (index === runningStepIndex) {
              status = 'in_progress';
            }
          } else if (phase === 'success') {
            status = 'complete';
          } else if (phase === 'failed' && failedStepIndex >= 0) {
            if (index < failedStepIndex) {
              status = 'complete';
            } else if (index === failedStepIndex) {
              status = 'failed';
            }
          } else if (phase === 'failed') {
            status = 'failed';
          }

          return (
            <li
              key={step.id}
              className="flex items-center gap-2 text-xs text-dust-grey-400"
            >
              {status === 'complete' ? (
                <CheckCircle2 size={13} className="shrink-0 text-pine-teal-400" />
              ) : status === 'in_progress' ? (
                <LoaderCircle
                  size={13}
                  className="shrink-0 animate-spin text-pine-teal-500"
                />
              ) : status === 'failed' ? (
                <AlertCircle size={13} className="shrink-0 text-rose-300" />
              ) : (
                <Circle size={13} className="shrink-0 text-dust-grey-700" />
              )}
              <span
                className={cn(
                  'truncate',
                  status === 'complete' && 'text-dust-grey-200',
                  status === 'failed' && 'text-rose-300',
                )}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[11px] text-dust-grey-500">
        {phase === 'running'
          ? 'Railway provisioning is in progress. Detailed per-request logs are available on the server.'
          : phase === 'failed'
            ? failedStepId
              ? 'Creation stopped at the highlighted step.'
              : 'Creation failed before a specific step could be identified.'
            : 'Stack creation completed successfully.'}
      </p>
    </div>
  );
}
