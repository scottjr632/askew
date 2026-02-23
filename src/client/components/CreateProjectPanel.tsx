import { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Github, LoaderCircle } from 'lucide-react';
import { createProject, inspectGitHubRepo } from '@/server/server-fns/projects';
import { Button } from '@/client/components/ui/button';
import { Card, CardContent } from '@/client/components/ui/card';
import { Input } from '@/client/components/ui/input';
import { Label } from '@/client/components/ui/label';
import { isNonEmptyString } from '@/lib/utils/isNonEmptyString';
import { cn } from '@/lib/utils';

interface CreateProjectPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProjectCreated?: () => void | Promise<void>;
}

type RepoInspection = Awaited<ReturnType<typeof inspectGitHubRepo>>;

export default function CreateProjectPanel({
  open,
  onOpenChange,
  onProjectCreated,
}: CreateProjectPanelProps) {
  const [githubRepo, setGithubRepo] = useState('');
  const [name, setName] = useState('');
  const [nameWasEdited, setNameWasEdited] = useState(false);
  const [inspection, setInspection] = useState<RepoInspection | null>(null);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const requestIdRef = useRef(0);
  const inspectTimerRef = useRef<number | null>(null);

  if (!open) {
    return null;
  }

  function clearInspectTimer() {
    if (inspectTimerRef.current === null) {
      return;
    }

    window.clearTimeout(inspectTimerRef.current);
    inspectTimerRef.current = null;
  }

  function scheduleRepoInspection(nextGithubRepo: string) {
    const repoInput = nextGithubRepo.trim();

    clearInspectTimer();

    if (!isNonEmptyString(repoInput)) {
      requestIdRef.current += 1;
      setInspection(null);
      setInspectError(null);
      setIsInspecting(false);
      return;
    }

    if (!looksLikeGitHubRepo(repoInput)) {
      requestIdRef.current += 1;
      setInspection(null);
      setInspectError('Use owner/repo or a github.com URL.');
      setIsInspecting(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsInspecting(true);
    setInspectError(null);
    setSubmitError(null);

    inspectTimerRef.current = window.setTimeout(async () => {
      try {
        const result = await inspectGitHubRepo({
          data: {
            githubRepo: repoInput,
          },
        });

        if (requestId !== requestIdRef.current) {
          return;
        }

        setInspection(result);
      } catch (error) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setInspection(null);
        setInspectError(getErrorMessage(error));
      } finally {
        if (requestId === requestIdRef.current) {
          setIsInspecting(false);
        }
      }
    }, 350);
  }

  function onGithubRepoChange(value: string) {
    setGithubRepo(value);
    scheduleRepoInspection(value);

    const suggestedName = getRepoName(value);
    if (
      isNonEmptyString(suggestedName) &&
      (!nameWasEdited || !isNonEmptyString(name.trim()))
    ) {
      setName(suggestedName);
    }
  }

  async function onSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!inspection) {
      setSubmitError('Resolve repository details before creating a project.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      await createProject({
        data: {
          githubRepo,
          name,
        },
      });

      await onProjectCreated?.();
      resetForm();
      onOpenChange(false);
    } catch (error) {
      setSubmitError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  function closePanel() {
    resetForm();
    onOpenChange(false);
  }

  function resetForm() {
    clearInspectTimer();
    setGithubRepo('');
    setName('');
    setNameWasEdited(false);
    setInspection(null);
    setInspectError(null);
    setSubmitError(null);
    setIsInspecting(false);
    requestIdRef.current += 1;
  }

  const hasRepoInput = githubRepo.trim().length > 0;
  const showDetectedSection = hasRepoInput && !inspectError;

  return (
    <Card className="mb-6 border-dust-grey-800 bg-dust-grey-900/40 shadow-none overflow-hidden py-0">
      <div className="flex items-center gap-3 border-b border-dust-grey-800 px-6 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-pine-teal-900/60 text-pine-teal-400">
          <Github size={16} />
        </div>
        <div>
          <h3 className="text-sm font-medium text-dust-grey-100">
            New project
          </h3>
          <p className="text-xs text-dust-grey-500">
            Connect a GitHub repository to get started
          </p>
        </div>
      </div>

      <CardContent className="px-6 py-5">
        <form className="space-y-5" onSubmit={onSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="githubRepo"
                className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide"
              >
                GitHub repo
              </Label>
              <Input
                id="githubRepo"
                value={githubRepo}
                placeholder="owner/repo or github.com URL"
                autoComplete="off"
                autoFocus
                onChange={(event) => onGithubRepoChange(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="projectName"
                className="text-dust-grey-300 text-xs font-medium uppercase tracking-wide"
              >
                Project name
              </Label>
              <Input
                id="projectName"
                value={name}
                placeholder="my-project"
                autoComplete="off"
                onChange={(event) => {
                  setName(event.target.value);
                  setNameWasEdited(true);
                }}
              />
            </div>
          </div>

          {showDetectedSection && (
            <div
              className={cn(
                'rounded-md border px-4 py-3 transition-colors',
                inspection
                  ? 'border-pine-teal-800/60 bg-pine-teal-950/40'
                  : 'border-dust-grey-800 bg-dust-grey-900/30',
              )}
            >
              {isInspecting ? (
                <div className="flex items-center gap-2 text-xs text-dust-grey-400">
                  <LoaderCircle
                    size={13}
                    className="animate-spin text-pine-teal-500"
                  />
                  <span>
                    Reading{' '}
                    <span className="font-mono text-dust-grey-300">
                      askew.stack.toml
                    </span>
                    …
                  </span>
                </div>
              ) : inspection ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 text-xs text-pine-teal-400">
                    <CheckCircle2 size={13} />
                    <span>
                      Detected from{' '}
                      <span className="font-mono text-pine-teal-300">
                        {inspection.configBranch}
                      </span>{' '}
                      in{' '}
                      <span className="font-mono text-pine-teal-300">
                        {inspection.normalizedRepo}
                      </span>
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <DetectedField
                      label="Askew stack"
                      value={inspection.stackName}
                    />
                    <DetectedField
                      label="Dev service"
                      value={inspection.devService}
                    />
                    <DetectedField
                      label="Agent"
                      value={inspection.agent ?? ''}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {inspectError && (
            <div className="flex items-center gap-2 rounded-md border border-rose-900/50 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-300">
              <AlertCircle size={13} className="shrink-0" />
              {inspectError}
            </div>
          )}

          {submitError && (
            <div className="flex items-center gap-2 rounded-md border border-rose-900/50 bg-rose-950/30 px-4 py-2.5 text-xs text-rose-300">
              <AlertCircle size={13} className="shrink-0" />
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline-dark"
              size="sm"
              onClick={closePanel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={
                isSubmitting ||
                isInspecting ||
                !inspection ||
                !isNonEmptyString(name.trim()) ||
                !isNonEmptyString(githubRepo.trim())
              }
            >
              {isSubmitting ? (
                <LoaderCircle size={13} className="animate-spin" />
              ) : null}
              Create project
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function DetectedField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-[10px] font-medium uppercase tracking-wide text-dust-grey-500">
        {label}
      </p>
      <p className="truncate font-mono text-xs text-dust-grey-200">
        {value || '—'}
      </p>
    </div>
  );
}

function looksLikeGitHubRepo(value: string) {
  return (
    /^https?:\/\/github\.com\/[^/]+\/[^/]+/i.test(value) ||
    /^git@github\.com:[^/]+\/[^/]+/i.test(value) ||
    /^[^/\s]+\/[^/\s]+$/.test(value)
  );
}

function getRepoName(githubRepoInput: string) {
  const input = githubRepoInput.trim();
  if (!isNonEmptyString(input)) {
    return '';
  }

  const urlMatch = input.match(/^https?:\/\/github\.com\/[^/]+\/([^/]+)/i);
  if (urlMatch?.[1]) {
    return urlMatch[1].replace(/\.git$/i, '');
  }

  const sshMatch = input.match(/^git@github\.com:[^/]+\/([^/]+)/i);
  if (sshMatch?.[1]) {
    return sshMatch[1].replace(/\.git$/i, '');
  }

  const shortMatch = input.match(/^[^/]+\/([^/]+)$/);
  if (shortMatch?.[1]) {
    return shortMatch[1];
  }

  return '';
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Unexpected error. Please try again.';
}
