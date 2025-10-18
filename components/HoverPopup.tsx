
import React from 'react';
import { Spinner } from './Spinner';

interface HoverPopupProps {
  x: number;
  y: number;
  text: string;
  translation: string;
  isLoading: boolean;
  onExplain: (word: string) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

export const HoverPopup: React.FC<HoverPopupProps> = ({ x, y, text, translation, isLoading, onExplain, onMouseEnter, onMouseLeave }) => {
  const style: React.CSSProperties = {
    position: 'fixed',
    top: `${y}px`,
    left: `${x}px`,
    transform: 'translate(15px, 15px)', // Position slightly offset from cursor
    zIndex: 2000,
  };

  const handleClick = () => {
    if (!isLoading && text) {
      onExplain(text);
    }
  };

  return (
    <div 
      style={style} 
      className={`bg-slate-900/90 text-white p-2 rounded-md shadow-lg border border-slate-700 animate-fade-in text-sm max-w-xs ${!isLoading && text ? 'cursor-pointer hover:bg-slate-700/90' : ''}`}
      data-hover-popup // For outside click detection
      onClick={handleClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {isLoading ? (
        <div className="flex items-center gap-2">
            <span>Translating "{text}"...</span>
            <Spinner />
        </div>
      ) : (
        <span><strong>{text}</strong> → {translation}</span>
      )}
    </div>
  );
};
