import React from 'react';

interface ProximityLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  textColor?: 'white' | 'dark';
}

export function ProximityLogoIcon({ className = "w-10 h-7" }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 76 36" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Circle 1: Sky Blue */}
      <circle cx="20" cy="18" r="16" fill="#00B2FF" />
      
      {/* Circle 2: Royal Blue (Middle) with blend/overlap */}
      <circle cx="38" cy="18" r="16" fill="#0066CC" fillOpacity="0.92" />
      
      {/* Circle 3: Deep Sapphire Blue (Right) */}
      <circle cx="56" cy="18" r="16" fill="#004699" fillOpacity="0.95" />
      
      {/* Central crisp white ring */}
      <circle cx="38" cy="18" r="10.5" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
    </svg>
  );
}

export function ProximityFullLogo({ 
  className = "", 
  variant = "light" 
}: { 
  className?: string; 
  variant?: 'light' | 'dark' 
}) {
  const isLight = variant === 'light'; // Light text on dark bg
  
  return (
    <div className={`flex flex-col items-center select-none ${className}`}>
      {/* 3-Circle Icon */}
      <svg 
        viewBox="0 0 76 36" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="w-16 h-8 sm:w-20 sm:h-10 mb-1.5"
      >
        <circle cx="20" cy="18" r="16" fill="#00B2FF" />
        <circle cx="38" cy="18" r="16" fill="#0066CC" fillOpacity="0.92" />
        <circle cx="56" cy="18" r="16" fill="#004699" fillOpacity="0.95" />
        <circle cx="38" cy="18" r="10.5" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
      </svg>
      
      {/* PROXIMITY Text */}
      <span className={`text-base sm:text-lg font-black tracking-[0.2em] font-display leading-tight ${isLight ? 'text-white' : 'text-[#0A2A5E]'}`}>
        PROXIMITY
      </span>
      
      {/* OUTSOURCING Subtitle */}
      <span className={`text-[9px] sm:text-[10px] font-bold tracking-[0.32em] uppercase leading-none mt-0.5 ${isLight ? 'text-sky-200/90' : 'text-[#5A6E85]'}`}>
        OUTSOURCING
      </span>
    </div>
  );
}
