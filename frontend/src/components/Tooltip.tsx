import React, { useState, useRef } from 'react';
import ReactDOM from 'react-dom';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  disabled?: boolean;
  side?: 'right' | 'left'; // 🚀 Novo: permite escolher para qual lado o balão abre
}

export function Tooltip({ content, children, disabled = false, side = 'right' }: TooltipProps) {
  const [visivel, setVisivel] = useState(false);
  const [coords, setCoords] = useState({ top: 0, x: 0 });
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (disabled) return;
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setCoords({
        top: rect.top + rect.height / 2,
        x: side === 'left' ? rect.left - 10 : rect.right + 10,
      });
      setVisivel(true);
    }
  };

  const handleMouseLeave = () => {
    setVisivel(false);
  };

  return (
    <div 
      ref={ref} 
      onMouseEnter={handleMouseEnter} 
      onMouseLeave={handleMouseLeave}
      className="inline-flex items-center"
    >
      {children}
      {visivel && !disabled && ReactDOM.createPortal(
        <div 
          style={{ 
            top: `${coords.top}px`, 
            left: `${coords.x}px`, 
            transform: side === 'left' ? 'translate(-100%, -50%)' : 'translateY(-50%)' 
          }}
          className="fixed px-3 py-1.5 bg-gray-900 dark:bg-slate-800 text-white dark:text-gray-100 text-xs font-semibold rounded-md shadow-2xl z-[99999] whitespace-nowrap pointer-events-none border border-gray-700/40 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150"
        >
          {content}
        </div>,
        document.body
      )}
    </div>
  );
}
