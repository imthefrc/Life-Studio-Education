import React, { useState } from 'react';
import { type VideoGenState } from '../types';
import { Spinner } from './Spinner';

interface VideoGenerationModalProps {
  state: VideoGenState;
  onClose: () => void;
  onSelectKey: () => void;
}

const CloseIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
);

export const VideoGenerationModal: React.FC<VideoGenerationModalProps> = ({ state, onClose, onSelectKey }) => {

    const handleDownload = async () => {
        if (!state.videoUri) return;
        try {
            const response = await fetch(`${state.videoUri}&key=${process.env.API_KEY}`);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `${state.topic.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.mp4`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            console.error("Failed to download video:", err);
            // Optionally show an error to the user
        }
    };

    const renderContent = () => {
        switch (state.status) {
            case 'key_needed':
                return (
                    <div className="text-center">
                        <h2 className="text-2xl font-bold text-yellow-300 mb-4">API Key Required for Veo</h2>
                        <p className="text-slate-300 mb-4">The Veo video generation model is an advanced feature that requires you to select your own API key and enable billing.</p>
                        <p className="text-sm text-slate-400 mb-6">This is a one-time setup. For more information, please see the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">billing documentation</a>.</p>
                        <button
                            onClick={onSelectKey}
                            className="w-full h-12 flex items-center justify-center bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-yellow-600 hover:to-orange-600 transition-all"
                        >
                            Select API Key & Continue
                        </button>
                    </div>
                );
            case 'generating':
                return (
                    <div className="flex flex-col items-center justify-center h-48">
                        <Spinner />
                        <h2 className="text-2xl font-bold text-blue-300 mt-4">Generating Video...</h2>
                        <p className="mt-2 text-slate-400">Topic: "{state.topic}"</p>
                        {state.progressMessage && <p className="mt-4 text-slate-300 italic">{state.progressMessage}</p>}
                    </div>
                );
            case 'success':
                return (
                    <div>
                        <h2 className="text-2xl font-bold text-green-300 mb-4 text-center">Video Ready!</h2>
                        <video
                            key={state.videoUri} // Force re-render if URI changes
                            controls
                            className="w-full rounded-lg bg-black"
                            src={`${state.videoUri}&key=${process.env.API_KEY}`}
                        >
                            Your browser does not support the video tag.
                        </video>
                        <button
                             onClick={handleDownload}
                             className="w-full mt-4 h-12 flex items-center justify-center bg-gradient-to-r from-blue-500 to-teal-400 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-blue-600 hover:to-teal-500 transition-all"
                        >
                            Download Video
                        </button>
                    </div>
                );
            case 'error':
                return (
                     <div className="text-center p-8">
                         <p className="text-red-400 font-semibold text-lg">Failed to Generate Video</p>
                         <p className="text-slate-300 mt-2">{state.error}</p>
                    </div>
                );
            default:
                return null;
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
            <div 
                className="w-full max-w-2xl bg-slate-800 rounded-2xl shadow-2xl p-6 md:p-8 space-y-4 relative border border-slate-600"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                onClick={onClose}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors z-10"
                aria-label="Close video generation"
                >
                    <CloseIcon />
                </button>
                {renderContent()}
            </div>
        </div>
    );
};
