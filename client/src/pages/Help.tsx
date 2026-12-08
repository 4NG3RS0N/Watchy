import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';

const faqs = [
  {
    question: 'Where does the playback come from?',
    answer:
      'Watchy does not host video. The player is embedded from a third-party provider and the media stays on that platform. Watchy only links to it.',
  },
  {
    question: 'Do I need an account to browse?',
    answer:
      'No. You can browse, search and read every detail page without signing in. An account is required to play titles, keep a watchlist and resume where you left off.',
  },
  {
    question: 'How do I save a title?',
    answer:
      'Hover a poster and press the + button, or use the Watchlist button on a detail page. Everything you save appears in My Library.',
  },
  {
    question: 'Why is my continue-watching position not exact?',
    answer:
      'The player is a cross-origin iframe, so Watchy records which title, season and episode you opened rather than the exact second. For TV, progress reflects your position in the season order.',
  },
  {
    question: 'How do I remove my account data?',
    answer:
      'Contact support from the address on this page and we will remove your account, library and history. You can also remove individual titles from My Library at any time.',
  },
];

export function HelpPage() {
  return (
    <>
      <Seo title="Get help" description="Answers about Watchy playback, accounts and libraries." path="/help" />

      <div className="container-px pt-24 sm:pt-28">
        <div className="max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">Support</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">Get help</h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">
            Short answers to the things people ask most. If something still looks broken, email{' '}
            <a href="mailto:help@watchy.app" className="font-semibold text-white hover:text-accent-soft">
              help@watchy.app
            </a>{' '}
            and include the page you were on.
          </p>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.question}
                className="group rounded-2xl border border-white/10 bg-surface p-5 open:border-white/20"
              >
                <summary className="cursor-pointer list-none text-sm font-semibold text-white marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {faq.question}
                    <span className="text-zinc-500 transition group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{faq.answer}</p>
              </details>
            ))}
          </div>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-surface p-5">
              <h2 className="text-sm font-semibold text-white">Quick links</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <Link to="/library" className="text-zinc-400 hover:text-white">
                    My Library
                  </Link>
                </li>
                <li>
                  <Link to="/browse/movie" className="text-zinc-400 hover:text-white">
                    Browse movies
                  </Link>
                </li>
                <li>
                  <Link to="/browse/tv" className="text-zinc-400 hover:text-white">
                    Browse TV shows
                  </Link>
                </li>
                <li>
                  <Link to="/legal/dmca" className="text-zinc-400 hover:text-white">
                    DMCA information
                  </Link>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-surface p-5">
              <img src="/tmdb-logo.svg" alt="TMDB" className="h-6 w-auto" />
              <p className="mt-3 text-xs leading-relaxed text-zinc-400">
                This product uses the TMDB API but is not endorsed or certified by TMDB.
              </p>
              <a
                href="https://www.themoviedb.org/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-block text-xs font-semibold text-zinc-300 hover:text-white"
              >
                themoviedb.org
              </a>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
