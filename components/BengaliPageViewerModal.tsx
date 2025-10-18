
import React, { useState } from 'react';
import { type SavedPage } from '../types';
import { Spinner } from './Spinner';
import { PauseIcon, PlayIcon, CopyIcon, CheckIcon, RepeatIcon, DownloadIcon } from './IconComponents';
import { HighlightedText } from './HighlightedText';

interface BengaliPageViewerModalProps {
  page: SavedPage;
  onClose: () => void;
  isTtsEnabled: boolean;
  activeAudio: { id: string; audio: HTMLAudioElement; isPlaying: boolean; } | null;
  onToggleAudio: (id: string, textGenerator: () => string) => void;
  highlightInfo: { id: string; wordIndex: number; } | null;
  loopStates: Record<string, boolean>;
  onToggleLoop: (id: string) => void;
  isDownloading: Record<string, boolean>;
  onDownloadAudio: (id: string, textGenerator: () => string) => void;
}

const CloseIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const AudioControlButton = ({ id, activeAudio, onClick }: { id: string, activeAudio: { id: string; audio: HTMLAudioElement; isPlaying: boolean; } | null, onClick: () => void }) => {
    const isActive = activeAudio?.id === id;
    const isLoading = isActive && !activeAudio.audio.src && activeAudio.isPlaying;
    const isPlaying = isActive && activeAudio.isPlaying;

    if (isLoading) {
        return <button className="text-slate-300" disabled><Spinner /></button>;
    }
    if (isPlaying) {
        return <button onClick={onClick} className="text-slate-300 hover:text-white transition-colors" title="Pause"><PauseIcon /></button>;
    }
    return <button onClick={onClick} className="text-slate-300 hover:text-white transition-colors" title="Listen to Discussion"><PlayIcon /></button>;
};

const CopyButton: React.FC<{ textToCopy: string }> = ({ textToCopy }) => {
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    if (isCopied || !textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className={`flex items-center gap-1.5 text-xs font-semibold px-2 py-1 rounded-md transition-colors ${
        isCopied
          ? 'bg-green-600 text-white'
          : 'bg-slate-600 text-slate-300 hover:bg-slate-500'
      }`}
      disabled={isCopied}
      aria-live="polite"
    >
      {isCopied ? (
        <>
          <CheckIcon />
          <span>Copied</span>
        </>
      ) : (
        <>
          <CopyIcon />
          <span>Copy</span>
        </>
      )}
    </button>
  );
};


export const BengaliPageViewerModal: React.FC<BengaliPageViewerModalProps> = ({ page, onClose, isTtsEnabled, activeAudio, onToggleAudio, highlightInfo, loopStates, onToggleLoop, isDownloading, onDownloadAudio }) => {
  if (!page) return null;

  const audioId = `${page.url}-bengali-tts`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div 
        className="w-full max-w-4xl bg-slate-800 rounded-2xl shadow-2xl relative border border-slate-600 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="p-6 border-b border-slate-700 flex-shrink-0 flex justify-between items-center">
            <div>
                <h2 className="text-2xl font-bold text-teal-300 pr-8">{page.title} (বাংলা)</h2>
                <a href={page.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-400 hover:underline truncate block">
                    {page.url}
                </a>
            </div>
            {page.bengaliContent && (
                <div className="flex items-center gap-3">
                    <CopyButton textToCopy={page.bengaliContent} />
                    {isTtsEnabled && (
                        <div className="flex items-center gap-1.5">
                             <span className="text-sm text-slate-400">Listen:</span>
                            <AudioControlButton 
                                id={audioId}
                                activeAudio={activeAudio}
                                onClick={() => onToggleAudio(audioId, () => page.bengaliContent || '')}
                            />
                            <button
                                onClick={() => onToggleLoop(audioId)}
                                className={`p-1 rounded-full transition-colors ${loopStates[audioId] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                title={loopStates[audioId] ? 'Disable Loop' : 'Enable Loop'}
                            >
                                <RepeatIcon />
                            </button>
                             <button
                                onClick={() => onDownloadAudio(audioId, () => page.bengaliContent || '')}
                                className="text-slate-400 hover:text-blue-400 transition-colors"
                                disabled={isDownloading[audioId]}
                                title="Download Audio"
                            >
                                {isDownloading[audioId] ? <Spinner /> : <DownloadIcon />}
                            </button>
                        </div>
                    )}
                </div>
            )}
             <button
                onClick={onClose}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors z-10"
                aria-label="Close page viewer"
                >
                <CloseIcon />
            </button>
        </header>

        <main className="p-6 overflow-y-auto">
            <HighlightedText text={page.bengaliContent} highlightInfo={highlightInfo} id={audioId} className="text-slate-300 leading-relaxed whitespace-pre-wrap text-lg" />
        </main>

        {page.reviewPoints && page.reviewPoints.length > 0 && (
          <footer className="p-6 border-t border-slate-700 flex-shrink-0 bg-slate-900/50 rounded-b-2xl">
            <h3 className="text-xl font-bold text-yellow-300 mb-3">এক নজরে (At a Glance)</h3>
            <ul className="list-disc list-inside space-y-2 text-slate-300">
              {page.reviewPoints.map((point, index) => (
                <li key={index}>{point}</li>
              ))}
            </ul>
          </footer>
        )}
      </div>
    </div>
  );
};
