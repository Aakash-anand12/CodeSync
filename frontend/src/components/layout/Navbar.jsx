import { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import Logo from '../ui/Logo.jsx';
import Button from '../ui/Button.jsx';
import Container from '../ui/Container.jsx';
import { NAV_LINKS } from '../../constants/site.js';
import { useScrolled } from '../../hooks/useScrolled.js';
import { useCreateRoom } from '../../hooks/useCreateRoom.js';
import { cn } from '../../lib/cn.js';

export default function Navbar() {
  const scrolled = useScrolled();
  const { createRoom, isCreating } = useCreateRoom();
  const [open, setOpen] = useState(false);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-40 transition-all duration-300',
        scrolled || open ? 'border-b border-line bg-ink/80 backdrop-blur-xl' : 'border-b border-transparent',
      )}
    >
      <Container className="flex h-16 items-center justify-between">
        <Logo credit />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:text-white">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:block">
          <Button size="sm" onClick={createRoom} disabled={isCreating}>
            <Plus className="size-4" /> Create room
          </Button>
        </div>

        <button
          type="button"
          className="grid size-10 place-items-center rounded-lg text-slate-300 hover:bg-white/5 md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </Container>

      {open && (
        <Container className="flex flex-col gap-1 pb-5 md:hidden">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-slate-300 hover:bg-white/5">
              {link.label}
            </a>
          ))}
          <Button className="mt-2" onClick={createRoom} disabled={isCreating}>
            <Plus className="size-4" /> Create room
          </Button>
        </Container>
      )}
    </header>
  );
}
