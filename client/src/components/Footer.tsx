import { Link } from 'react-router-dom';
import { API_URL } from '../lib/config';

const links = [
  { label: 'Get help', to: '/help' },
  { label: 'Terms', to: '/legal/terms' },
  { label: 'Privacy', to: '/legal/privacy' },
  { label: 'DMCA', to: '/legal/dmca' },
];

export function Footer() {
  return (
    <footer className="mt-20 border-t border-white/10">
      <div className="container-px flex flex-col items-center gap-5 py-12 pb-[max(3rem,env(safe-area-inset-bottom))] text-center">
        <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="text-zinc-400 transition hover:text-white">
              {link.label}
            </Link>
          ))}
          <a
            href={API_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-400 transition hover:text-white"
          >
            API
          </a>
        </nav>

        <p className="max-w-3xl text-xs leading-relaxed text-zinc-500">
          Watchy does not host, upload, or store any files. Titles shown here are indexed automatically from public
          sources and third-party services. The media stays on those platforms — we only provide links.
        </p>

        <p className="text-xs text-zinc-500">© 2026 Watchy · v1.0</p>
      </div>
    </footer>
  );
}
