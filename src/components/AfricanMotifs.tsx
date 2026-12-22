import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Motivo geométrico Samakaka — estrela/losango tradicional angolano
 */
export const SamakakaDiamondIcon: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 2L22 12L12 22L2 12L12 2Z" stroke="currentColor" strokeWidth="1.6" />
    <path d="M12 6.2L17.8 12L12 17.8L6.2 12L12 6.2Z" stroke="#C8942E" strokeWidth="1.5" />
    <path d="M12 9.4L14.6 12L12 14.6L9.4 12L12 9.4Z" fill="currentColor" />
  </svg>
);

/**
 * Silhueta minimalista inspirada em "O Pensador" (arte Chokwe de Angola) —
 * símbolo de sabedoria familiar, conselho dos mais-velhos e protocolo.
 */
export const PensadorIcon: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="6.2" r="2.6" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M7.5 11.2C7.5 9.8 9.2 9 12 9C14.8 9 16.5 9.8 16.5 11.2L15.2 14.8H8.8L7.5 11.2Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M9.6 8.8L8.4 12.6L10.6 14.8M14.4 8.8L15.6 12.6L13.4 14.8"
      stroke="#C8942E"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.8 14.8L7.5 20.5H16.5L15.2 14.8"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <line x1="6" y1="20.8" x2="18" y2="20.8" stroke="#C8942E" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/**
 * Ícone do Imbondeiro (Baobab angolano) — símbolo de raízes, linhagem e união duradoura.
 */
export const ImbondeiroIcon: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M9.5 20.5C10.2 17.5 10.2 14 9.5 11.5L6.5 8.5M14.5 20.5C13.8 17.5 13.8 14 14.5 11.5L17.5 8.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M12 11.5V6.8M12 8.8L9.2 6.8M12 8.8L14.8 6.8"
      stroke="#C8942E"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M5.5 9C4.2 8.6 3.8 6.8 5.2 5.9C6.1 4.2 8.5 3.6 10.2 4.4C11.2 3.1 12.8 3.1 13.8 4.4C15.5 3.6 17.9 4.2 18.8 5.9C20.2 6.8 19.8 8.6 18.5 9"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <line x1="6" y1="20.8" x2="18" y2="20.8" stroke="#C8942E" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/**
 * Quinda / Cesto Tradicional Angolano — símbolo do dote e das oferendas de Alambamento.
 */
export const QuindaBasketIcon: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M4.5 10.5H19.5L17.5 18.5C17.2 19.6 16.2 20.3 15 20.3H9C7.8 20.3 6.8 19.6 6.5 18.5L4.5 10.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M8.2 10.5C8.2 6.8 9.8 4.5 12 4.5C14.2 4.5 15.8 6.8 15.8 10.5"
      stroke="#C8942E"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path d="M7.2 14.5H16.8M9.5 10.5L10.5 20.3M14.5 10.5L13.5 20.3" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
  </svg>
);

/**
 * Tambor Ngoma / Batuque — símbolo de celebração, música e alegria familiar.
 */
export const NgomaDrumIcon: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <ellipse cx="12" cy="5.5" rx="6" ry="2.3" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M6 5.5L8.2 18.5C8.5 19.8 10.1 20.6 12 20.6C13.9 20.6 15.5 19.8 15.8 18.5L18 5.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M7.2 9.5L12 13.5L16.8 9.5M8 14.5L12 18L16 14.5"
      stroke="#C8942E"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Selo Protocolar de Correspondência Oficial — símbolo de cartas e diplomas cerimoniais.
 */
export const ProtocolScrollIcon: React.FC<IconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="4.5" y="3.5" width="15" height="17" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <line x1="8" y1="8.2" x2="16" y2="8.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <line x1="8" y1="11.5" x2="16" y2="11.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M12 13.8L14.2 16L12 18.2L9.8 16L12 13.8Z" fill="#C8942E" />
  </svg>
);

/**
 * Faixa divisória geométrica africana subtil inspirada nos padrões Samakaka e Sona
 */
export const AfricanMotifDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
    <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#EAE1D5] to-[#C8942E]/50" />
    <div className="flex items-center gap-1.5 text-[#9F1239]">
      <span className="w-1.5 h-1.5 rotate-45 bg-[#C8942E]" />
      <SamakakaDiamondIcon size={16} />
      <span className="w-1.5 h-1.5 rotate-45 bg-[#C8942E]" />
    </div>
    <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#EAE1D5] to-[#C8942E]/50" />
  </div>
);
