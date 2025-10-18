
import React, { useState } from 'react';
import { type WordExplanation } from '../types';
import { Spinner } from './Spinner';
import { PauseIcon, PlayIcon, StarFilledIcon, StarIcon, CopyIcon, CheckIcon, RepeatIcon, DownloadIcon } from './IconComponents';
import { HighlightedText } from './HighlightedText';

interface WordDetailModalProps {
  wordDetail: WordExplanation | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
  onWordClick: (word: string) => void;
  onMakeVideo: (word: string) => void;
  isTtsEnabled: boolean;
  activeAudio: { id: string; audio: HTMLAudioElement; isPlaying: boolean; } | null;
  onToggleAudio: (id: string, textGenerator: () => string) => void;
  isFavorite: boolean;
  onToggleFavorite: (word: string) => void;
  highlightInfo: { id: string; wordIndex: number; } | null;
  loopStates: Record<string, boolean>;
  onToggleLoop: (id: string) => void;
  isDownloading: Record<string, boolean>;
  onDownloadAudio: (id: string, textGenerator: () => string) => void;
  language: 'bengali' | 'hindi' | 'english';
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

export const WordDetailModal: React.FC<WordDetailModalProps> = ({ wordDetail, isLoading, error, onClose, onWordClick, onMakeVideo, isTtsEnabled, activeAudio, onToggleAudio, isFavorite, onToggleFavorite, highlightInfo, loopStates, onToggleLoop, isDownloading, onDownloadAudio }) => {
  
  const audioId = wordDetail ? `word-detail-${wordDetail.word}` : '';
  
  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div 
        className="w-full max-w-2xl bg-slate-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-4 relative border border-slate-600 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()} // Prevent closing modal when clicking inside
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors z-10"
          aria-label="Close word details"
        >
            <CloseIcon />
        </button>

        {isLoading && (
          <div className="flex flex-col items-center justify-center h-48">
            <Spinner />
            <p className="mt-4 text-slate-400">Fetching word details...</p>
          </div>
        )}
        
        {error && !isLoading && (
            <div className="text-center p-8">
                 <p className="text-red-400 font-semibold text-lg">Failed to Load Details</p>
                 <p className="text-slate-300 mt-2">{error}</p>
            </div>
        )}

        {wordDetail && !isLoading && (
          <div className="animate-fade-in">
            <div className="border-b border-slate-700 pb-3 mb-4 flex justify-between items-start">
                <div>
                    <h4 className="text-3xl font-bold text-blue-400">{wordDetail.syllabifiedWord} <span className="text-2xl font-normal text-slate-400">({wordDetail.syllabifiedPronunciation}) ({wordDetail.meaningInTargetLanguage})</span></h4>
                </div>
                 <div className="flex items-center gap-3">
                    <button 
                        onClick={() => onToggleFavorite(wordDetail.word)} 
                        className="text-slate-400 hover:text-yellow-400 transition-colors" 
                        title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                    >
                        {isFavorite ? <StarFilledIcon /> : <StarIcon />}
                    </button>
                 </div>
            </div>
             <div className="space-y-4">
                <div className="pt-2">
                    <h5 className="font-semibold text-slate-100">Mnemonic:</h5>
                    <p className="text-slate-300 italic">"{wordDetail.mnemonic}"</p>
                </div>
                <div>
                    <div className="flex justify-between items-center mb-1">
                        <h5 className="font-semibold text-slate-100">Detailed Explanation:</h5>
                        <div className="flex items-center gap-2">
                            {isTtsEnabled && (
                                <div className="flex items-center gap-1.5">
                                    <AudioControlButton id={audioId} activeAudio={activeAudio} onClick={() => onToggleAudio(audioId, () => wordDetail.detailedExplanation || '')} />
                                    <button
                                        onClick={() => onToggleLoop(audioId)}
                                        className={`p-1 rounded-full transition-colors ${loopStates[audioId] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                        title={loopStates[audioId] ? 'Disable Loop' : 'Enable Loop'}
                                    >
                                        <RepeatIcon />
                                    </button>
                                     <button
                                        onClick={() => onDownloadAudio(audioId, () => wordDetail.detailedExplanation || '')}
                                        className="text-slate-400 hover:text-blue-400 transition-colors"
                                        disabled={isDownloading[audioId]}
                                        title="Download Audio"
                                    >
                                        {isDownloading[audioId] ? <Spinner /> : <DownloadIcon />}
                                    </button>
                                </div>
                            )}
                            <CopyButton textToCopy={wordDetail.detailedExplanation} />
                        </div>
                    </div>
                    <HighlightedText text={wordDetail.detailedExplanation} highlightInfo={highlightInfo} id={audioId} className="text-slate-300 leading-relaxed" />
                </div>
                <div>
                    <h5 className="font-semibold text-slate-100">Example:</h5>
                    <p className="text-slate-200 italic mt-1">"{wordDetail.englishExample}"</p>
                    <p className="text-slate-400 mt-1">"{wordDetail.exampleInTargetLanguage}"</p>
                </div>
                {wordDetail.synonyms.length > 0 && (
                    <div>
                        <h5 className="font-semibold text-slate-100">Synonyms:</h5>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {wordDetail.synonyms.map((syn, i) => (
                                <button 
                                    key={`modal-syn-${i}`} 
                                    onClick={() => onWordClick(syn.english)} 
                                    onDoubleClick={() => onMakeVideo(syn.english)}
                                    title="Click for details, double-click for video"
                                    className="bg-sky-800/70 text-sky-200 px-3 py-1 rounded-full text-sm hover:bg-sky-700 transition-colors cursor-pointer disabled:opacity-50" 
                                    disabled={isLoading}
                                >
                                    {syn.english} ({syn.pronunciation})
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                {wordDetail.antonyms.length > 0 && (
                    <div>
                        <h5 className="font-semibold text-slate-100">Antonyms:</h5>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {wordDetail.antonyms.map((ant, i) => (
                                <button 
                                    key={`modal-ant-${i}`} 
                                    onClick={() => onWordClick(ant.english)}
                                    onDoubleClick={() => onMakeVideo(ant.english)}
                                    title="Click for details, double-click for video"
                                    className="bg-red-800/70 text-red-200 px-3 py-1 rounded-full text-sm hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50" 
                                    disabled={isLoading}
                                >
                                    {ant.english} ({ant.pronunciation})
                                </button>
                            ))}
                        </div>
                    </div>
                )}
             </div>
          </div>
        )}
      </div>
    </div>
  );
};