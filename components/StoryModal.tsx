
import React, { useState } from 'react';
import { Spinner } from './Spinner';
import { PauseIcon, PlayIcon, StarFilledIcon, StarIcon, CopyIcon, CheckIcon, RepeatIcon, DownloadIcon } from './IconComponents';
import { HighlightedText } from './HighlightedText';

type StoryContent = { title: string; story: string; topic: string; };

interface StoryModalProps {
  story: StoryContent | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
  isTtsEnabled: boolean;
  activeAudio: { id: string; audio: HTMLAudioElement; isPlaying: boolean; } | null;
  onToggleAudio: (id: string, textGenerator: () => string) => void;
  isFavorite: boolean;
  onToggleFavorite: (story: StoryContent) => void;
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
    return <button onClick={onClick} className="text-slate-300 hover:text-white transition-colors" title="Play"><PlayIcon /></button>;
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

export const StoryModal: React.FC<StoryModalProps> = ({ story, isLoading, error, onClose, isTtsEnabled, activeAudio, onToggleAudio, isFavorite, onToggleFavorite, highlightInfo, loopStates, onToggleLoop, isDownloading, onDownloadAudio }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div 
        className="w-full max-w-2xl bg-slate-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-4 relative border border-slate-600 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors z-10"
          aria-label="Close story"
        >
            <CloseIcon />
        </button>

        {isLoading && (
          <div className="flex flex-col items-center justify-center h-48">
            <Spinner />
            <p className="mt-4 text-slate-400">Crafting your story...</p>
          </div>
        )}
        
        {error && !isLoading && (
            <div className="text-center p-8">
                 <p className="text-red-400 font-semibold text-lg">Failed to Create Story</p>
                 <p className="text-slate-300 mt-2">{error}</p>
            </div>
        )}

        {story && !isLoading && (
          <div className="animate-fade-in">
            <header className="border-b border-slate-700 pb-3 mb-4 flex justify-between items-center">
                <div className="flex-1 text-center">
                    <h2 className="text-3xl font-bold text-teal-300 pr-20">{story.title}</h2>
                </div>
                <div className="absolute top-1/2 right-0 -translate-y-1/2 flex items-center gap-3">
                    <button
                        onClick={() => onToggleFavorite(story)}
                        className="text-slate-400 hover:text-yellow-400 transition-colors"
                        title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                        {isFavorite ? <StarFilledIcon /> : <StarIcon />}
                    </button>
                    <CopyButton textToCopy={story.story} />
                    {isTtsEnabled && (
                        <div className="flex items-center gap-1.5">
                            <AudioControlButton id="story" activeAudio={activeAudio} onClick={() => onToggleAudio('story', () => story.story || '')} />
                            <button
                                onClick={() => onToggleLoop('story')}
                                className={`p-1 rounded-full transition-colors ${loopStates['story'] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                title={loopStates['story'] ? 'Disable Loop' : 'Enable Loop'}
                            >
                                <RepeatIcon />
                            </button>
                            <button
                                onClick={() => onDownloadAudio('story', () => story.story || '')}
                                className="text-slate-400 hover:text-blue-400 transition-colors"
                                disabled={isDownloading['story']}
                                title="Download Audio"
                            >
                                {isDownloading['story'] ? <Spinner /> : <DownloadIcon />}
                            </button>
                        </div>
                    )}
                </div>
            </header>
            <HighlightedText text={story.story} highlightInfo={highlightInfo} id="story" className="text-slate-300 leading-relaxed whitespace-pre-wrap text-lg" />
          </div>
        )}
      </div>
    </div>
  );
};