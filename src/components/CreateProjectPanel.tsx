import { useEffect, useRef, useState } from 'react';
import { AlertCircle, LoaderCircle } from 'lucide-react';
import { createProject, inspectGitHubRepo } from '@/server/server-fns/projects';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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

  useEffect(() => {
    if (!open) {
      return;
    }

    const suggestedName = getRepoName(githubRepo);
    if (suggestedName && (!nameWasEdited || !name.trim())) {
      setName(suggestedName);
    }
  }, [githubRepo, nameWasEdited, name, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const repoInput = githubRepo.trim();
    if (!repoInput) {
      setInspection(null);
      setInspectError(null);
      setIsInspecting(false);
      return;
    }

    if (!looksLikeGitHubRepo(repoInput)) {
      setInspection(null);
      setInspectError('Use owner/repo or a github.com URL.');
      setIsInspecting(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsInspecting(true);
    setInspectError(null);
    setSubmitError(null);

    const timer = setTimeout(async () => {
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

    return () => {
      clearTimeout(timer);
    };
  }, [githubRepo, open]);

  if (!open) {
    return null;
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
    setGithubRepo('');
    setName('');
    setNameWasEdited(false);
    setInspection(null);
    setInspectError(null);
    setSubmitError(null);
    setIsInspecting(false);
    requestIdRef.current += 1;
  }

  return (
    <Card className="mb-6 border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="p-5">
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="githubRepo">GitHub repo</Label>
              <Input
                id="githubRepo"
                value={githubRepo}
                placeholder="owner/repo"
                autoComplete="off"
                onChange={(event) => setGithubRepo(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="projectName">Name</Label>
              <Input
                id="projectName"
                value={name}
                placeholder="Project name"
                autoComplete="off"
                onChange={(event) => {
                  setName(event.target.value);
                  setNameWasEdited(true);
                }}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="askewStack">Askew stack</Label>
              <Input
                id="askewStack"
                readOnly
                value={inspection?.stackName ?? ''}
                placeholder={
                  isInspecting ? 'Inspecting...' : 'Not detected yet'
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="devService">Dev service</Label>
              <Input
                id="devService"
                readOnly
                value={inspection?.devService ?? ''}
                placeholder={
                  isInspecting ? 'Inspecting...' : 'Not detected yet'
                }
              />
            </div>
          </div>

          {inspection ? (
            <p className="text-xs text-dust-grey-600">
              Loaded from{' '}
              <span className="font-mono">{inspection.configBranch}</span>{' '}
              branch in{' '}
              <span className="font-mono">{inspection.normalizedRepo}</span>.
            </p>
          ) : null}

          {isInspecting ? (
            <p className="text-xs text-dust-grey-600 flex items-center gap-2">
              <LoaderCircle size={12} className="animate-spin" />
              Reading askew.stack.toml...
            </p>
          ) : null}

          {inspectError ? (
            <p className="text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle size={12} />
              {inspectError}
            </p>
          ) : null}

          {submitError ? (
            <p className="text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle size={12} />
              {submitError}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-dust-grey-200 hover:bg-dust-grey-900 hover:text-dust-grey-100"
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
                !name.trim() ||
                !githubRepo.trim()
              }
            >
              {isSubmitting ? (
                <LoaderCircle size={12} className="animate-spin" />
              ) : null}
              Create project
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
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
  if (!input) {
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
