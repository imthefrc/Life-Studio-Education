
import React from 'react';

interface HighlightedTextProps {
  text: string | undefined;
  highlightInfo: { id: string; wordIndex: number; } | null;
  id: string;
  className?: string;
}

export const HighlightedText: React.FC<HighlightedTextProps> = ({ text, highlightInfo, id, className }) => {
  if (!text) {
    return null;
  }

  // Memoize the split parts to avoid re-calculation on every render
  const parts = React.useMemo(() => text.split(/(\s+)/), [text]);
  let wordCounter = -1;

  return (
    <div className={className || "text-slate-300 leading-relaxed whitespace-pre-wrap"}>
      {parts.map((part, i) => {
        // Only non-whitespace parts are considered "words" for highlighting
        if (part.trim().length > 0) {
          wordCounter++;
          const isHighlight = highlightInfo?.id === id && highlightInfo.wordIndex === wordCounter;
          return (
            <span key={i} className={isHighlight ? 'bg-blue-500/50 rounded transition-all duration-100' : ''}>
              {part}
            </span>
          );
        } else {
          // Render whitespace parts as they are
          return <React.Fragment key={i}>{part}</React.Fragment>;
        }
      })}
    </div>
  );
};
