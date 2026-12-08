import { lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthProvider';
import { LibraryProvider } from './context/LibraryProvider';

const HomePage = lazy(() => import('./pages/Home').then((module) => ({ default: module.HomePage })));
const BrowsePage = lazy(() => import('./pages/Browse').then((module) => ({ default: module.BrowsePage })));
const SearchPage = lazy(() => import('./pages/Search').then((module) => ({ default: module.SearchPage })));
const DetailPage = lazy(() => import('./pages/Detail').then((module) => ({ default: module.DetailPage })));
const LoginPage = lazy(() => import('./pages/Login').then((module) => ({ default: module.LoginPage })));
const SignupPage = lazy(() => import('./pages/Signup').then((module) => ({ default: module.SignupPage })));
const LibraryPage = lazy(() => import('./pages/Library').then((module) => ({ default: module.LibraryPage })));
const PartyPage = lazy(() => import('./pages/Party').then((module) => ({ default: module.PartyPage })));
const HelpPage = lazy(() => import('./pages/Help').then((module) => ({ default: module.HelpPage })));
const LegalPage = lazy(() => import('./pages/Legal').then((module) => ({ default: module.LegalPage })));
const NotFoundPage = lazy(() => import('./pages/NotFound').then((module) => ({ default: module.NotFoundPage })));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LibraryProvider>
          <ScrollToTop />
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="browse" element={<Navigate to="/browse/movie" replace />} />
              <Route path="browse/movie" element={<BrowsePage type="movie" />} />
              <Route path="browse/tv" element={<BrowsePage type="tv" />} />
              <Route path="movie/:tmdbId" element={<DetailPage type="movie" />} />
              <Route path="tv/:tmdbId" element={<DetailPage type="tv" />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignupPage />} />
              <Route
                path="library"
                element={
                  <ProtectedRoute>
                    <LibraryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="party/:code"
                element={
                  <ProtectedRoute>
                    <PartyPage />
                  </ProtectedRoute>
                }
              />
              <Route path="help" element={<HelpPage />} />
              <Route path="legal" element={<Navigate to="/legal/terms" replace />} />
              <Route path="legal/:doc" element={<LegalPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </LibraryProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
