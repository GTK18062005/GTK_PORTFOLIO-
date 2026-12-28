import React, { Suspense, lazy } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';

// Code-split heavy below-the-fold sections, Admin CMS, and Chatbot drawer for ultra-fast initial load
const PortfolioSections = lazy(() => import('./components/PortfolioSections'));
const ChatbotWidget = lazy(() => import('./components/ChatbotWidget'));
const AdminPortal = lazy(() => import('./components/AdminPortal'));

function SectionsSkeleton() {
  return (
    <div className="bg-[#050505] border-t border-white/[0.06] py-24 px-5 sm:px-8 lg:px-12">
      <div className="max-w-[1380px] mx-auto space-y-6 animate-pulse">
        <div className="h-4 w-36 rounded bg-white/10" />
        <div className="h-10 w-80 max-w-full rounded bg-white/10" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 rounded-2xl border border-white/10 bg-white/[0.03]" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-[#050505] text-white relative">
      <Navbar />
      <main>
        <HeroSection />
        <Suspense fallback={<SectionsSkeleton />}>
          <PortfolioSections />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <ChatbotWidget />
      </Suspense>
      <Suspense fallback={null}>
        <AdminPortal />
      </Suspense>
    </div>
  );
}
