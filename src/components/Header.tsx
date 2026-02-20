import { Link } from '@tanstack/react-router';
import { Layers, Plus } from 'lucide-react';

export default function Header() {
  return (
    <header className="h-14 px-6 flex items-center justify-between border-b border-dust-grey-800 bg-dust-grey-950">
      <Link to="/" className="flex items-center gap-2 group">
        <Layers size={18} className="text-pine-teal-400" />
        <span className="text-dust-grey-100 font-semibold tracking-tight text-sm">
          askew
        </span>
      </Link>

      <nav className="flex items-center gap-1">
        <Link
          to="/"
          className="px-3 py-1.5 text-xs text-dust-grey-400 hover:text-dust-grey-100 rounded-md hover:bg-dust-grey-900 transition-colors"
          activeProps={{
            className:
              'px-3 py-1.5 text-xs text-dust-grey-100 rounded-md bg-dust-grey-900 transition-colors',
          }}
        >
          Stacks
        </Link>
      </nav>

      <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md bg-pine-teal-700 hover:bg-pine-teal-600 text-pine-teal-50 transition-colors font-medium">
        <Plus size={13} />
        New Stack
      </button>
    </header>
  );
}
