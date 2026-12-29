import { useEffect, useState, lazy, Suspense } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Loader2 } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { StickyRegisterBar } from './components/StickyRegisterBar';
import { HomePage } from './pages/HomePage';
import { RegisterPage } from './pages/RegisterPage';
import { attachLiquidGlass } from './lib/liquidGlass';

// Lazy-load admin bundle so public pages stay fast & lightweight
const AdminPage = lazy(() => import('./pages/AdminPage'));

function AppShell() {
  const { pathname } = useLocation();
  const [scrollProgress, setScrollProgress] = useState(0);
  const isAdminRoute = pathname.startsWith('/admin');

  // Attach 3-tier Liquid Glass refraction engine (Chromium-only SVG map, clear glass fallback elsewhere)
  useEffect(() => {
    const lg = attachLiquidGlass();
    const t = setTimeout(() => lg.refresh(), 140);
    return () => {
      clearTimeout(t);
      lg.destroy();
    };
  }, [pathname]);

  // Reset scroll to top on route change & refresh ScrollTrigger positions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setScrollProgress(0);
    if (!isAdminRoute) {
      const t = setTimeout(() => ScrollTrigger.refresh(), 150);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [pathname, isAdminRoute]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6FA]">
      {!isAdminRoute && <Navbar scrollProgress={scrollProgress} />}
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onScrollProgress={setScrollProgress} />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/admin"
            element={
              <Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center bg-[#F7F6FA]">
                    <Loader2 className="w-6 h-6 animate-spin text-[#5A2982]" />
                  </div>
                }
              >
                <AdminPage />
              </Suspense>
            }
          />
          <Route path="*" element={<HomePage onScrollProgress={setScrollProgress} />} />
        </Routes>
      </div>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <StickyRegisterBar />}
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
