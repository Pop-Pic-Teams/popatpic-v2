'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useNavigate, useLocation } from '../utils/navigation';
import { LogIn, LogOut, Palette, Shield, ChevronDown, Menu, X, Home, Sparkles, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

const [currentHash, setCurrentHash] = useState('');

  useEffect(() => {
    const checkActiveSection = () => {
      if (location.pathname !== '/') {
        setCurrentHash('');
        return;
      }

      // 1. Cek dari hash URL
      if (window.location.hash === '#about') {
        setCurrentHash('#about');
        return;
      }

      // 2. Cek dari posisi scroll elemen #about di layar
      const aboutElement = document.getElementById('about');
      if (aboutElement) {
        const rect = aboutElement.getBoundingClientRect();
        if (rect.top <= 350 && rect.bottom >= 100) {
          setCurrentHash('#about');
          return;
        }
      }

      setCurrentHash('');
    };

    checkActiveSection();

    // Jika mendarat dari rute lain dengan hash #about, scroll ke elemen setelah render
    if (location.pathname === '/' && window.location.hash === '#about') {
      const timer = setTimeout(() => {
        const el = document.getElementById('about');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
      return () => clearTimeout(timer);
    }

    window.addEventListener('scroll', checkActiveSection);
    window.addEventListener('hashchange', checkActiveSection);
    return () => {
      window.removeEventListener('scroll', checkActiveSection);
      window.removeEventListener('hashchange', checkActiveSection);
    };
  }, [location.pathname]);

  const isAbout = location.pathname === '/' && currentHash === '#about';
  const isHome = location.pathname === '/' && !isAbout;

  const handleGoHome = () => {
    setCurrentHash('');
    setMobileMenuOpen(false);
    if (window.location.hash) window.history.pushState(null, '', '/');
    navigate('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoFrames = () => {
    setCurrentHash('');
    setMobileMenuOpen(false);
    navigate('/frames');
  };

  const handleGoAbout = (e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentHash('#about');
    setMobileMenuOpen(false);

    if (location.pathname !== '/') {
      navigate('/#about');
    } else {
      window.history.pushState(null, '', '/#about');
      const aboutEl = document.getElementById('about');
      if (aboutEl) {
        aboutEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <header className="fixed top-0 z-50 w-full border-b border-[#3D2418] bg-[#4B2E1F] backdrop-blur-md">
      <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <button
          onClick={handleGoHome}
          className="flex items-center text-left group cursor-pointer"
        >
          <div className="text-xl sm:text-2xl font-['Instrument_Serif',serif] font-normal tracking-tight text-[#FDFFEB]" style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}>
            Pop<span className="text-[#F4B8A5]">@</span><span className="text-[#FDFFEB] italic">Pic!</span>
          </div>
        </button>

        {/* Public Desktop/Tablet Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#FDFFEB]/80">
          <button
            onClick={handleGoHome}
            className={`transition-colors hover:text-[#FDFFEB] cursor-pointer ${
              isHome ? 'text-[#FDFFEB] font-bold border-b-2 border-[#FDFFEB] pb-0.5' : 'text-[#FDFFEB]/80'
            }`}
          >
            Home
          </button>

          <button
            onClick={handleGoFrames}
            className={`transition-colors hover:text-[#FDFFEB] cursor-pointer ${
              location.pathname === '/frames' || location.pathname === '/browse-frames'
                ? 'text-[#FDFFEB] font-bold border-b-2 border-[#FDFFEB] pb-0.5'
                : 'text-[#FDFFEB]/80'
            }`}
          >
            Frames
          </button>

          <Link
            href="/#about"
            onClick={handleGoAbout}
            className={`transition-colors hover:text-[#FDFFEB] cursor-pointer ${
              isAbout
                ? 'text-[#FDFFEB] font-bold border-b-2 border-[#FDFFEB] pb-0.5'
                : 'text-[#FDFFEB]/80'
            }`}
          >
            About
          </Link>

          {/* Conditional links for authenticated users */}
          {currentUser?.role === 'Creator' && (
            <button
              onClick={() => navigate('/creator-dashboard')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                location.pathname === '/creator-dashboard'
                  ? 'bg-[#3D2418] text-[#FDFFEB] border border-[#FDFFEB]/30'
                  : 'text-[#FDFFEB]/85 hover:bg-[#3D2418]'
              }`}
            >
              <Palette className="h-3.5 w-3.5 text-[#FDFFEB]" />
              <span>Studio</span>
            </button>
          )}

          {currentUser?.role === 'Admin' && (
            <button
              onClick={() => navigate('/admin-dashboard')}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                location.pathname === '/admin-dashboard'
                  ? 'bg-[#3D2418] text-[#FDFFEB] border border-[#FDFFEB]/30'
                  : 'text-[#FDFFEB]/85 hover:bg-[#3D2418]'
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-[#FDFFEB]" />
              <span>Admin</span>
            </button>
          )}
        </nav>

        {/* Header Right Actions */}
        <div className="flex items-center gap-2">
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1.5 sm:gap-2 rounded-lg border border-[#FDFFEB]/30 bg-[#3D2418] px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#FDFFEB] hover:bg-[#2C1910] transition-colors shadow-xs cursor-pointer"
              >
                <div
                  className="flex h-5 w-5 items-center justify-center rounded text-[#4B2E1F] bg-[#DEE6BD] text-[10px] font-bold"
                >
                  {currentUser.role === 'Admin' ? 'A' : 'C'}
                </div>
                <span className="max-w-[75px] sm:max-w-[90px] truncate text-[#FDFFEB]">{currentUser.name}</span>
                <ChevronDown className="h-3 w-3 text-[#FDFFEB]/70" />
              </button>

              {/* Profile Dropdown */}
              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-lg border border-[#B8C8DB] bg-[#FDFFEB] p-1.5 shadow-md z-50">
                  <div className="px-2.5 py-2 border-b border-[#DE9784]/30">
                    <p className="text-xs font-semibold text-[#4B2E1F] truncate">{currentUser.name}</p>
                    <p className="text-[10px] text-[#4B2E1F]/70 truncate">{currentUser.email}</p>
                    <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase bg-[#DEE6BD] text-[#4B2E1F]">
                      {currentUser.role}
                    </span>
                  </div>

                  <div className="py-1">
                    {currentUser.role === 'Creator' && (
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          navigate('/creator-dashboard');
                        }}
                        className="w-full flex items-center gap-2 rounded px-2.5 py-1.5 text-xs font-medium text-[#4B2E1F] hover:bg-[#DEE6BD]/60 text-left transition-colors cursor-pointer"
                      >
                        <Palette className="h-3.5 w-3.5 text-[#4B2E1F]" />
                        <span>Studio</span>
                      </button>
                    )}

                    {currentUser.role === 'Admin' && (
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          navigate('/admin-dashboard');
                        }}
                        className="w-full flex items-center gap-2 rounded px-2.5 py-1.5 text-xs font-medium text-[#4B2E1F] hover:bg-[#DEE6BD]/60 text-left transition-colors cursor-pointer"
                      >
                        <Shield className="h-3.5 w-3.5 text-[#4B2E1F]" />
                        <span>Admin Console</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setDropdownOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2 rounded px-2.5 py-1.5 text-xs font-medium text-[#4B2E1F]/70 hover:bg-[#F4B8A5]/30 text-left transition-colors cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-[#FDFFEB]/30 bg-[#3D2418] px-3.5 py-1.5 text-xs font-semibold text-[#FDFFEB] hover:bg-[#2C1910] transition-colors shadow-xs cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5 text-[#FDFFEB]" />
              <span>Sign In</span>
            </button>
          )}

          {/* Mobile Burger Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#FDFFEB]/30 bg-[#3D2418] text-[#FDFFEB] hover:bg-[#2C1910] transition-colors cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Mobile Burger Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#3D2418] bg-[#4B2E1F] px-4 py-3 space-y-1.5 shadow-lg">
          <button
            onClick={handleGoHome}
            className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              isHome ? 'bg-[#FDFFEB] text-[#4B2E1F]' : 'text-[#FDFFEB]/85 hover:bg-[#3D2418]'
            }`}
          >
            <Home className="h-4 w-4" />
            <span>Home</span>
          </button>

          <button
            onClick={handleGoFrames}
            className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              location.pathname === '/frames' || location.pathname === '/browse-frames'
                ? 'bg-[#FDFFEB] text-[#4B2E1F]'
                : 'text-[#FDFFEB]/85 hover:bg-[#3D2418]'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>Frames</span>
          </button>

          <Link
            href="/#about"
            onClick={handleGoAbout}
            className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              isAbout ? 'bg-[#FDFFEB] text-[#4B2E1F]' : 'text-[#FDFFEB]/85 hover:bg-[#3D2418]'
            }`}
          >
            <Info className="h-4 w-4" />
            <span>About</span>
          </Link>

          {currentUser?.role === 'Creator' && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/creator-dashboard');
              }}
              className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#FDFFEB]/85 hover:bg-[#3D2418] transition-colors cursor-pointer"
            >
              <Palette className="h-4 w-4 text-[#F4B8A5]" />
              <span>Creator Studio</span>
            </button>
          )}

          {currentUser?.role === 'Admin' && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/admin-dashboard');
              }}
              className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#FDFFEB]/85 hover:bg-[#3D2418] transition-colors cursor-pointer"
            >
              <Shield className="h-4 w-4 text-[#F4B8A5]" />
              <span>Admin Console</span>
            </button>
          )}

          {!currentUser && (
            <div className="pt-1.5 border-t border-[#3D2418]">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/login');
                }}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#F4B8A5] text-[#4B2E1F] px-3 py-2 text-xs font-bold hover:bg-[#EAA996] transition-colors cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
