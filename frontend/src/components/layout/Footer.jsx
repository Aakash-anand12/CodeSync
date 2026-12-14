import Logo from '../ui/Logo.jsx';
import Container from '../ui/Container.jsx';
import { NAV_LINKS } from '../../constants/site.js';

export default function Footer() {
  return (
    <footer className="border-t border-line py-10">
      <Container className="flex flex-col items-center justify-between gap-6 sm:flex-row">
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <Logo />
          <p className="text-sm text-slate-500">A real-time collaborative code editor.</p>
        </div>
        <nav className="flex gap-6 text-sm text-slate-500" aria-label="Footer">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="transition hover:text-white">
              {link.label}
            </a>
          ))}
        </nav>
        <p className="text-sm text-slate-600">© {new Date().getFullYear()} CodeSync</p>
      </Container>
    </footer>
  );
}
