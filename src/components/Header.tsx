import React, { useState } from 'react';
import { LogIn, Menu, ShoppingBag, X } from 'lucide-react';
import { NavSection } from '../types';

interface HeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  isAuthenticated: boolean;
  cartCount: number;
  onOpenCart: () => void;
  onOpenAuth: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'painel', label: 'Painel' },
  { id: 'papelaria', label: 'Documentação' },
  { id: 'pacotes', label: 'Pacotes' },
  { id: 'loja', label: 'Loja' },
  { id: 'gestao', label: 'Gestão' },
];

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  onNavigate,
  isAuthenticated,
  cartCount,
  onOpenCart,
  onOpenAuth,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (section: NavSection) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-md border-b border-[#EAE1D5] no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('painel')}
          className="font-serif text-[1.4rem] font-semibold tracking-tight text-[#260A14] hover:text-[#9F1239] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9F1239]"
        >
          PatePortas
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9F1239] ${
                  isActive
                    ? 'text-[#9F1239] font-semibold'
                    : 'text-[#66555A] hover:text-[#260A14]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-[21px] h-[2.5px] bg-gradient-to-r from-[#9F1239] via-[#C8942E] to-[#9F1239] transition-opacity duration-150 ${
                    isActive ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-full shadow-[0_6px_18px_-6px_rgba(159,18,57,0.55)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">Cesto ({cartCount})</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#9F1239] hover:bg-[#881337] rounded-full shadow-[0_6px_18px_-6px_rgba(159,18,57,0.55)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9F1239]"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Entrar</span>
            </button>
          )}

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border border-[#EAE1D5] bg-white text-[#260A14] hover:bg-[#F6F0E6] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation panel */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#EAE1D5] bg-[#FDFBF7] px-4 py-3">
          <nav aria-label="Navegação móvel" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#9F1239]/10 text-[#9F1239] font-semibold'
                      : 'text-[#66555A] hover:bg-[#F6F0E6] hover:text-[#260A14]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};
