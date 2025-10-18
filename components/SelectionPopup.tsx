import React, { forwardRef } from 'react';

interface SelectionPopupProps {
  x: number;
  y: number;
  onExplain: () => void;
  onMakeStory: () => void;
  onMakePodcast: () => void;
  onMakeVideo: () => void;
}

export const SelectionPopup = forwardRef<HTMLDivElement, SelectionPopupProps>(({ x, y, onExplain, onMakeStory, onMakePodcast, onMakeVideo }, ref) => {
  const style = {
    position: 'fixed' as const,
    top: `${y}px`,
    left: `${x}px`,
    // Position the popup slightly above and centered on the selection
    transform: 'translate(-50%, -110%)', 
    zIndex: 1000,
  };

  return (
    // Using onMouseDown with preventDefault stops the textarea from losing focus (blurring),
    // which would otherwise hide the popup before the onClick could fire.
    <div ref={ref} style={style} className="animate-fade-in" onMouseDown={(e) => e.preventDefault()}>
      <div className="flex items-center gap-1 bg-slate-700 p-1 rounded-lg shadow-2xl border border-slate-600">
        <button
          onClick={onExplain}
          className="bg-blue-600 text-white font-semibold px-4 py-2 rounded-md hover:bg-blue-500 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          Explain
        </button>
        <button
          onClick={onMakeStory}
          className="bg-teal-600 text-white font-semibold px-4 py-2 rounded-md hover:bg-teal-500 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-400"
        >
          Make A Story
        </button>
        <button
          onClick={onMakePodcast}
          className="bg-purple-600 text-white font-semibold px-4 py-2 rounded-md hover:bg-purple-500 transition-colors focus:outline-none focus:ring-2 focus:ring-purple-400"
        >
          Podcast Toiri Korun
        </button>
        <button
          onClick={onMakeVideo}
          className="bg-red-600 text-white font-semibold px-4 py-2 rounded-md hover:bg-red-500 transition-colors focus:outline-none focus:ring-2 focus:ring-red-400"
        >
          Video Toiri Korun
        </button>
      </div>
    </div>
  );
});

SelectionPopup.displayName = 'SelectionPopup';