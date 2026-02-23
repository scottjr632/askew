import { FolderKanban } from 'lucide-react';
import { Card, CardContent } from '@/client/components/ui/card';

export function NotFoundState() {
  return (
    <Card className="border-dust-grey-800 bg-dust-grey-900/40 py-0 shadow-none">
      <CardContent className="flex min-h-44 flex-col items-center justify-center gap-2 py-10 text-center">
        <FolderKanban size={18} className="text-dust-grey-600" />
        <p className="text-sm font-medium text-dust-grey-300">
          Project not found
        </p>
        <p className="text-xs text-dust-grey-600">
          This project may have been deleted.
        </p>
      </CardContent>
    </Card>
  );
}
