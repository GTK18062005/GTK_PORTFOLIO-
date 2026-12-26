import React from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import PortfolioSections from './components/PortfolioSections';
import ChatbotWidget from './components/ChatbotWidget';
import AdminPortal from './components/AdminPortal';

export default function App() {
  return (
    <div className="min-h-screen bg-[#050505] text-white relative">
      <Navbar />
      <main>
        <HeroSection />
        <PortfolioSections />
      </main>
      <ChatbotWidget />
      <AdminPortal />
    </div>
  );
}

