import React from 'react';

interface PatePortasLogoProps {
  size?: number;
  className?: string;
  inverted?: boolean;
}

/**
 * Emblema geométrico PatePortas:
 * Portal duplo tradicional angolano com losango Samakaka em rubi festivo e ouro.
 */
export const PatePortasLogo: React.FC<PatePortasLogoProps> = ({
  size = 32,
  className = '',
  inverted = false,
}) => {
  const frameStroke = inverted ? '#FDFBF7' : '#260A14';
  const doorFill = inverted ? '#260A14' : '#FFFFFF';
  const ruby = '#9F1239';
  const gold = '#C8942E';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Moldura arquitetónica do portal */}
      <rect
        x="3"
        y="3"
        width="34"
        height="34"
        rx="4"
        fill={doorFill}
        stroke={frameStroke}
        strokeWidth="1.75"
      />
      {/* Arco superior de entrada (dupla porta) */}
      <path
        d="M11 33V17C11 12.0294 15.0294 8 20 8C24.9706 8 29 12.0294 29 17V33"
        stroke={frameStroke}
        strokeWidth="1.75"
        strokeLinecap="square"
      />
      {/* Linha central das duas folhas da porta */}
      <line
        x1="20"
        y1="8.5"
        x2="20"
        y2="33"
        stroke={frameStroke}
        strokeWidth="1.4"
      />
      {/* Base da soleira em ouro */}
      <line
        x1="8.5"
        y1="33"
        x2="31.5"
        y2="33"
        stroke={gold}
        strokeWidth="1.9"
        strokeLinecap="square"
      />
      {/* Losango Samakaka central em rubi festivo */}
      <path
        d="M20 14L25.5 20.5L20 27L14.5 20.5L20 14Z"
        fill={ruby}
      />
      {/* Núcleo dourado de celebração */}
      <path
        d="M20 17.4L22.7 20.5L20 23.6L17.3 20.5L20 17.4Z"
        fill={gold}
      />
      {/* Puxadores geométricos minimalistas */}
      <rect x="16.2" y="29" width="1.8" height="1.8" fill={frameStroke} />
      <rect x="22" y="29" width="1.8" height="1.8" fill={frameStroke} />
    </svg>
  );
};
