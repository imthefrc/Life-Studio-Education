
import React, { useState } from 'react';
import { type SavedPage } from '../types';

interface PageViewerModalProps {
  page: SavedPage | null;
  onClose: () => void;
}

const CloseIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

const CopyIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
    </svg>
);

const CheckIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
);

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


export const PageViewerModal: React.FC<PageViewerModalProps> = ({ page, onClose }) => {
  if (!page) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div 
        className="w-full max-w-4xl bg-slate-800 rounded-2xl shadow-2xl relative border border-slate-600 flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="p-6 border-b border-slate-700 flex-shrink-0">
             <button
                onClick={onClose}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors z-10"
                aria-label="Close page viewer"
                >
                <CloseIcon />
            </button>
            <div className="flex justify-between items-start pr-8">
                <div>
                    <h2 className="text-2xl font-bold text-teal-300">{page.title}</h2>
                    <a href={page.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-400 hover:underline truncate block">
                        {page.url}
                    </a>
                </div>
                <CopyButton textToCopy={page.content} />
            </div>
        </header>

        <main className="p-6 overflow-y-auto">
            <div className="text-slate-300 leading-relaxed whitespace-pre-wrap text-lg">
                {page.content}
            </div>
        </main>
      </div>
    </div>
  );
};
