import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { StickyRegisterBar } from './components/StickyRegisterBar';
import { HomePage } from './pages/HomePage';
import { RegisterPage } from './pages/RegisterPage';
import { attachLiquidGlass } from './lib/liquidGlass';

function AppShell() {
  const { pathname } = useLocation();
  const [scrollProgress, setScrollProgress] = useState(0);

  // Attach 3-tier Liquid Glass refraction engine (Chromium-only SVG map, blur fallback everywhere else)
  useEffect(() => {
    const lg = attachLiquidGlass();
    const t = setTimeout(() => lg.refresh(), 120);
    return () => {
      clearTimeout(t);
      lg.destroy();
    };
  }, [pathname]);

  // Reset scroll to top on route change & refresh ScrollTrigger positions
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setScrollProgress(0);
    const t = setTimeout(() => {
      ScrollTrigger.refresh();
    }, 150);
    return () => clearTimeout(t);
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8FB]">
      <Navbar scrollProgress={scrollProgress} />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onScrollProgress={setScrollProgress} />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<HomePage onScrollProgress={setScrollProgress} />} />
        </Routes>
      </div>
      <Footer />
      <StickyRegisterBar />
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
