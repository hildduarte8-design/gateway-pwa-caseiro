import React, { useState, useRef } from 'react';
import ReactDOM from 'react-dom';

interface TooltipProps {
  content: string;
  children: React.ReactNode;
  disabled?: boolean;
}

export function Tooltip({ content, children, disabled = false }: TooltipProps) {
  const [visivel, setVisivel] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (disabled) return;
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setCoords({
        top: rect.top + rect.height / 2,
        left: rect.right + 10,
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
      className="w-full flex items-center"
    >
      {children}
      {visivel && !disabled && ReactDOM.createPortal(
        <div 
          style={{ top: `${coords.top}px`, left: `${coords.left}px`, transform: 'translateY(-50%)' }}
          className="fixed px-3 py-1.5 bg-gray-900 dark:bg-slate-800 text-white dark:text-gray-100 text-xs font-semibold rounded-md shadow-2xl z-[99999] whitespace-nowrap pointer-events-none border border-gray-700/40 dark:border-slate-700 animate-in fade-in zoom-in-95 duration-150"
        >
          {content}
        </div>,
        document.body
      )}
    </div>
  );
}
