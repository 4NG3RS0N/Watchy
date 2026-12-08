import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { FilmIcon } from '../components/icons';

export function NotFoundPage() {
  return (
    <>
      <Seo title="Page not found" description="That page does not exist on Watchy." path="/404" noindex />

      <div className="container-px flex min-h-[70vh] flex-col items-center justify-center py-28 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
          <FilmIcon className="h-7 w-7" />
        </span>
        <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.24em] text-accent">404</p>
        <h1 className="mt-3 max-w-xl text-3xl font-black tracking-tight text-white sm:text-4xl">
          This scene is not in the final cut.
        </h1>
        <p className="mt-3 max-w-md text-sm text-zinc-400">
          The page you were looking for moved, was removed, or never existed. The rest of Watchy is still rolling.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            Back to home
          </Link>
          <Link to="/browse/movie" className="btn-secondary">
            Browse movies
          </Link>
          <Link to="/browse/tv" className="btn-secondary">
            Browse shows
          </Link>
        </div>
      </div>
    </>
  );
}
