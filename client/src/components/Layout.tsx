import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Footer } from './Footer';
import { Header } from './Header';
import { LoadingBlock } from './States';

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col bg-ink">
      <Header />
      <main id="main" className="flex-1">
        <Suspense
          fallback={
            <div className="container-px pt-28">
              <LoadingBlock label="Loading Watchy" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
