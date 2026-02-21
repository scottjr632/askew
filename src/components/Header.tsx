import { Link } from '@tanstack/react-router';
import { Layers, Plus } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';

export default function Header() {
  const navLinkClass = buttonVariants({
    size: 'xs',
    variant: 'nav',
  });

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
          className={navLinkClass}
          activeProps={{
            className: buttonVariants({
              size: 'xs',
              variant: 'nav-active',
            }),
          }}
        >
          Stacks
        </Link>
      </nav>

      <Button size="xs" variant="primary">
        <Plus size={13} />
        New Stack
      </Button>
    </header>
  );
}
