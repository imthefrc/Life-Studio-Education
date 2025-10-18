
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GoogleGenAI, Type, Modality } from '@google/genai';
import { type WordExplanation, type QuizQuestion, type SummaryWordExplanation, type PairedWordSummary, type SavedPage, type FavoritePodcast, type VideoGenState } from './types';
import { Spinner } from './components/Spinner';
import { WordDetailModal } from './components/WordDetailModal';
import { StoryModal } from './components/StoryModal';
import { SelectionPopup } from './components/SelectionPopup';
import { HoverPopup } from './components/HoverPopup';
import { decode, createWavBlob } from './utils/audioUtils';
import * as db from './utils/db';
import { PlayIcon, PauseIcon, StopCircleIcon, StarIcon, StarFilledIcon, TrashIcon, XCircleIcon, CopyIcon, CheckIcon, RepeatIcon, DownloadIcon } from './components/IconComponents';
import { PageViewerModal } from './components/PageViewerModal';
import { BengaliPageViewerModal } from './components/BengaliPageViewerModal';
import { PodcastModal } from './components/PodcastModal';
import { HighlightedText } from './components/HighlightedText';
import { VideoGenerationModal } from './components/VideoGenerationModal';


declare var pdfjsLib: any;
declare var mammoth: any;
declare var ePub: any;
declare var window: any;


type Mode = 'text' | 'image' | 'website' | 'audio' | 'transcription' | 'onubad' | 'golpo' | 'quiz' | 'history' | 'favorites' | 'database' | 'podcast' | 'contact' | 'generate_audio';
type Language = 'bengali' | 'hindi' | 'english';

const langConfig = {
  bengali: { name: 'Bengali', speaker: 'Bengali speaker', script: 'Bengali script', language: 'Bengali', code: 'bn' },
  hindi: { name: 'Hindi', speaker: 'Hindi speaker', script: 'Devanagari script', language: 'Hindi', code: 'hi' },
  english: { name: 'English', speaker: 'English speaker', script: 'Latin script', language: 'English', code: 'en' },
};


const UploadIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
  </svg>
);

const SmallUploadIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
  </svg>
);

const MicIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3-3z" />
    </svg>
);

const StopIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 10h6v4H9z" />
    </svg>
);

const SpeakerOnIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
    </svg>
);

const SpeakerOffIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
    </svg>
);

// Icons for Contact Me Tab
const BloggerIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18 10.5C18 9.67 17.33 9 16.5 9C15.67 9 15 9.67 15 10.5C15 11.33 15.67 12 16.5 12C17.33 12 18 11.33 18 10.5M12 10.5C12 9.67 11.33 9 10.5 9C9.67 9 9 9.67 9 10.5C9 11.33 9.67 12 10.5 12C11.33 12 12 11.33 12 10.5M18 15C18 14.17 17.33 13.5 16.5 13.5C15.67 13.5 15 14.17 15 15C15 15.83 15.67 16.5 16.5 16.5C17.33 16.5 18 15.83 18 15M20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4M8 13.5C7.17 13.5 6.5 12.83 6.5 12C6.5 11.17 7.17 10.5 8 10.5H13V15H8V13.5Z" />
    </svg>
);
const TelegramIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
        <path d="M9.78 18.65l.28-4.23l7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3L3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.58c-.28 1.13-1.04 1.4-1.74 1.02l-4.93-3.62l-2.38 2.31c-.26.25-.46.46-.8.46z" />
    </svg>
);
const YoutubeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
        <path d="M10 15l5.19-3L10 9v6m11.56-7.83c.13.47.22 1.1.28 1.9.07.8.1 1.49.1 2.09L22 12c0 2.19-.16 3.8-.44 4.83-.25 1.09-.83 1.8-1.6 2.32-.78.53-1.94.8-3.96.8H7c-2.02 0-3.18-.27-3.96-.8-.77-.52-1.35-1.23-1.6-2.32C1.16 15.8 1 14.19 1 12l.06-1.83c.06-.8.15-1.43.28-1.9.28-1.01.86-1.72 1.6-2.24.78-.52 1.94-.8 3.96-.8h10c2.02 0 3.18.28 3.96.8.74.52 1.32 1.23 1.6 2.24z" />
    </svg>
);
const GmailIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4ZM20 8L12 13L4 8V6L12 11L20 6V8Z"/>
    </svg>
);

const GlobeIcon: React.FC<{className?: string}> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className || "h-6 w-6"} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2h1a2 2 0 002-2v-1a2 2 0 012-2h1.945M7.704 4.045a9 9 0 0111.952 0m-11.952 0a9 9 0 00-3.652 9.42M20 12a8 8 0 11-16 0 8 8 0 0116 0z" />
    </svg>
);


const AudioControlButton = ({ id, activeAudio, onClick }: { id: string, activeAudio: { id: string; audio: HTMLAudioElement; isPlaying: boolean; } | null, onClick: () => void }) => {
    const isActive = activeAudio?.id === id;
    // isLoading is true if this button's audio is active but the src hasn't been loaded yet. isPlaying is also true in this case.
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


const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64String = (reader.result as string).split(',')[1];
            resolve(base64String);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
};

type FavoriteStory = { title: string; story: string; topic: string; };

const removeEmojis = (text: string) => {
  if (!text) return '';
  // This regex covers a wide range of emoji and symbol characters.
  const emojiRegex = /([\u2700-\u27BF]|[\uE000-\uF8FF]|\uD83C[\uDC00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[\u2011-\u26FF]|\uD83E[\uDD10-\uDDFF])/g;
  return text.replace(emojiRegex, '').replace(/\s+/g, ' ').trim();
};

const App: React.FC = () => {
  const [text, setText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('text');
  const [language, setLanguage] = useState<Language>('bengali');
  const [explanation, setExplanation] = useState<SummaryWordExplanation[] | null>(null);
  const [bengaliSummary, setBengaliSummary] = useState<string | null>(null);
  const [didYouKnowFacts, setDidYouKnowFacts] = useState<string[] | null>(null);
  const [relatedSearches, setRelatedSearches] = useState<string[] | null>(null);
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  
  // Image State
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  // Audio State
  const [recordingStatus, setRecordingStatus] = useState<'idle' | 'recording' | 'stopped'>('idle');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Transcription State
  const [transcriptionResult, setTranscriptionResult] = useState<string | null>(null);
  const [transcriptionText, setTranscriptionText] = useState<string | null>(null);
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);


  // Onubad file state
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [fileText, setFileText] = useState<string>('');
  const [fileParseState, setFileParseState] = useState<{ isLoading: boolean; error: string | null }>({ isLoading: false, error: null });
  const onubadFileInputRef = useRef<HTMLInputElement>(null);
  // Onubad Image State
  const [onubadImagePreview, setOnubadImagePreview] = useState<string | null>(null);
  const [onubadImageBase64, setOnubadImageBase64] = useState<string | null>(null);
  const onubadImageFileInputRef = useRef<HTMLInputElement>(null);
  // Onubad Google Doc State
  const [googleDocUrl, setGoogleDocUrl] = useState<string>('');


  // Quiz State
  const [quizState, setQuizState] = useState<'idle' | 'loading' | 'active' | 'finished'>('idle');
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<{ answer: string; isCorrect: boolean } | null>(null);
  const [score, setScore] = useState<number>(0);
  const [hintText, setHintText] = useState<string | null>(null);
  const [hintUsed, setHintUsed] = useState<boolean>(false);
  const [sourceTextForQuiz, setSourceTextForQuiz] = useState<string>('');

  // TTS State
  const [isTtsEnabled, setIsTtsEnabled] = useState<boolean>(true);
  const [activeAudio, setActiveAudio] = useState<{ id: string; audio: HTMLAudioElement; isPlaying: boolean; } | null>(null);
  const [loopStates, setLoopStates] = useState<Record<string, boolean>>({});
  const [audioBlobs, setAudioBlobs] = useState<Record<string, Blob>>({});
  const [isDownloading, setIsDownloading] = useState<Record<string, boolean>>({});


  // Word Detail Modal State
  const [selectedWordDetail, setSelectedWordDetail] = useState<WordExplanation | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  
  // Story Modal State
  const [storyTopic, setStoryTopic] = useState<string>('');
  const [favoriteStories, setFavoriteStories] = useState<FavoriteStory[]>([]);
  const [storyState, setStoryState] = useState<{
    isLoading: boolean;
    content: { title: string; story: string; topic: string; } | null;
    error: string | null;
  }>({ isLoading: false, content: null, error: null });

  // Podcast State
  const [podcastTopic, setPodcastTopic] = useState<string>('');
  const [favoritePodcasts, setFavoritePodcasts] = useState<FavoritePodcast[]>([]);
  const [podcastState, setPodcastState] = useState<{
    isLoading: boolean;
    content: FavoritePodcast | null;
    error: string | null;
  }>({ isLoading: false, content: null, error: null });

  // Autocomplete State
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggestionsLoading, setIsSuggestionsLoading] = useState<boolean>(false);
  const debounceTimeoutRef = useRef<number | null>(null);
  const textareaContainerRef = useRef<HTMLDivElement>(null);


  // Selection Popup State
  const [selectionPopup, setSelectionPopup] = useState<{ visible: boolean; x: number; y: number; text: string }>({ visible: false, x: 0, y: 0, text: '' });
  const popupRef = useRef<HTMLDivElement>(null);
  
  // Hover Popup State
  const [hoverPopup, setHoverPopup] = useState<{ visible: boolean; x: number; y: number; text: string; translation: string; isLoading: boolean }>({ visible: false, x: 0, y: 0, text: '', translation: '', isLoading: false });
  const showHoverPopupTimeoutRef = useRef<number | null>(null);
  const hideHoverPopupTimeoutRef = useRef<number | null>(null);


  // History & Favorites State
  const [history, setHistory] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteFacts, setFavoriteFacts] = useState<string[]>([]);
  
  // Database (Saved Pages) State
  const [savedPages, setSavedPages] = useState<SavedPage[]>([]);
  const [viewedPage, setViewedPage] = useState<SavedPage | null>(null);
  const [viewedBengaliPage, setViewedBengaliPage] = useState<SavedPage | null>(null);


  // Offline State
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isLoaded, setIsLoaded] = useState<boolean>(false); // For preventing localStorage race condition

  // Highlight state
  const [highlightInfo, setHighlightInfo] = useState<{ id: string; wordIndex: number; } | null>(null);
  const wordTimingsRef = useRef<{ id: string, timings: number[] } | null>(null);
  const audioIdToTextGeneratorMap = useRef<Record<string, () => string>>({});

  // Video Generation State
  const [videoGenState, setVideoGenState] = useState<VideoGenState>({ status: 'idle', topic: '' });
  const [hasVeoApiKey, setHasVeoApiKey] = useState(false);
  const operationPollingRef = useRef<number | null>(null);

  // Generate Audio Tab State
  const [audioGenText, setAudioGenText] = useState<string>('');
  const [audioGenUrl, setAudioGenUrl] = useState<string>('');
  const [audioGenState, setAudioGenState] = useState<{
        isLoading: boolean;
        audioBlob: Blob | null;
        error: string | null;
    }>({ isLoading: false, audioBlob: null, error: null });
  const [audioGenLoop, setAudioGenLoop] = useState<boolean>(false);
  const audioGenPlayerRef = useRef<HTMLAudioElement>(null);
  
  // Contact Me State
  const [emailCopied, setEmailCopied] = useState<boolean>(false);

  // Language Dropdown State
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);


  // Load initial data from storage
  useEffect(() => {
      const loadInitialData = async () => {
        try {
            // Init DB first
            await db.initDB();
            
            // Load from localStorage
            const storedHistory = localStorage.getItem('english-learner-history');
            if (storedHistory) setHistory(JSON.parse(storedHistory));
            
            const storedFavorites = localStorage.getItem('english-learner-favorites');
            if (storedFavorites) setFavorites(JSON.parse(storedFavorites));
            
            const storedFacts = localStorage.getItem('english-learner-favorite-facts');
            if (storedFacts) setFavoriteFacts(JSON.parse(storedFacts));

            const storedStories = localStorage.getItem('english-learner-favorite-stories');
            if (storedStories) setFavoriteStories(JSON.parse(storedStories));

            const storedPodcasts = localStorage.getItem('english-learner-favorite-podcasts');
            if (storedPodcasts) setFavoritePodcasts(JSON.parse(storedPodcasts));

            const storedLanguage = localStorage.getItem('english-learner-language');
            if (storedLanguage) setLanguage(storedLanguage as Language);
            
            // Load from IndexedDB
            const pages = await db.getAllPages();
            setSavedPages(pages);

        } catch (error) {
            console.error("Failed to parse from storage", error);
        } finally {
            setIsLoaded(true); // Signal that loading is complete
        }
    };
    
    const checkVeoKey = async () => {
        if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
            const hasKey = await window.aistudio.hasSelectedApiKey();
            setHasVeoApiKey(hasKey);
        }
    };

    loadInitialData();
    checkVeoKey();

    // Listen for online/offline events
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
        if (operationPollingRef.current) {
            clearTimeout(operationPollingRef.current);
        }
    };
  }, []);

  // Save language to localStorage whenever it changes
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('english-learner-language', language);
    }
  }, [language, isLoaded]);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('english-learner-history', JSON.stringify(history));
    }
  }, [history, isLoaded]);

  // Save favorites to localStorage whenever it changes
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('english-learner-favorites', JSON.stringify(favorites));
    }
  }, [favorites, isLoaded]);

  // Save favorite facts to localStorage whenever they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('english-learner-favorite-facts', JSON.stringify(favoriteFacts));
    }
  }, [favoriteFacts, isLoaded]);


  // Save favorite stories to localStorage whenever they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('english-learner-favorite-stories', JSON.stringify(favoriteStories));
    }
  }, [favoriteStories, isLoaded]);
  
  // Save favorite podcasts to localStorage whenever they change
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('english-learner-favorite-podcasts', JSON.stringify(favoritePodcasts));
    }
  }, [favoritePodcasts, isLoaded]);


  // Effect to show popup on text selection anywhere on the page
  useEffect(() => {
    const handleSelection = () => {
      setTimeout(() => {
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed) {
          const selectedText = selection.toString().trim();
          // Prevent popup inside textareas or inputs
          if (selectedText.length > 0 && !(selection.anchorNode?.parentElement?.closest('textarea, input'))) {
            const range = selection.getRangeAt(0);
            const rect = range.getBoundingClientRect();
            // Position popup above the middle of the selection, relative to the viewport
            const x = rect.left + rect.width / 2;
            const y = rect.top;

            setSelectionPopup({
              visible: true,
              x: x,
              y: y,
              text: selectedText,
            });
          }
        }
      }, 1);
    };

    document.addEventListener('mouseup', handleSelection);
    document.addEventListener('touchend', handleSelection);
    return () => {
      document.removeEventListener('mouseup', handleSelection);
      document.removeEventListener('touchend', handleSelection);
    };
  }, []);


  // Effect to hide popups (selection, autocomplete, hover) when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // Selection Popup
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        setSelectionPopup(prev => ({ ...prev, visible: false }));
      }
      // Autocomplete Suggestions
       if (textareaContainerRef.current && !textareaContainerRef.current.contains(event.target as Node)) {
          setSuggestions([]);
      }
      // Hover Popup - hide if mousedown is outside the popup itself.
      if (!(event.target as HTMLElement).closest('[data-hover-popup]')) {
          setHoverPopup(p => ({...p, visible: false}));
      }
      // Language Dropdown
      if (langDropdownRef.current && !langDropdownRef.current.contains(event.target as Node)) {
          setIsLangDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);
  
  const handleExplainFromHover = (word: string) => {
      if (word) {
          handleWordClick(word);
          setHoverPopup(prev => ({ ...prev, visible: false }));
      }
  };

  const startHidePopupTimer = useCallback(() => {
    if (hideHoverPopupTimeoutRef.current) clearTimeout(hideHoverPopupTimeoutRef.current);
    hideHoverPopupTimeoutRef.current = window.setTimeout(() => {
        setHoverPopup(p => ({ ...p, visible: false }));
    }, 300); // 300ms delay before hiding
  }, []);

  const cancelHidePopupTimer = useCallback(() => {
      if (hideHoverPopupTimeoutRef.current) clearTimeout(hideHoverPopupTimeoutRef.current);
  }, []);


  // Effect for hover-to-translate (desktop) and tap-to-translate (mobile)
  useEffect(() => {
    const getWordAtPoint = (clientX: number, clientY: number): string => {
        let word = '';
        let range: Range | null = null;
        
        if (document.caretRangeFromPoint) {
            range = document.caretRangeFromPoint(clientX, clientY);
        } else if ((document as any).caretPositionFromPoint) {
            const pos = (document as any).caretPositionFromPoint(clientX, clientY);
            if (pos) {
                range = document.createRange();
                range.setStart(pos.offsetNode, pos.offset);
                range.collapse(true);
            }
        }
        
        if (range && range.startContainer.nodeType === Node.TEXT_NODE) {
            const textNode = range.startContainer;
            const offset = range.startOffset;
            const textContent = textNode.textContent || '';
            
            let start = offset;
            while (start > 0 && /\S/.test(textContent[start - 1])) start--;
            
            let end = offset;
            while (end < textContent.length && /\S/.test(textContent[end])) end++;
            
            const rawWord = textContent.substring(start, end);
            word = rawWord.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").trim();
        }
        return word;
    };
    
    const translateAndShowPopup = async (word: string, clientX: number, clientY: number) => {
        if (!word) return;

        setHoverPopup({ 
            visible: true, 
            x: clientX, 
            y: clientY, 
            text: word, 
            translation: '', 
            isLoading: true 
        });

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: `Detect the language of the word "${word}". If it is English, translate it to ${langConfig[language].language}. If it is not English, translate it to English. Return a JSON object with a single 'translation' property.`,
                config: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: { translation: { type: Type.STRING } },
                        required: ['translation']
                    }
                }
            });
            const result = JSON.parse(response.text);
            // Check if the popup is still for the same word before updating
            setHoverPopup(p => p.visible && p.text === word ? { ...p, translation: result.translation, isLoading: false } : p);
        } catch (err) {
            console.error("Hover translation error:", err);
            setHoverPopup(p => ({ ...p, visible: false })); // Hide on error
        }
    };

    const isMobile = 'ontouchstart' in window;

    if (isMobile) {
        const handleTap = (e: MouseEvent) => {
             if (!isOnline || (e.target as HTMLElement).closest('button, input, textarea, a, [data-no-hover-translate], [data-hover-popup]')) {
                return;
             }
             const word = getWordAtPoint(e.clientX, e.clientY);
             if (word && word.length > 2) {
                 translateAndShowPopup(word, e.clientX, e.clientY);
             }
        };
        document.addEventListener('click', handleTap);
        return () => document.removeEventListener('click', handleTap);
    } else { // Desktop logic
        const handleMouseMove = (e: MouseEvent) => {
            // If cursor is on the popup itself, cancel any pending hide actions and do nothing else.
            if ((e.target as HTMLElement).closest('[data-hover-popup]')) {
                cancelHidePopupTimer();
                return;
            }

            // Clear any pending timer to show the popup, as we have new mouse movement.
            if (showHoverPopupTimeoutRef.current) clearTimeout(showHoverPopupTimeoutRef.current);
            
            // If we are over a "no translate" zone, start timer to hide popup and do nothing else.
            if (!isOnline || (e.target as HTMLElement).closest('button, input, textarea, a, [data-no-hover-translate]')) {
                startHidePopupTimer();
                return;
            }

            // Start a new timer to show the popup after a delay.
            showHoverPopupTimeoutRef.current = window.setTimeout(() => {
                const word = getWordAtPoint(e.clientX, e.clientY);
                
                if (word && word.length > 2) {
                    // A valid word is found. If it's not the one already showing, update the popup.
                    if (word !== hoverPopup.text || !hoverPopup.visible) {
                        cancelHidePopupTimer(); // A new word is found, so don't hide.
                        translateAndShowPopup(word, e.clientX, e.clientY);
                    }
                } else {
                    // No valid word under cursor, start timer to hide the popup.
                    startHidePopupTimer();
                }
            }, 400); // 400ms delay before showing
        };
        
        const handleMouseLeaveBody = () => {
            if (showHoverPopupTimeoutRef.current) clearTimeout(showHoverPopupTimeoutRef.current);
            startHidePopupTimer();
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.body.addEventListener('mouseleave', handleMouseLeaveBody);
        
        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.body.removeEventListener('mouseleave', handleMouseLeaveBody);
            if (showHoverPopupTimeoutRef.current) clearTimeout(showHoverPopupTimeoutRef.current);
            if (hideHoverPopupTimeoutRef.current) clearTimeout(hideHoverPopupTimeoutRef.current);
        };
    }
  }, [isOnline, hoverPopup.text, hoverPopup.visible, startHidePopupTimer, cancelHidePopupTimer, language]);


  // Effect for handling audio highlighting
  useEffect(() => {
    if (!activeAudio || !activeAudio.audio.src || !activeAudio.isPlaying) {
        if (highlightInfo) setHighlightInfo(null);
        return;
    }

    const { audio, id } = activeAudio;

    const handleLoadedMetadata = () => {
        const textGenerator = audioIdToTextGeneratorMap.current[id];
        if (!textGenerator) return;
        
        const text = textGenerator();
        const words = text.split(/\s+/).filter(w => w.length > 0);
        const totalChars = words.reduce((acc, word) => acc + word.length, 0);
        const duration = audio.duration;
        let accumulatedTime = 0;
        const timings = words.map(word => {
            const startTime = accumulatedTime;
            const wordDuration = ((word.length / (totalChars || 1)) * duration) * 0.95; // 0.95 factor to make it a bit faster
            accumulatedTime += wordDuration;
            return startTime;
        });
        wordTimingsRef.current = { id, timings };
    };

    const handleTimeUpdate = () => {
        if (!wordTimingsRef.current || wordTimingsRef.current.id !== id) return;
        
        const currentTime = audio.currentTime;
        const { timings } = wordTimingsRef.current;
        const duration = audio.duration;

        let newWordIndex = timings.findIndex((startTime, index) => {
            const nextStartTime = timings[index + 1] || duration;
            return currentTime >= startTime && currentTime < nextStartTime;
        });

        if (newWordIndex === -1 && currentTime >= (timings[timings.length - 1] || 0)) {
            newWordIndex = timings.length - 1;
        }
        
        if (newWordIndex > -1) {
            setHighlightInfo(prev => {
                if (prev?.id === id && prev?.wordIndex === newWordIndex) return prev;
                return { id, wordIndex: newWordIndex };
            });
        }
    };

    const handleEnd = () => {
        setHighlightInfo(null);
        wordTimingsRef.current = null;
    };
    
    if (audio.readyState >= 1) {
      handleLoadedMetadata();
    }

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnd);
    audio.addEventListener('pause', handleEnd);

    return () => {
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('ended', handleEnd);
        audio.removeEventListener('pause', handleEnd);
    };
  }, [activeAudio]);

  // Effect for video generation
  useEffect(() => {
    if (videoGenState.status !== 'generating') return;

    let isCancelled = false;
    
    const progressMessages = [
        "Crafting the script...",
        "Gathering visuals...",
        "Rendering scenes...",
        "This can take a few minutes, please wait...",
        "Finalizing the video...",
    ];

    const intervalId = setInterval(() => {
      setVideoGenState(prev => ({
        ...prev,
        progressMessage: progressMessages[Math.floor(Math.random() * progressMessages.length)]
      }));
    }, 4000);
    
    setVideoGenState(prev => ({ ...prev, progressMessage: progressMessages[0] }));

    const generate = async () => {
        try {
            // Create a new instance right before the call
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
            let operation = await ai.models.generateVideos({
                model: 'veo-3.1-fast-generate-preview',
                prompt: `Create a short, simple, and visually engaging explanatory video about "${videoGenState.topic}". Make it easy for a ${langConfig[language].speaker} learning English to understand and remember. The explanation should be in ${langConfig[language].language}.`,
                config: {
                    numberOfVideos: 1,
                    resolution: '720p',
                    aspectRatio: '16:9'
                }
            });

            while (!operation.done && !isCancelled) {
                await new Promise(resolve => { operationPollingRef.current = window.setTimeout(resolve, 10000); });
                if (isCancelled) break;
                operation = await ai.operations.getVideosOperation({ operation: operation });
            }

            if (!isCancelled) {
                 const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
                if (downloadLink) {
                    setVideoGenState(prev => ({ ...prev, status: 'success', videoUri: downloadLink }));
                } else {
                    throw new Error("Video generation completed but no video URI was returned.");
                }
            }

        } catch (err: any) {
            console.error("Video generation error:", err);
            let errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            if (errorMessage.includes("Requested entity was not found")) {
                errorMessage = "Your API key is invalid or lacks permissions for the Veo model. Please select a valid key.";
                setHasVeoApiKey(false); // Reset key state
            }
            if (!isCancelled) {
                setVideoGenState(prev => ({ ...prev, status: 'error', error: errorMessage }));
            }
        } finally {
            clearInterval(intervalId);
             operationPollingRef.current = null;
        }
    };

    generate();

    return () => {
        isCancelled = true;
        clearInterval(intervalId);
        if (operationPollingRef.current) {
            clearTimeout(operationPollingRef.current);
        }
    };
  }, [videoGenState.status, videoGenState.topic, language]);


  const resetState = () => {
    setIsLoading(false);
    setError(null);
    setExplanation(null);
    setBengaliSummary(null);
    setDidYouKnowFacts(null);
    setRelatedSearches(null);
    setTranslatedText(null);
    handleStopAllAudio();
  };
  
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();

      setImagePreview(URL.createObjectURL(file));

      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setImageBase64(base64String);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };
  
  const parseFileContent = async (file: File) => {
    setFileParseState({ isLoading: true, error: null });
    setFileText('');
    
    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const arrayBuffer = event.target?.result as ArrayBuffer;
            if (!arrayBuffer) throw new Error("Could not read file.");
            
            let extractedText = '';
            if (file.type === 'application/pdf') {
                const pdf = await pdfjsLib.getDocument(arrayBuffer).promise;
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();
                    extractedText += textContent.items.map((item: any) => item.str).join(' ');
                }
            } else if (file.name.endsWith('.docx')) {
                const result = await mammoth.extractRawText({ arrayBuffer });
                extractedText = result.value;
            } else if (file.name.endsWith('.epub')) {
                const book = ePub(arrayBuffer);
                await book.ready;
                const promises = book.spine.items.map(async (item: any) => {
                     const section = await book.section(item.href);
                     const content = section.render();
                     const el = document.createElement('div');
                     el.innerHTML = await content;
                     return el.innerText;
                });
                const sectionsText = await Promise.all(promises);
                extractedText = sectionsText.join('\n\n');
            } else {
                throw new Error('Unsupported file type. Please upload a PDF, DOCX, or EPUB file.');
            }
            setFileText(extractedText);
            setFileParseState({ isLoading: false, error: null });
        } catch (err) {
            const message = err instanceof Error ? err.message : "An unknown error occurred while parsing the file.";
            setFileParseState({ isLoading: false, error: message });
            setUploadedFile(null);
        }
    };
    reader.onerror = () => {
        setFileParseState({ isLoading: false, error: "Failed to read the file." });
        setUploadedFile(null);
    };
    reader.readAsArrayBuffer(file);
};
  
  const handleClearOnubadImage = (resetInput = true) => {
    setOnubadImagePreview(null);
    setOnubadImageBase64(null);
    if (onubadImageFileInputRef.current && resetInput) {
        onubadImageFileInputRef.current.value = "";
    }
  };

  const handleClearFile = (resetInput = true) => {
    setUploadedFile(null);
    setFileText('');
    setFileParseState({ isLoading: false, error: null });
    if(onubadFileInputRef.current && resetInput) {
        onubadFileInputRef.current.value = "";
    }
  };

    const handleClearGoogleDoc = () => {
        setGoogleDocUrl('');
    };
  
  const handleTextChangeForOnubad = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    handleClearFile(false);
    handleClearOnubadImage(false);
    handleClearGoogleDoc();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        setUploadedFile(file);
        parseFileContent(file);
        // Clear other inputs
        setText('');
        handleClearOnubadImage(false);
        handleClearGoogleDoc();
    }
  };

  const handleOnubadImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        const reader = new FileReader();

        setOnubadImagePreview(URL.createObjectURL(file));

        reader.onloadend = () => {
            const base64String = (reader.result as string).split(',')[1];
            setOnubadImageBase64(base64String);
            setError(null);
        };
        reader.readAsDataURL(file);

        // Clear other inputs
        setText('');
        handleClearFile(false);
        handleClearGoogleDoc();
    }
  };

  const handleGoogleDocUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setGoogleDocUrl(e.target.value);
        // Clear other inputs
        setText('');
        handleClearFile(false);
        handleClearOnubadImage(false);
    };

  const handleStartRecording = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        audioChunksRef.current = [];

        mediaRecorderRef.current.ondataavailable = (event) => {
            audioChunksRef.current.push(event.data);
        };

        mediaRecorderRef.current.onstop = async () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const url = URL.createObjectURL(audioBlob);
            setAudioUrl(url);
            const base64 = await blobToBase64(audioBlob);
            setAudioBase64(base64);
            setRecordingStatus('stopped');
            stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorderRef.current.start();
        setRecordingStatus('recording');
        setAudioUrl(null);
        setAudioBase64(null);
        setError(null);
    } catch (err) {
        console.error("Error starting recording:", err);
        setError("Could not access the microphone. Please grant permission and try again.");
    }
};

const handleStopRecording = () => {
    if (mediaRecorderRef.current && recordingStatus === 'recording') {
        mediaRecorderRef.current.stop();
    }
};

const handleStopAllAudio = () => {
    if (activeAudio) {
        activeAudio.audio.pause();
        setActiveAudio(null);
    }
    setHighlightInfo(null);
    wordTimingsRef.current = null;
};

const handleToggleLoop = (id: string) => {
    const newLoopState = !loopStates[id];
    setLoopStates(prev => ({ ...prev, [id]: newLoopState }));

    if (activeAudio && activeAudio.id === id) {
        activeAudio.audio.loop = newLoopState;
    }
};

const generateAudio = async (textToSpeak: string): Promise<Blob> => {
    try {
        const cleanedText = removeEmojis(textToSpeak);
        if (!cleanedText) {
            throw new Error("No speakable text provided.");
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Please say the following in ${langConfig[language].language}: ${cleanedText}` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                },
            },
        });
        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

        if (base64Audio) {
            const pcmData = decode(base64Audio);
            const wavBlob = createWavBlob(pcmData, 24000, 1);
            return wavBlob;
        } else {
            throw new Error("No audio data received from API.");
        }
    } catch (err) {
        console.error("Error generating speech:", err);
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        throw new Error(`Failed to generate audio: ${errorMessage}`);
    }
};

const generatePodcastAudio = async (textToSpeak: string): Promise<Blob> => {
    try {
        const cleanedText = removeEmojis(textToSpeak);
        if (!cleanedText) {
            throw new Error("No speakable text provided for podcast.");
        }
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

        const prompt = `TTS the following text as an engaging, conversational ${langConfig[language].language} podcast discussion between two speakers, Arko and Nila. They should break down the topic, explain key points, and make it easy to remember.
        Text: "${cleanedText}"`;

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: prompt }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    multiSpeakerVoiceConfig: {
                        speakerVoiceConfigs: [
                            {
                                speaker: 'Arko',
                                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Puck' } }
                            },
                            {
                                speaker: 'Nila',
                                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
                            }
                        ]
                    }
                }
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
            const pcmData = decode(base64Audio);
            const wavBlob = createWavBlob(pcmData, 24000, 1);
            return wavBlob;
        } else {
            throw new Error("No audio data received from API.");
        }
    } catch (err) {
        console.error("Error generating podcast speech:", err);
        const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
        throw new Error(`Failed to generate podcast audio: ${errorMessage}`);
    }
};

const handleDownloadAudio = async (id: string, textGenerator: () => string, isPodcast = false) => {
    setIsDownloading(prev => ({...prev, [id]: true}));
    try {
        let audioBlob = audioBlobs[id];
        // 1. Check component state
        if (!audioBlob) {
            // 2. Check IndexedDB
            audioBlob = await db.getAudio(id);
        }
        // 3. Generate if not found
        if (!audioBlob) {
            if (!isOnline) {
                throw new Error("You are offline. Cannot download audio that hasn't been generated and saved.");
            }
            const textToSpeak = textGenerator();
            audioBlob = isPodcast ? await generatePodcastAudio(textToSpeak) : await generateAudio(textToSpeak);
            await db.saveAudio(id, audioBlob); // Save to cache for future use
        }

        if (audioBlob) {
            setAudioBlobs(prev => ({ ...prev, [id]: audioBlob! })); // Store in component state
            const url = URL.createObjectURL(audioBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${id.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.mp3`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } else {
            throw new Error("Could not generate or find audio to download.");
        }
    } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to download audio.");
    } finally {
        setIsDownloading(prev => ({...prev, [id]: false}));
    }
};


const handleToggleAudioPlayback = async (id: string, textGenerator: () => string, isPodcast = false) => {
    if (!isTtsEnabled) return;

    if (activeAudio && activeAudio.id === id) {
        if (activeAudio.isPlaying) {
            activeAudio.audio.pause();
        } else {
            activeAudio.audio.play();
        }
        return;
    }

    if (activeAudio) {
        handleStopAllAudio();
    }
    
    setActiveAudio({ id, audio: new Audio(), isPlaying: true }); // Show loading state

    try {
        let audioBlob: Blob | undefined;
        
        // 1. Check component state first
        audioBlob = audioBlobs[id];
        
        // 2. Check IndexedDB if not in component state
        if (!audioBlob) {
            audioBlob = await db.getAudio(id);
        }
        
        // 3. If not in cache, fetch from API
        if (!audioBlob) {
            if (!isOnline) {
                throw new Error("You are offline. This audio hasn't been saved for offline use.");
            }

            const textToSpeak = textGenerator();
            if (!textToSpeak.trim()) {
                 setActiveAudio(null);
                 return;
            }
            audioIdToTextGeneratorMap.current[id] = textGenerator;


            audioBlob = isPodcast ? await generatePodcastAudio(textToSpeak) : await generateAudio(textToSpeak);
            
            // 4. Save the newly fetched data to IndexedDB
            await db.saveAudio(id, audioBlob);
        } else {
             audioIdToTextGeneratorMap.current[id] = textGenerator;
        }
        
        // 5. Cache in component state
        if (audioBlob) {
            setAudioBlobs(prev => ({ ...prev, [id]: audioBlob! }));
        }


        if (!audioBlob) {
            throw new Error("Could not load or generate audio.");
        }
        
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);
        audio.loop = !!loopStates[id];
        
        const onPlay = () => setActiveAudio({ id, audio, isPlaying: true });
        const onPauseOrEnd = () => {
            setActiveAudio(prev => {
                if (prev && prev.id === id) {
                    return { ...prev, isPlaying: false };
                }
                return prev;
            });
        };
        
        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPauseOrEnd);
        audio.addEventListener('ended', onPauseOrEnd);
        
        audio.play().catch(e => {
            console.error("Audio playback failed:", e);
            setError("Could not play the audio.");
            onPauseOrEnd();
        });

        setActiveAudio({ id, audio, isPlaying: true });

    } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to play audio.');
        setActiveAudio(null);
    }
};

const commonQuizSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            questionText: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.STRING },
            pronunciation: { type: Type.STRING, description: "Pronunciation of the correct answer, in the target language script." },
            type: { type: Type.STRING },
            hint: { type: Type.STRING },
            meaningInTargetLanguage: { type: Type.STRING },
            mnemonic: { type: Type.STRING, description: "A mnemonic for the correct answer, in the target language." },
            explanation: { type: Type.STRING },
        },
        required: ["questionText", "options", "correctAnswer", "pronunciation", "type", "hint", "meaningInTargetLanguage", "mnemonic", "explanation"]
    }
};

const handleStartQuiz = async (quizType: 'words' | 'facts') => {
    if (!isOnline) {
        setError("You must be online to generate a quiz.");
        return;
    }
    
    let prompt: string;
    let sourceArray: string[];
    let failError: string;
    const lang = langConfig[language];

    if (quizType === 'words') {
        sourceArray = favorites;
        if (sourceArray.length < 3) {
            setError("Please add at least 3 words to your favorites to generate a quiz.");
            return;
        }
        prompt = `Based on the following specific list of English words, generate a JSON array of multiple-choice quiz questions for a ${lang.speaker} learning English. The quiz content (questions, hints, explanations, mnemonics) must be in ${lang.language}. Create as many questions as you can, up to a maximum of 25, focusing only on these words. Words: "${sourceArray.join(', ')}" Each question object in the JSON array must have these exact properties: 'questionText', 'options' (array of 4 strings), 'correctAnswer', 'pronunciation' (in ${lang.script}), 'type' ('en-to-bn' or 'bn-to-en'), 'hint', 'meaningInTargetLanguage', 'mnemonic' (in ${lang.language}), 'explanation'. Ensure the options are plausible but distinct. Return ONLY the JSON array.`;
        failError = "Could not generate a quiz from the selected favorite words. Please try with different or more words.";
    } else { // facts
        sourceArray = favoriteFacts;
         if (sourceArray.length < 3) {
            setError("Please add at least 3 facts to your favorites to generate a quiz.");
            return;
        }
        prompt = `Based on the following list of facts (in Bengali), generate a JSON array of multiple-choice quiz questions in ${lang.language} to test a user's memory and understanding of these facts. Create as many questions as you can, up to a maximum of 25. Facts: "${sourceArray.join('; ')}" Each question object in the JSON array must have these exact properties: 'questionText', 'options' (array of 4 strings), 'correctAnswer', 'pronunciation' (use a '-' here), 'type' (use 'bn-to-en' here), 'hint', 'meaningInTargetLanguage' (use a '-' here), 'mnemonic' (use a '-' here), 'explanation'. Ensure the options are plausible but distinct. Return ONLY the JSON array.`;
        failError = "Could not generate a quiz from the selected favorite facts. Please try with different or more facts.";
    }


    setError(null);
    resetState();
    setMode('quiz');
    setQuizState('loading');

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        const quizResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: commonQuizSchema
            }
        });

        const questions: QuizQuestion[] = JSON.parse(quizResponse.text);
        if (questions.length === 0) {
            setError(failError);
            setQuizState('idle');
            setMode('favorites'); // go back
            return;
        }
        setQuizQuestions(questions);
        setCurrentQuestionIndex(0);
        setUserAnswers([]);
        setSelectedAnswer(null);
        setScore(0);
        setHintText(null);
        setHintUsed(false);
        setQuizState('active');

    } catch (err) {
        console.error(`Error during ${quizType} quiz generation:`, err);
        setError(err instanceof Error ? err.message : 'An unknown error occurred while generating the quiz.');
        setQuizState('idle');
        setMode('favorites');
    }
};

  const runAnalysisAndQuiz = useCallback(async (currentMode: Mode, overrideText: string | null = null) => {
    if (!isOnline) {
        setError("This action requires an internet connection. Please connect and try again.");
        return;
    }
    const textToAnalyze = overrideText ?? text;
    const hasTextInput = textToAnalyze.trim();
    const hasImageInput = imageBase64;
    const hasAudioInput = audioBase64;
    const hasFileInput = fileText.trim();
    const hasOnubadImageInput = onubadImageBase64;
    const hasGoogleDocInput = googleDocUrl.trim();
    const hasQuizSource = sourceTextForQuiz.trim();
    const lang = langConfig[language];

    if (currentMode !== 'quiz' && !hasTextInput && !hasImageInput && !hasAudioInput && !hasFileInput && !hasOnubadImageInput && !hasGoogleDocInput) {
      setError('Please provide some input to begin.');
      return;
    }
     if (currentMode === 'quiz' && !hasQuizSource) {
      setError('Please analyze some text, an image, or audio first to generate a quiz.');
      return;
    }

    if (!process.env.API_KEY) {
      setError('API key is not configured. Please set the API_KEY environment variable.');
      return;
    }

    resetState();
    setIsLoading(true);
    
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

        if (currentMode === 'quiz') {
            setQuizState('loading');
            const quizResponse = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: `Based on the following English text, generate a JSON array of exactly 25 multiple-choice quiz questions for a ${lang.speaker} learning English. Mix the questions between English-to-${lang.code} and ${lang.code}-to-English formats. The quiz content (questions, hints, explanations, mnemonics) should be in ${lang.language}. Text: "${sourceTextForQuiz}" Each question object in the JSON array must have these exact properties: 'questionText', 'options' (array of 4 strings), 'correctAnswer', 'pronunciation' (in ${lang.script}), 'type' ('en-to-bn' or 'bn-to-en'), 'hint', 'meaningInTargetLanguage', 'mnemonic' (in ${lang.language}), 'explanation'. Ensure the options are plausible but distinct. Return ONLY the JSON array.`,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: commonQuizSchema
                }
            });
            
            const questions: QuizQuestion[] = JSON.parse(quizResponse.text);
            setQuizQuestions(questions);
            setCurrentQuestionIndex(0);
            setUserAnswers([]);
            setSelectedAnswer(null);
            setScore(0);
            setHintText(null);
            setHintUsed(false);
            setQuizState('active');

        } else { // Handle 'text', 'image', 'website', 'audio', 'onubad'
            let model: string;
            let contents: any;
            let responseSchema: any;
            let baseTextForQuiz = textToAnalyze;
            
            const pairedWordSummarySchema = {
                type: Type.OBJECT,
                properties: {
                    english: { type: Type.STRING },
                    pronunciation: { type: Type.STRING, description: `Pronunciation of the word in ${lang.script}.` }
                },
                required: ["english", "pronunciation"]
            };

            const commonExplainSchemaProperties = {
                summary: { type: Type.STRING },
                didYouKnow: {
                    type: Type.ARRAY,
                    description: `An array of exactly 5 interesting, lesser-known facts in ${lang.language} related to the main topic of the text.`,
                    items: { type: Type.STRING }
                },
                 relatedSearches: {
                    type: Type.ARRAY,
                    description: "An array of exactly 5 related search topics in English based on the main content.",
                    items: { type: Type.STRING }
                },
                words: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            word: { type: Type.STRING },
                            syllabifiedWord: { type: Type.STRING, description: "The English word, broken down into syllables with hyphens (e.g., 'Per-plex-i-ty')." },
                            pronunciation: { type: Type.STRING, description: `Pronunciation of the word written in ${lang.script}.` },
                            syllabifiedPronunciation: { type: Type.STRING, description: `The ${lang.language} pronunciation, broken down into syllables with hyphens.` },
                            meaningInTargetLanguage: { type: Type.STRING },
                            detailedExplanation: { type: Type.STRING },
                            englishExample: { type: Type.STRING },
                            exampleInTargetLanguage: { type: Type.STRING },
                            synonyms: { type: Type.ARRAY, items: pairedWordSummarySchema, description: `An array of English synonym words with their pronunciations in ${lang.script}.` },
                            antonyms: { type: Type.ARRAY, items: pairedWordSummarySchema, description: `An array of English antonym words with their pronunciations in ${lang.script}.` },
                            mnemonic: { type: Type.STRING, description: `A helpful mnemonic for remembering the word, written in ${lang.language}.` }
                        },
                        required: ["word", "syllabifiedWord", "pronunciation", "syllabifiedPronunciation", "meaningInTargetLanguage", "detailedExplanation", "englishExample", "exampleInTargetLanguage", "synonyms", "antonyms", "mnemonic"]
                    }
                }
            };
            const commonRequiredFields = ["summary", "didYouKnow", "words", "relatedSearches"];
            
            model = 'gemini-2.5-flash';

            if (currentMode === 'image') {
                const imagePart = { inlineData: { mimeType: 'image/jpeg', data: imageBase64! } };
                const textPart = { text: `First, extract all English text from this image. Then, based on the extracted text, provide a concise summary in ${lang.language}. After the summary, generate 5 interesting and lesser-known facts in ${lang.language}, followed by 5 related English search topics. Finally, identify exactly 13 key vocabulary words. For each word, provide a detailed breakdown including its syllabified English version, its syllabified pronunciation in ${lang.script}, and a mnemonic in ${lang.language}. Synonyms and antonyms should be an array of objects, each containing the English word and its pronunciation in ${lang.script}. Return a single JSON object with four properties: 'summary', 'didYouKnow', 'words', and 'relatedSearches'. Return ONLY the JSON object.`};
                contents = { parts: [textPart, imagePart] };
                responseSchema = { type: Type.OBJECT, properties: commonExplainSchemaProperties, required: commonRequiredFields };
            } else if (currentMode === 'audio') {
                 const audioPart = { inlineData: { mimeType: 'audio/webm', data: audioBase64! } };
                 const textPart = { text: `Transcribe the user's spoken question from the audio. Then, provide a comprehensive answer in ${lang.language}. Following the answer, generate a concise summary in ${lang.language}, 5 interesting facts in ${lang.language}, 5 related English search topics, and a breakdown of exactly 13 key English vocabulary words from your answer, including its syllabified English version, its syllabified pronunciation in ${lang.script}, and a mnemonic in ${lang.language}. Synonyms and antonyms should be objects with English word and pronunciation in ${lang.script}. Return a single JSON object with 'summary', 'didYouKnow', 'words', and 'relatedSearches' properties. Return ONLY the JSON object.` };
                 contents = { parts: [textPart, audioPart] };
                 responseSchema = { type: Type.OBJECT, properties: commonExplainSchemaProperties, required: commonRequiredFields };
            } else { // text, website, onubad
                let prompt = '';
                if (currentMode === 'text') {
                     prompt = `Analyze the following text for a ${lang.speaker}. First, determine the user's intent. 
                    1. If it's a question or a specific term, provide a direct, comprehensive answer in ${lang.language}. 
                    2. If it's primarily text in a language other than English, provide an accurate English translation.
                    3. If it's an English paragraph, proceed directly.
                    After addressing the primary intent, use the resulting English text to provide a concise summary in ${lang.language}. Prepend your direct answer or translation to the summary, separated by a newline, if applicable. Then, generate 5 interesting facts in ${lang.language}, 5 related English search topics, and a breakdown of exactly 13 key vocabulary words. For each word, provide its syllabified English version, its syllabified pronunciation in ${lang.script}, and all other details as specified in the schema. Synonyms/antonyms should be objects with English word and pronunciation in ${lang.script}. Return a single JSON object with 'summary', 'didYouKnow', 'words', and 'relatedSearches' properties. Text: "${textToAnalyze}"`;
                     responseSchema = { type: Type.OBJECT, properties: commonExplainSchemaProperties, required: commonRequiredFields };
                     contents = prompt;
                } else if (currentMode === 'website') {
                    prompt = `As a web page archiver for a ${lang.speaker}, your task is to process the content at this URL: "${textToAnalyze}". First, extract the **entire, complete, and unabridged text content** from the page's main body. It is critical to **preserve the original structure, especially paragraphs. Use double newlines (\\n\\n) to separate paragraphs.** Do not summarize or shorten this content; capture everything. Second, provide a suitable title for the page. Third, create a full ${lang.language} translation of the unabridged content you extracted, **also preserving paragraph structure with double newlines**. Fourth, using the original extracted text, provide a **detailed, kid-friendly explanation in ${lang.language} that covers all important aspects of the article, using relevant emojis to make it engaging (this will be the 'summary')**. Fifth, create an array of **exactly 13 concise bullet points in ${lang.language} that summarize the main takeaways for a quick review**. Sixth, generate 5 interesting facts (in ${lang.language}), 5 related English search topics, and a detailed breakdown of exactly 13 key vocabulary words, including syllabified forms and mnemonics. Return a single JSON object with 'title', 'pageContent', 'bengaliContent', 'summary', 'reviewPoints', 'didYouKnow', 'words', and 'relatedSearches' properties. Note: the 'bengaliContent' field should contain the translation in the target language (${lang.language}).`;
                    responseSchema = {
                        type: Type.OBJECT,
                        properties: {
                            title: { type: Type.STRING },
                            pageContent: { type: Type.STRING, description: "The full, comprehensive text content extracted from the webpage in its original language, with paragraphs separated by double newlines (\\n\\n)." },
                            bengaliContent: { type: Type.STRING, description: `A full and accurate translation in ${lang.language} of the entire pageContent, with paragraphs separated by double newlines (\\n\\n).` },
                            reviewPoints: {
                                type: Type.ARRAY,
                                description: `An array of exactly 13 concise bullet points in ${lang.language} summarizing the main takeaways for a quick review.`,
                                items: { type: Type.STRING }
                            },
                            ...commonExplainSchemaProperties
                        },
                        required: ["title", "pageContent", "bengaliContent", "summary", "reviewPoints", "didYouKnow", "words", "relatedSearches"]
                    };
                    contents = prompt;
                } else { // onubad
                    const inputText = fileText || textToAnalyze;
                    baseTextForQuiz = inputText;
                    let finalResponseSchemaProps: any = { translatedText: { type: Type.STRING }, ...commonExplainSchemaProperties };
                    let finalRequiredFields = ["translatedText", ...commonRequiredFields];

                    if (hasGoogleDocInput) {
                        finalResponseSchemaProps.extractedText = { type: Type.STRING, description: "The full, unabridged text content extracted from the Google Doc." };
                        finalRequiredFields.push("extractedText");

                        prompt = `First, extract the **entire, complete, and unabridged text content** from the Google Doc at this URL: "${googleDocUrl}". It is critical to **not summarize or shorten** this content; capture everything.
                        After extracting the text, detect its language. Then, translate it to ${lang.language}. The analysis part (summary, words, etc.) should be based on the original English text (or the English translation if the original was not English) and should be presented in ${lang.language}.
                        Return a single JSON object containing: 'extractedText', 'translatedText' (in ${lang.language}), a 'summary' (in ${lang.language}), 5 'didYouKnow' facts (in ${lang.language}), 5 'relatedSearches' topics, and a 'words' array of exactly 13 key vocabulary breakdowns, including syllabified word, its syllabified pronunciation in ${lang.script}, and a mnemonic in ${lang.language}. Synonyms/antonyms should be objects with English word and pronunciation in ${lang.script}. Return ONLY the JSON object.`;
                        contents = prompt;
                        baseTextForQuiz = ''; // Will be set from result
                    } else if (onubadImageBase64) {
                        const imagePart = { inlineData: { mimeType: 'image/jpeg', data: onubadImageBase64 } };
                        const textPart = { text: `First, extract all English text from this image. Then, translate it into natural ${lang.language}. Use the original extracted English text for analysis, with all results (summary, words, etc.) in ${lang.language}. Return a single JSON object containing: 'translatedText', a 'summary', 5 'didYouKnow' facts, 5 'relatedSearches' topics, and a 'words' array of exactly 13 key vocabulary breakdowns, including syllabified word, its syllabified pronunciation in ${lang.script}, and a mnemonic in ${lang.language}. Synonyms/antonyms should be objects with English word and pronunciation in ${lang.script}. Return ONLY the JSON object.`};
                        contents = { parts: [textPart, imagePart] };
                        baseTextForQuiz = ''; // Will be set from result
                    } else {
                        prompt = `The user has provided: "${inputText}". Detect its language. Translate it to ${lang.language}. The analysis part (summary, words, etc.) should be based on the original English text (or the English translation if the original was not English) and should be presented in ${lang.language}.
                        Return a single JSON object with 'translatedText', 'summary', 'didYouKnow' (5 facts), 'relatedSearches' (5 topics), and a 'words' array of exactly 13 key vocabulary breakdowns, including syllabified word, its syllabified pronunciation in ${lang.script}, and a mnemonic in ${lang.language}. Synonyms/antonyms should be objects with English word and pronunciation in ${lang.script}. Return ONLY the JSON object.`;
                        contents = prompt;
                    }
                    responseSchema = { type: Type.OBJECT, properties: finalResponseSchemaProps, required: finalRequiredFields };
                }
            }

            const explainResponse = await ai.models.generateContent({
                model: model,
                contents: contents,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: responseSchema
                }
            });
            
            const responseData: any = JSON.parse(explainResponse.text);

            if (currentMode === 'onubad') {
                setTranslatedText(responseData.translatedText);
            }
            if (currentMode === 'website' && responseData.pageContent) {
                const pageData: SavedPage = {
                    url: textToAnalyze,
                    title: responseData.title,
                    content: responseData.pageContent,
                    bengaliContent: responseData.bengaliContent, // This now holds the target language translation
                    savedAt: new Date(),
                    reviewPoints: responseData.reviewPoints,
                };
                await db.savePage(pageData);
                const allPages = await db.getAllPages();
                setSavedPages(allPages);
            }

            setBengaliSummary(responseData.summary);
            setDidYouKnowFacts(responseData.didYouKnow || []);
            setExplanation(responseData.words || []);
            setRelatedSearches(responseData.relatedSearches || []);

            if (responseData.extractedText) { // This will be true for Google Doc case
                setSourceTextForQuiz(responseData.extractedText);
            } else if (currentMode === 'image' || currentMode === 'audio' || (currentMode === 'onubad' && onubadImageBase64)) {
                const extractedText = responseData.words.map((w: SummaryWordExplanation) => w.englishExample).join(' ');
                setSourceTextForQuiz(extractedText);
            } else {
                 setSourceTextForQuiz(baseTextForQuiz);
            }
        }
    } catch (err) {
      console.error('Error during generation:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
      setQuizState('idle');
    } finally {
      setIsLoading(false);
    }
  }, [text, imageBase64, audioBase64, sourceTextForQuiz, fileText, onubadImageBase64, googleDocUrl, isOnline, language]);
  
  const handleTranscription = async () => {
        if (!audioBase64) {
            setError("Please record audio before transcribing.");
            return;
        }
        if (!isOnline) {
            setError("You must be online to transcribe audio.");
            return;
        }

        setIsTranscribing(true);
        setError(null);
        setTranscriptionResult(null);
        setTranscriptionText(null);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
            const audioPart = { inlineData: { mimeType: 'audio/webm', data: audioBase64 } };
            const textPart = { text: `Transcribe the following audio accurately. The speech might be a mix of different languages. Format the result according to the provided JSON schema, making it clear, readable, and engaging with formatting (like bold text) and relevant emojis. The primary language for formatting and emphasis should be ${langConfig[language].language}.` };

            const transcriptionSchema = {
                type: Type.OBJECT,
                properties: {
                    htmlTranscription: {
                        type: Type.STRING,
                        description: "The transcription formatted as clean HTML. Use <p> tags for paragraphs, <strong> tags for emphasis on key phrases, and add relevant emojis to make it more expressive and visually appealing. Do not include <html> or <body> tags."
                    },
                    textTranscription: {
                        type: Type.STRING,
                        description: "The plain text version of the transcription, without any HTML tags, but including newlines and emojis."
                    }
                },
                required: ["htmlTranscription", "textTranscription"]
            };

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: { parts: [textPart, audioPart] },
                config: {
                    responseMimeType: "application/json",
                    responseSchema: transcriptionSchema
                }
            });

            const result = JSON.parse(response.text);

            setTranscriptionResult(result.htmlTranscription);
            setTranscriptionText(result.textTranscription);

        } catch (err) {
            console.error('Error during transcription:', err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during transcription.');
        } finally {
            setIsTranscribing(false);
        }
    };


  const handlePrimaryAction = useCallback(() => {
    runAnalysisAndQuiz(mode);
  }, [mode, runAnalysisAndQuiz]);
  
  const fetchSuggestions = async (inputText: string) => {
    if (!isOnline) return;
    setIsSuggestionsLoading(true);
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Generate a JSON array of up to 5 autocomplete suggestions for the phrase "${inputText}". The suggestions should be relevant completions or related topics. Be concise. Return only the JSON array.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                }
            }
        });
        const result: string[] = JSON.parse(response.text);
        setSuggestions(result);
    } catch (err) {
        console.error("Autocomplete error:", err);
        setSuggestions([]);
    } finally {
        setIsSuggestionsLoading(false);
    }
  };

  const handleTextChangeWithAutocomplete = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);

    if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
    }

    if (newText.trim().length < 3) {
        setSuggestions([]);
        return;
    }

    debounceTimeoutRef.current = window.setTimeout(() => {
        fetchSuggestions(newText);
    }, 300); // 300ms debounce delay
  };

  const handleSuggestionClick = (suggestion: string) => {
      setText(suggestion);
      setSuggestions([]);
      runAnalysisAndQuiz('text', suggestion);
  };

   const handleRelatedSearchClick = (topic: string) => {
    setMode('text');
    setText(topic);
    runAnalysisAndQuiz('text', topic);
  };
  
   const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            runAnalysisAndQuiz(mode);
            setSuggestions([]);
        }
    };


  const handleAnswerSelect = (answer: string) => {
    if (selectedAnswer) return;

    const currentQuestion = quizQuestions[currentQuestionIndex];
    const isCorrect = answer === currentQuestion.correctAnswer;
    if (isCorrect) {
        setScore(prev => prev + 1);
    }
    setSelectedAnswer({ answer, isCorrect });
    setUserAnswers(prev => [...prev, answer]);
  };

  const handleNextQuestion = () => {
    setSelectedAnswer(null);
    setHintText(null);
    setHintUsed(false);
    if (currentQuestionIndex < quizQuestions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
    } else {
        setQuizState('finished');
    }
  };
  
  const handleHintClick = () => {
    setHintText(quizQuestions[currentQuestionIndex].hint);
    setHintUsed(true);
  };

  const restartQuiz = () => {
    setQuizState('idle');
    setQuizQuestions([]);
    setCurrentQuestionIndex(0);
    setUserAnswers([]);
    setSelectedAnswer(null);
    setScore(0);
    setHintText(null);
    setHintUsed(false);
    setMode('text'); // Go back to default mode
  };

  const handleCloseQuiz = () => {
    restartQuiz();
  };

  const handleWordClick = async (word: string) => {
    if (isDetailLoading) return;

    // Add to history
    setHistory(prev => {
        const lowerCaseWord = word.toLowerCase();
        const filtered = prev.filter(h => h.toLowerCase() !== lowerCaseWord);
        return [word, ...filtered].slice(0, 100); // Add to front, prevent duplicates, limit size
    });
    
    handleStopAllAudio();
    setIsDetailLoading(true);
    setDetailError(null);
    setSelectedWordDetail(null);
    
    try {
        // 1. Check IndexedDB first
        const cachedWord = await db.getWord(word);
        if (cachedWord) {
            setSelectedWordDetail(cachedWord);
            setIsDetailLoading(false);
            return;
        }

        // 2. If not in cache, check if online
        if (!isOnline) {
            throw new Error("You are offline. Word details are only available if viewed previously while online.");
        }
        
        // 3. If online and not cached, fetch from API
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const lang = langConfig[language];
        
        const pairedWordSchema = {
            type: Type.OBJECT,
            properties: {
                english: { type: Type.STRING },
                meaningInTargetLanguage: { type: Type.STRING },
                pronunciation: { type: Type.STRING, description: `Pronunciation in ${lang.script}.` }
            },
            required: ["english", "meaningInTargetLanguage", "pronunciation"]
        };
        
        const detailResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `For a ${lang.speaker} learning English, provide a detailed breakdown for the word "${word}" in a JSON object format. All descriptive text (explanation, mnemonic, etc.) must be in ${lang.language}. The JSON object must have these exact properties: 'word', 'syllabifiedWord' (e.g., 'Per-plex-i-ty'), 'pronunciation' (in ${lang.script}), 'syllabifiedPronunciation' (e.g., 'পার-প্লেক্সি-টি'), 'meaningInTargetLanguage', 'detailedExplanation', 'englishExample', 'exampleInTargetLanguage', 'synonyms' (array of objects with 'english', 'meaningInTargetLanguage', and 'pronunciation' in ${lang.script}), 'antonyms' (array of objects with 'english', 'meaningInTargetLanguage', and 'pronunciation' in ${lang.script}), and 'mnemonic' (in ${lang.language}). Return ONLY the JSON object.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT, properties: { word: { type: Type.STRING }, syllabifiedWord: { type: Type.STRING, description: "The English word, broken down into syllables with hyphens (e.g., 'Per-plex-i-ty')." }, pronunciation: { type: Type.STRING, description: `Pronunciation of the word, in ${lang.script}.` }, syllabifiedPronunciation: { type: Type.STRING, description: `The ${lang.language} pronunciation, broken down into syllables with hyphens.` }, meaningInTargetLanguage: { type: Type.STRING }, detailedExplanation: { type: Type.STRING }, englishExample: { type: Type.STRING }, exampleInTargetLanguage: { type: Type.STRING }, synonyms: { type: Type.ARRAY, items: pairedWordSchema }, antonyms: { type: Type.ARRAY, items: pairedWordSchema }, mnemonic: { type: Type.STRING, description: `A mnemonic for the word, in ${lang.language}.` } },
                    required: ["word", "syllabifiedWord", "pronunciation", "syllabifiedPronunciation", "meaningInTargetLanguage", "detailedExplanation", "englishExample", "exampleInTargetLanguage", "synonyms", "antonyms", "mnemonic"]
                }
            }
        });

        const wordData: WordExplanation = JSON.parse(detailResponse.text);
        setSelectedWordDetail(wordData);
        
        // 4. Save the newly fetched data to IndexedDB
        await db.saveWord(wordData);

    } catch (err) {
        setDetailError(err instanceof Error ? err.message : 'Failed to load word details.');
    } finally {
        setIsDetailLoading(false);
    }
};

const handleCloseModal = () => {
    handleStopAllAudio();
    setSelectedWordDetail(null);
    setDetailError(null);
    setIsDetailLoading(false);
};

const handleExplainSelection = () => {
    if (selectionPopup.text) {
        handleWordClick(selectionPopup.text);
        setSelectionPopup({ visible: false, x: 0, y: 0, text: '' });
        // Clear the browser's text selection to prevent the popup from
        // immediately reappearing due to the mouseup event listener.
        if (window.getSelection) {
          window.getSelection()?.removeAllRanges();
        }
    }
};

const handleMakeStory = async (topic: string) => {
    if (!isOnline) {
        setStoryState({ isLoading: false, content: null, error: "You must be online to create a story." });
        return;
    }
    if (!topic.trim()) return;

    handleStopAllAudio();
    setStoryState({ isLoading: true, content: null, error: null });
    const lang = langConfig[language];
    
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        
        const storyResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Based on the topic "${topic}", create a short, simple, and engaging story in ${lang.language} for someone learning English. The story must be informative and memorable, subtly incorporating interesting facts or vocabulary related to the topic to help the user learn and remember them easily. Return a JSON object with 'title' (a suitable title in ${lang.language}) and 'story' (the story itself, in ${lang.language}) properties. Return ONLY the JSON object.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        story: { type: Type.STRING }
                    },
                    required: ["title", "story"]
                }
            }
        });

        const storyData = JSON.parse(storyResponse.text);
        setStoryState({ isLoading: false, content: { ...storyData, topic }, error: null });

    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to generate the story.';
        setStoryState({ isLoading: false, content: null, error: errorMessage });
    }
};

const handleStoryFromSelection = () => {
    if (selectionPopup.text) {
        handleMakeStory(selectionPopup.text);
        setSelectionPopup({ visible: false, x: 0, y: 0, text: '' });
        // Clear the browser's text selection
        if (window.getSelection) {
            window.getSelection()?.removeAllRanges();
        }
    }
};

const handleCloseStoryModal = () => {
    handleStopAllAudio();
    setStoryState({ isLoading: false, content: null, error: null });
};

const handleMakePodcast = async (topic: string) => {
    if (!isOnline) {
        setPodcastState({ isLoading: false, content: null, error: "You must be online to create a podcast." });
        return;
    }
    if (!topic.trim()) return;

    handleStopAllAudio();
    setPodcastState({ isLoading: true, content: null, error: null });
    const lang = langConfig[language];

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        
        const podcastResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Create a script for an engaging, conversational ${lang.language} podcast discussion between two speakers, Arko and Nila, about the topic: "${topic}". They should break down the topic, explain key points, and make it easy to remember. The script should also have a suitable and concise title in ${lang.language}. Return a JSON object with two properties: 'title' and 'script'. The script should be formatted with speaker names, like "Arko: [dialogue]". Return ONLY the JSON object.`,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING },
                        script: { type: Type.STRING }
                    },
                    required: ["title", "script"]
                }
            }
        });

        const podcastData = JSON.parse(podcastResponse.text);
        const newPodcast: FavoritePodcast = {
            id: `podcast-${podcastData.title.replace(/\s+/g, '-')}`, // Create a unique ID
            title: podcastData.title,
            topic: topic,
            script: podcastData.script
        };
        setPodcastState({ isLoading: false, content: newPodcast, error: null });

    } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to generate the podcast.';
        setPodcastState({ isLoading: false, content: null, error: errorMessage });
    }
};

const handlePodcastFromSelection = () => {
    if (selectionPopup.text) {
        handleMakePodcast(selectionPopup.text);
        setSelectionPopup({ visible: false, x: 0, y: 0, text: '' });
        if (window.getSelection) {
            window.getSelection()?.removeAllRanges();
        }
    }
};

const handleMakeVideo = async (topic: string) => {
    if (!topic.trim()) return;
    handleStopAllAudio();

    if (hasVeoApiKey) {
        setVideoGenState({ status: 'generating', topic });
    } else {
        setVideoGenState({ status: 'key_needed', topic });
    }
};

const handleVideoFromSelection = () => {
    if (selectionPopup.text) {
        handleMakeVideo(selectionPopup.text);
        setSelectionPopup({ visible: false, x: 0, y: 0, text: '' });
        if (window.getSelection) {
            window.getSelection()?.removeAllRanges();
        }
    }
};

const handleOpenSelectKey = async () => {
    if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
        await window.aistudio.openSelectKey();
        // Optimistically assume key selection was successful to avoid race condition
        setHasVeoApiKey(true);
        // Continue with generation
        setVideoGenState(prev => ({ ...prev, status: 'generating' }));
    }
};

const handleClosePodcastModal = () => {
    handleStopAllAudio();
    setPodcastState({ isLoading: false, content: null, error: null });
};

const handleToggleFavoritePodcast = (podcast: FavoritePodcast) => {
    setFavoritePodcasts(prev => {
        const isFavorited = prev.some(fp => fp.id === podcast.id);
        if (isFavorited) {
            return prev.filter(fp => fp.id !== podcast.id);
        } else {
            return [podcast, ...prev];
        }
    });
};

const isPodcastFavorite = (podcast: FavoritePodcast | null) => {
    if (!podcast) return false;
    return favoritePodcasts.some(fp => fp.id === podcast.id);
};

const handleToggleFavorite = (word: string) => {
    setFavorites(prev => 
        prev.includes(word) 
            ? prev.filter(f => f !== word) 
            : [word, ...prev]
    );
};

const isFavorite = (word: string) => favorites.includes(word);

const handleToggleFavoriteFact = (fact: string) => {
    setFavoriteFacts(prev =>
        prev.includes(fact)
            ? prev.filter(f => f !== fact)
            : [fact, ...prev]
    );
};

const isFactFavorite = (fact: string) => favoriteFacts.includes(fact);


const handleToggleFavoriteStory = (story: FavoriteStory) => {
    setFavoriteStories(prev => {
        const isFavorited = prev.some(fs => fs.title === story.title);
        if (isFavorited) {
            return prev.filter(fs => fs.title !== story.title);
        } else {
            return [story, ...prev];
        }
    });
};

const isStoryFavorite = (story: FavoriteStory | null) => {
    if (!story) return false;
    return favoriteStories.some(fs => fs.title === story.title);
};

const openStoryFromFavorites = (story: FavoriteStory) => {
    setStoryState({ isLoading: false, content: story, error: null });
};

const handleClearHistory = () => {
    setHistory([]);
};

const handleDeletePage = async (url: string) => {
    try {
        await db.deletePage(url);
        setSavedPages(prev => prev.filter(page => page.url !== url));
    } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete the page from the database.");
    }
};

const handleStandaloneAudioGeneration = async () => {
    if (!audioGenText.trim() || !isOnline) return;

    setAudioGenState({ isLoading: true, audioBlob: null, error: null });
    try {
        const blob = await generateAudio(audioGenText);
        setAudioGenState({ isLoading: false, audioBlob: blob, error: null });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to generate audio.";
        setAudioGenState({ isLoading: false, audioBlob: null, error: message });
    }
};

const handleWebsiteAudioGeneration = async () => {
    if (!audioGenUrl.trim() || !isOnline) return;

    setAudioGenState({ isLoading: true, audioBlob: null, error: null });
    setAudioGenText(''); // Clear previous text
    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
        
        const extractionResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Extract the main article text from the following URL: "${audioGenUrl}". Return only the raw text content, without any commentary or formatting. Focus on the core content and ignore navigation bars, ads, and footers.`,
        });
        const extractedText = extractionResponse.text;

        if (!extractedText || extractedText.trim().length < 50) {
             throw new Error("Could not extract sufficient text content from the URL. The page might be complex, protected, or have little text.");
        }

        setAudioGenText(extractedText); // Show the user what was extracted

        const blob = await generateAudio(extractedText);
        setAudioGenState({ isLoading: false, audioBlob: blob, error: null });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to generate audio from the website.";
        setAudioGenState({ isLoading: false, audioBlob: null, error: message });
    }
};

const handleCopyEmail = async () => {
    if (emailCopied) return;
    try {
        await navigator.clipboard.writeText('irfaninwholenewlife@gmail.com');
        setEmailCopied(true);
        setTimeout(() => setEmailCopied(false), 2000);
    } catch (err) {
        console.error('Failed to copy email: ', err);
    }
};

const handleLanguageChange = (newLanguage: Language) => {
    setLanguage(newLanguage);
    setIsLangDropdownOpen(false);
    resetState();
};
  
const handleModeChange = (newMode: Mode) => {
    // Stop any ongoing processes
    handleStopAllAudio();
    if (mediaRecorderRef.current && recordingStatus === 'recording') {
        mediaRecorderRef.current.stop();
        // The onstop handler will set the state correctly
    }

    // Reset general API/result states
    resetState();

    // Reset all input states
    setText('');
    setImageBase64(null);
    setImagePreview(null);
    if (imageFileInputRef.current) imageFileInputRef.current.value = "";
    
    setAudioBase64(null);
    setAudioUrl(null);
    setRecordingStatus('idle');
    
    setTranscriptionResult(null);
    setTranscriptionText(null);
    setIsTranscribing(false);
    
    setQuizState('idle');
    
    handleClearFile();
    handleClearOnubadImage();
    handleClearGoogleDoc();

    // Reset Generate Audio tab state
    setAudioGenText('');
    setAudioGenUrl('');
    setAudioGenState({ isLoading: false, audioBlob: null, error: null });
    setAudioGenLoop(false);

    // Set the new mode
    setMode(newMode);
};

  const getButtonClass = (option: string) => {
    if (!selectedAnswer) return "bg-slate-700 hover:bg-slate-600";
    if (option === quizQuestions[currentQuestionIndex].correctAnswer) return "bg-green-500/80";
    if (option === selectedAnswer.answer && !selectedAnswer.isCorrect) return "bg-red-500/80";
    return "bg-slate-700 opacity-50";
  };
  
  const renderQuiz = () => {
    if (quizState === 'active' && quizQuestions.length > 0) {
        const question = quizQuestions[currentQuestionIndex];
        return (
            <div className="w-full max-w-3xl bg-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 animate-fade-in">
                <header className="relative text-center border-b border-slate-700 pb-4 mb-4">
                    <button onClick={handleCloseQuiz} className="absolute top-1/2 left-0 -translate-y-1/2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-semibold py-2 px-4 rounded-lg transition-colors flex items-center gap-2" aria-label="Close quiz">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 17l-5-5m0 0l5-5m-5 5h12" /></svg>
                        <span>Back</span>
                    </button>
                    <div><h2 className="text-2xl font-bold text-blue-300">Quiz Time!</h2><p className="text-slate-400">Question {currentQuestionIndex + 1} of {quizQuestions.length}</p></div>
                    <button onClick={handleHintClick} disabled={hintUsed || !!selectedAnswer} className="absolute top-1/2 right-0 -translate-y-1/2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold py-1 px-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed">Hint</button>
                </header>
                <div className="bg-slate-700/50 p-5 rounded-lg border border-slate-600">
                    <h3 className="text-xl font-semibold text-slate-100 text-center">{question.questionText}</h3>
                </div>
                {hintText && (<div className="p-3 bg-slate-700 rounded-lg text-center text-slate-300 italic animate-fade-in">{hintText}</div>)}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {question.options.map((option, index) => (<button key={index} onClick={() => handleAnswerSelect(option)} disabled={!!selectedAnswer} className={`p-4 rounded-lg text-left transition-all duration-300 ${getButtonClass(option)}`}>{option}</button>))}
                </div>
                {selectedAnswer && !selectedAnswer.isCorrect && (
                    <div className="mt-4 p-4 bg-yellow-900/50 border border-yellow-700 text-yellow-200 rounded-lg text-left space-y-3 animate-fade-in">
                        <p className="font-bold text-lg text-center">Incorrect!</p>
                        <p><strong>Correct Answer:</strong> {question.correctAnswer} <span className="text-yellow-300/80">({question.pronunciation})</span></p>
                        <p><strong>Meaning:</strong> {question.meaningInTargetLanguage}</p>
                        <div className="pt-2 mt-2 border-t border-yellow-700/50"><p className="font-semibold">Explanation:</p><p>{question.explanation}</p></div>
                        <div className="pt-2 mt-2 border-t border-yellow-700/50"><p className="font-semibold">Mnemonic:</p><p>{question.mnemonic}</p></div>
                    </div>
                )}
                {selectedAnswer && (<div className="text-center"><button onClick={handleNextQuestion} className="bg-blue-600 hover:bg-blue-500 font-bold py-2 px-8 rounded-lg transition-colors">{currentQuestionIndex < quizQuestions.length - 1 ? 'Continue' : 'Finish Quiz'}</button></div>)}
            </div>
        );
    }
    if (quizState === 'finished') {
        return (
            <div className="w-full max-w-3xl bg-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 text-center animate-fade-in">
                <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-400">Quiz Complete!</h2>
                <p className="text-2xl text-slate-200">Your final score is:</p><p className="text-6xl font-bold text-teal-300">{score} / {quizQuestions.length}</p>
                <button onClick={restartQuiz} className="bg-gradient-to-r from-blue-500 to-teal-400 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-blue-600 hover:to-teal-500 transition-all duration-300 transform hover:scale-105">Start Over</button>
            </div>
        );
    }
    return null;
  }

  const renderMainInterface = () => {
      const getButtonText = () => {
        if (isLoading) return <Spinner />;
        switch (mode) {
            case 'text': return 'Explain Text';
            case 'image': return 'Analyze Image';
            case 'website': return 'Analyze & Save Website';
            case 'audio': return 'Analyze Recording';
            case 'onubad': return 'Translate';
            case 'quiz': return 'Start Quiz';
            case 'history':
            case 'favorites':
            case 'contact':
            case 'golpo':
            case 'podcast':
            case 'database':
            case 'transcription':
            case 'generate_audio':
                 return null;
        }
    };
    
    const renderHistory = () => (
        <div className="w-full min-h-[10rem] p-4 bg-slate-700 rounded-lg border-2 border-slate-600">
            <div className="flex justify-between items-center mb-4 border-b border-slate-600 pb-2">
                <h3 className="text-lg font-semibold text-slate-200">Search History</h3>
                <button 
                    onClick={handleClearHistory} 
                    disabled={history.length === 0}
                    className="flex items-center gap-2 text-sm text-slate-400 hover:text-red-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <TrashIcon />
                    Clear All
                </button>
            </div>
            {history.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                    {history.map(word => (
                        <button 
                            key={word} 
                            onClick={() => handleWordClick(word)}
                            className="bg-slate-600 text-slate-200 px-4 py-2 rounded-lg hover:bg-slate-500 transition-colors"
                        >
                            {word}
                        </button>
                    ))}
                </div>
            ) : (
                <p className="text-slate-400 text-center py-8">Your search history is empty.</p>
            )}
        </div>
    );
    
    const renderFavorites = () => (
        <div className="space-y-6">
            <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-4">
                <h3 className="text-lg font-semibold text-slate-200 border-b border-slate-600 pb-2">Favorite Words</h3>
                {favorites.length > 0 ? (
                    <div className="flex flex-wrap gap-3">
                        {favorites.map(word => (
                             <div key={word} className="flex items-center gap-1 bg-slate-600 rounded-lg">
                                <button 
                                    onClick={() => handleWordClick(word)}
                                    className="text-slate-200 pl-4 pr-3 py-2 hover:bg-slate-500 rounded-l-lg transition-colors"
                                >
                                    {word}
                                </button>
                                <button
                                    onClick={() => handleToggleFavorite(word)}
                                    className="text-yellow-400 pr-3 py-2 hover:bg-slate-500 rounded-r-lg transition-colors"
                                    title="Remove from favorites"
                                >
                                    <StarFilledIcon />
                                </button>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-slate-400 text-center py-8">You haven't added any favorite words yet.</p>
                )}
                <div className="pt-4 border-t border-slate-600 flex flex-col items-center">
                     <button
                        onClick={() => handleStartQuiz('words')}
                        disabled={isLoading || favorites.length < 3 || !isOnline}
                        className="w-full max-w-xs h-12 flex items-center justify-center bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-teal-600 hover:to-cyan-600 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                        title={!isOnline ? "You must be online to start a quiz" : favorites.length < 3 ? "Add at least 3 words to start a quiz" : "Start quiz with your favorite words"}
                    >
                        {quizState === 'loading' ? <Spinner/> : 'Start Quiz from Favorites'}
                    </button>
                </div>
            </div>

            <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-4">
                 <h3 className="text-lg font-semibold text-slate-200 border-b border-slate-600 pb-2">Favorite Facts</h3>
                 {favoriteFacts.length > 0 ? (
                     <ul className="space-y-2">
                        {favoriteFacts.map((fact, index) => (
                            <li key={index} className="flex items-start justify-between gap-4 p-2 bg-slate-600 rounded-lg">
                                <p className="text-slate-300 text-sm">{fact}</p>
                                <button onClick={() => handleToggleFavoriteFact(fact)} className="text-yellow-400 flex-shrink-0" title="Remove from favorites"><StarFilledIcon /></button>
                            </li>
                        ))}
                     </ul>
                 ) : (
                    <p className="text-slate-400 text-center py-8">You haven't added any favorite facts yet.</p>
                 )}
                 <div className="pt-4 border-t border-slate-600 flex flex-col items-center">
                     <button
                        onClick={() => handleStartQuiz('facts')}
                        disabled={isLoading || favoriteFacts.length < 3 || !isOnline}
                        className="w-full max-w-xs h-12 flex items-center justify-center bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-indigo-600 hover:to-purple-600 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                        title={!isOnline ? "You must be online to start a quiz" : favoriteFacts.length < 3 ? "Add at least 3 facts to start a quiz" : "Start quiz with your favorite facts"}
                    >
                        {quizState === 'loading' ? <Spinner/> : 'Start Quiz from Favorite Facts'}
                    </button>
                 </div>
            </div>
        </div>
    );

     const renderGolpo = () => (
        <div className="space-y-6">
            <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-3">
                <h3 className="text-lg font-semibold text-slate-200">Create a Story</h3>
                <p className="text-slate-400 text-sm">Enter a topic, and we'll generate an informative story to help you learn.</p>
                <input
                    type="text"
                    value={storyTopic}
                    onChange={(e) => setStoryTopic(e.target.value)}
                    placeholder="e.g., 'The Moon', 'Photosynthesis', 'A Brave Cat'"
                    className="w-full h-12 p-3 bg-slate-600 text-slate-200 rounded-lg border-2 border-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                    aria-label="Story topic input"
                />
                <button
                    onClick={() => handleMakeStory(storyTopic)}
                    disabled={!storyTopic.trim() || storyState.isLoading || !isOnline}
                    title={!isOnline ? "You must be online to generate a story" : ""}
                    className="w-full h-12 flex items-center justify-center bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-teal-600 hover:to-cyan-600 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {storyState.isLoading ? <Spinner /> : 'Generate Story'}
                </button>
            </div>

            <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-3">
                <h3 className="text-lg font-semibold text-slate-200">Favorite Stories</h3>
                {favoriteStories.length > 0 ? (
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                        {favoriteStories.map((story, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-slate-600 rounded-lg animate-fade-in">
                                <div>
                                    <p className="font-semibold text-slate-100">{story.title}</p>
                                    <p className="text-xs text-slate-400">Topic: {story.topic}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button onClick={() => openStoryFromFavorites(story)} className="text-sm bg-blue-600 text-white font-semibold px-3 py-1 rounded-md hover:bg-blue-500 transition-colors">
                                        Read
                                    </button>
                                    <button onClick={() => handleToggleFavoriteStory(story)} className="text-slate-400 hover:text-red-400 transition-colors" title="Remove from favorites">
                                        <TrashIcon />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-slate-400 text-center py-4">You have no favorite stories yet.</p>
                )}
            </div>
        </div>
    );

    const renderPodcast = () => (
    <div className="space-y-6">
        <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-3">
            <h3 className="text-lg font-semibold text-slate-200">Create a Podcast</h3>
            <p className="text-slate-400 text-sm">Enter a topic, and we'll generate an informative podcast discussion to help you learn.</p>
            <input
                type="text"
                value={podcastTopic}
                onChange={(e) => setPodcastTopic(e.target.value)}
                placeholder="e.g., 'The Future of AI', 'History of Bangladesh', 'Learning English'"
                className="w-full h-12 p-3 bg-slate-600 text-slate-200 rounded-lg border-2 border-slate-500 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition"
                aria-label="Podcast topic input"
            />
            <button
                onClick={() => handleMakePodcast(podcastTopic)}
                disabled={!podcastTopic.trim() || podcastState.isLoading || !isOnline}
                title={!isOnline ? "You must be online to generate a podcast" : ""}
                className="w-full h-12 flex items-center justify-center bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-purple-600 hover:to-indigo-600 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {podcastState.isLoading ? <Spinner /> : 'Generate Podcast'}
            </button>
        </div>

        <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-3">
            <h3 className="text-lg font-semibold text-slate-200">Favorite Podcasts</h3>
            {favoritePodcasts.length > 0 ? (
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                    {favoritePodcasts.map((podcast) => (
                        <div key={podcast.id} className="flex items-center justify-between p-3 bg-slate-600 rounded-lg animate-fade-in">
                            <div>
                                <p className="font-semibold text-slate-100">{podcast.title}</p>
                                <p className="text-xs text-slate-400">Topic: {podcast.topic}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="flex items-center gap-1.5">
                                    <AudioControlButton 
                                        id={podcast.id} 
                                        activeAudio={activeAudio} 
                                        onClick={() => handleToggleAudioPlayback(podcast.id, () => podcast.script, true)} 
                                    />
                                    <button
                                        onClick={() => handleToggleLoop(podcast.id)}
                                        className={`p-1 rounded-full transition-colors ${loopStates[podcast.id] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                        title={loopStates[podcast.id] ? 'Disable Loop' : 'Enable Loop'}
                                    >
                                        <RepeatIcon />
                                    </button>
                                    <button
                                        onClick={() => handleDownloadAudio(podcast.id, () => podcast.script, true)}
                                        className="text-slate-400 hover:text-blue-400 transition-colors"
                                        disabled={isDownloading[podcast.id]}
                                        title="Download Podcast Audio"
                                    >
                                        {isDownloading[podcast.id] ? <Spinner /> : <DownloadIcon />}
                                    </button>
                                </div>
                                <button onClick={() => handleToggleFavoritePodcast(podcast)} className="text-slate-400 hover:text-red-400 transition-colors" title="Remove from favorites">
                                    <TrashIcon />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-slate-400 text-center py-4">You have no favorite podcasts yet.</p>
            )}
        </div>
    </div>
);
    
    const renderDatabase = () => (
        <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-3">
            <h3 className="text-lg font-semibold text-slate-200 border-b border-slate-600 pb-2">Saved Pages</h3>
            {savedPages.length > 0 ? (
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {savedPages.map((page) => (
                        <div key={page.url} className="flex items-center justify-between p-3 bg-slate-600 rounded-lg animate-fade-in">
                            <div className="overflow-hidden">
                                <p className="font-semibold text-slate-100 truncate">{page.title}</p>
                                <p className="text-xs text-slate-400 truncate">{page.url}</p>
                                <p className="text-xs text-slate-500 mt-1">Saved: {new Date(page.savedAt).toLocaleDateString()}</p>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                                {isTtsEnabled && 
                                    <div className="flex items-center gap-1.5">
                                        <AudioControlButton 
                                            id={page.url} 
                                            activeAudio={activeAudio} 
                                            onClick={() => handleToggleAudioPlayback(page.url, () => page.content, false)} 
                                        />
                                        <button
                                            onClick={() => handleToggleLoop(page.url)}
                                            className={`p-1 rounded-full transition-colors ${loopStates[page.url] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                            title={loopStates[page.url] ? 'Disable Loop' : 'Enable Loop'}
                                        >
                                            <RepeatIcon />
                                        </button>
                                        <button
                                            onClick={() => handleDownloadAudio(page.url, () => page.content, false)}
                                            className="text-slate-400 hover:text-blue-400 transition-colors"
                                            disabled={isDownloading[page.url]}
                                            title="Download Page Audio"
                                        >
                                            {isDownloading[page.url] ? <Spinner /> : <DownloadIcon />}
                                        </button>
                                    </div>
                                }
                                <button onClick={() => setViewedPage(page)} className="text-sm bg-blue-600 text-white font-semibold px-3 py-1 rounded-md hover:bg-blue-500 transition-colors">
                                    Read
                                </button>
                                {page.bengaliContent && (
                                     <button onClick={() => setViewedBengaliPage(page)} className="text-sm bg-teal-600 text-white font-semibold px-3 py-1 rounded-md hover:bg-teal-500 transition-colors">
                                        Read In Bangla
                                    </button>
                                )}
                                <button onClick={() => handleDeletePage(page.url)} className="text-slate-400 hover:text-red-400 transition-colors" title="Delete page">
                                    <TrashIcon />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                 <div className="text-center py-8 text-slate-400">
                    <p>Your database is empty.</p>
                    <p className="text-sm mt-2">Analyzed websites will be saved here for offline reading.</p>
                </div>
            )}
        </div>
    );

    const renderContact = () => (
        <div className="w-full p-6 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-4 animate-fade-in text-center">
            <h3 className="text-2xl font-bold text-slate-100">Contact Me</h3>
            <p className="text-slate-400">Get in touch or follow my work through the following platforms:</p>
            <div className="flex flex-wrap justify-center items-center gap-4 pt-4">
                <a href="https://studiofrc.blogspot.com" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 w-full sm:w-auto bg-orange-500 text-white font-semibold px-6 py-3 rounded-lg hover:bg-orange-600 transition-colors">
                    <BloggerIcon />
                    <span>FRC Blog</span>
                </a>
                <a href="https://t.me/wikifrc" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 w-full sm:w-auto bg-sky-500 text-white font-semibold px-6 py-3 rounded-lg hover:bg-sky-600 transition-colors">
                    <TelegramIcon />
                    <span>Telegram Channel</span>
                </a>
                <a href="https://youtube.com/@frctheaiguy" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-3 w-full sm:w-auto bg-red-600 text-white font-semibold px-6 py-3 rounded-lg hover:bg-red-700 transition-colors">
                    <YoutubeIcon />
                    <span>YouTube Channel</span>
                </a>
                 <button 
                    onClick={handleCopyEmail} 
                    className={`flex items-center justify-center gap-3 w-full sm:w-auto font-semibold px-6 py-3 rounded-lg transition-colors ${
                        emailCopied
                        ? 'bg-green-600 text-white'
                        : 'bg-slate-600 text-white hover:bg-slate-500'
                    }`}
                    disabled={emailCopied}
                >
                    <GmailIcon />
                    <span>
                        {emailCopied ? 'Copied to Clipboard!' : 'Email Me: irfaninwholenewlife@gmail.com'}
                    </span>
                </button>
            </div>
        </div>
    );

     const renderGenerateAudio = () => (
        <div className="space-y-6">
            {/* Text to Audio Section */}
            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-slate-200 text-center">Generate Audio from Text</h3>
                <textarea
                    value={audioGenText}
                    onChange={(e) => {
                        setAudioGenText(e.target.value);
                        if (e.target.value) setAudioGenUrl(''); // Clear other input
                    }}
                    placeholder={`Enter any text here to convert it to ${langConfig[language].language} speech...`}
                    className="w-full h-32 p-4 bg-slate-700 text-slate-200 rounded-lg border-2 border-slate-600 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-shadow duration-300 resize-none"
                    aria-label="Text input for audio generation"
                />
                <button
                    onClick={handleStandaloneAudioGeneration}
                    disabled={!audioGenText.trim() || audioGenState.isLoading || !isOnline}
                    title={!isOnline ? "You must be online to generate audio" : ""}
                    className="w-full h-12 flex items-center justify-center bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-green-600 hover:to-emerald-600 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {audioGenState.isLoading && audioGenText ? <Spinner /> : 'Generate from Text'}
                </button>
            </div>

            <div className="flex items-center text-center">
                <div className="flex-grow border-t border-slate-600"></div>
                <span className="flex-shrink mx-4 text-slate-500 font-semibold">OR</span>
                <div className="flex-grow border-t border-slate-600"></div>
            </div>

            {/* Website to Audio Section */}
            <div className="space-y-4">
                <h3 className="text-xl font-semibold text-slate-200 text-center">Generate Audio from Website</h3>
                 <input
                    type="url"
                    value={audioGenUrl}
                    onChange={(e) => {
                        setAudioGenUrl(e.target.value);
                        if (e.target.value) setAudioGenText(''); // Clear other input
                    }}
                    placeholder="Paste a website URL here..."
                    className="w-full h-12 p-3 bg-slate-700 text-slate-200 rounded-lg border-2 border-slate-600 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-shadow duration-300"
                    aria-label="Website URL for audio generation"
                />
                <button
                    onClick={handleWebsiteAudioGeneration}
                    disabled={!audioGenUrl.trim() || audioGenState.isLoading || !isOnline}
                    title={!isOnline ? "You must be online to generate audio" : ""}
                    className="w-full h-12 flex items-center justify-center bg-gradient-to-r from-orange-500 to-amber-500 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-orange-600 hover:to-amber-600 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {audioGenState.isLoading && audioGenUrl ? <Spinner /> : 'Generate from Website'}
                </button>
            </div>

            {audioGenState.error && (
                <p className="text-red-400 text-center">{audioGenState.error}</p>
            )}

            {audioGenState.audioBlob && !audioGenState.isLoading && (
                <div className="mt-4 p-4 bg-slate-700/50 rounded-lg border border-slate-600 space-y-3 animate-fade-in">
                    <h4 className="font-semibold text-slate-100">Generated Audio:</h4>
                    <audio
                        ref={audioGenPlayerRef}
                        src={URL.createObjectURL(audioGenState.audioBlob)}
                        controls
                        loop={audioGenLoop}
                        className="w-full"
                    />
                    <div className="flex items-center justify-center gap-4 pt-2">
                        <button
                            onClick={() => {
                                setAudioGenLoop(prev => {
                                    if (audioGenPlayerRef.current) {
                                        audioGenPlayerRef.current.loop = !prev;
                                    }
                                    return !prev;
                                });
                            }}
                            className={`flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-md transition-colors ${audioGenLoop ? 'bg-blue-600 text-white' : 'bg-slate-600 text-slate-300 hover:bg-slate-500'}`}
                            title={audioGenLoop ? 'Disable Loop' : 'Enable Loop'}
                        >
                            <RepeatIcon />
                            <span>{audioGenLoop ? 'Loop On' : 'Loop Off'}</span>
                        </button>
                        <button
                            onClick={() => {
                                if (audioGenState.audioBlob) {
                                    const url = URL.createObjectURL(audioGenState.audioBlob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = 'generated_audio.mp3';
                                    document.body.appendChild(a);
                                    a.click();
                                    document.body.removeChild(a);
                                    URL.revokeObjectURL(url);
                                }
                            }}
                            className="flex items-center gap-2 text-sm font-semibold px-4 py-2 rounded-md transition-colors bg-slate-600 text-slate-300 hover:bg-slate-500"
                            title="Download Audio"
                        >
                            <DownloadIcon />
                            <span>Download MP3</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );


    const isPrimaryActionDisabled = isLoading || 
        !isOnline ||
        (mode === 'quiz' && !sourceTextForQuiz.trim()) || 
        (mode === 'audio' && !audioBase64) || 
        (mode==='onubad' && !fileText && !text && !onubadImageBase64 && !googleDocUrl) ||
        (mode === 'text' && !text) ||
        (mode === 'website' && !text) ||
        (mode === 'image' && !imageBase64);
        
    const getPrimaryActionTitle = () => {
        if (!isOnline) return "You are offline. This feature requires an internet connection.";
        return "";
    };

    return (
    <>
        <header className="text-center">
            <div className="flex justify-center items-center gap-4 mb-2">
                <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500">
                    Life Studio Education by FRC 🔥
                </h1>
                <div data-no-hover-translate className="flex items-center gap-3">
                    <div className="flex items-center gap-2 bg-slate-700/50 p-2 rounded-lg" title={isTtsEnabled ? 'Disable TTS' : 'Enable TTS'}>
                         {activeAudio ? (
                            <button onClick={handleStopAllAudio} className="text-red-400 hover:text-red-300 transition-colors" title="Stop all audio">
                                <StopCircleIcon />
                            </button>
                         ) : (
                            <button id="tts-toggle" onClick={() => setIsTtsEnabled(!isTtsEnabled)} className="text-slate-300 hover:text-white transition-colors">
                                {isTtsEnabled ? <SpeakerOnIcon /> : <SpeakerOffIcon />}
                            </button>
                         )}
                    </div>
                    {/* Language Switcher */}
                    <div className="relative" ref={langDropdownRef}>
                        <button onClick={() => setIsLangDropdownOpen(p => !p)} className="flex items-center gap-2 bg-slate-700/50 p-2 rounded-lg text-slate-300 hover:text-white transition-colors">
                            <GlobeIcon className="h-5 w-5"/>
                            <span className="text-sm font-semibold">{langConfig[language].name}</span>
                        </button>
                        {isLangDropdownOpen && (
                            <div className="absolute top-full right-0 mt-2 w-32 bg-slate-600 rounded-lg shadow-lg z-20 animate-fade-in-fast">
                                {(['bengali', 'hindi', 'english'] as Language[]).map(lang => (
                                    <button
                                        key={lang}
                                        onClick={() => handleLanguageChange(lang)}
                                        className={`w-full text-left px-4 py-2 text-sm transition-colors ${language === lang ? 'bg-blue-600 text-white' : 'text-slate-200 hover:bg-slate-500'}`}
                                    >
                                        {langConfig[lang].name}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                     <div title={`You are currently ${isOnline ? 'online' : 'offline'}`} className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${isOnline ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                        <span className={`h-2 w-2 rounded-full ${isOnline ? 'bg-green-400' : 'bg-red-400'}`}></span>
                        {isOnline ? 'Online' : 'Offline'}
                    </div>
                </div>
            </div>
          <p className="text-slate-400 mt-2">
            Learn from text, images, websites, or your own voice.
          </p>
        </header>

        <div className="space-y-4">
          <div data-no-hover-translate className="flex justify-center bg-slate-700 p-1 rounded-lg mb-4 flex-wrap">
            {(['text', 'image', 'website', 'audio', 'transcription', 'onubad', 'golpo', 'podcast', 'generate_audio', 'database', 'quiz', 'history', 'favorites', 'contact'] as Mode[]).map(m => (
                <button key={m} onClick={() => handleModeChange(m)} className={`flex-grow capitalize text-center px-4 py-2 rounded-md transition-colors duration-300 ${mode === m ? 'bg-blue-600 font-semibold' : 'hover:bg-slate-600'}`} aria-pressed={mode === m}>{m.replace('onubad', 'Translation').replace(/_/g, ' ')}</button>
            ))}
          </div>

        {mode === 'text' && 
            <div className="relative" ref={textareaContainerRef}>
                <textarea 
                    value={text} 
                    onChange={handleTextChangeWithAutocomplete} 
                    onKeyDown={handleKeyDown}
                    placeholder="Enter an English sentence, a question, or other text here..."
                    className="w-full h-40 p-4 bg-slate-700 text-slate-200 rounded-lg border-2 border-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-300 resize-none" 
                    rows={5} 
                    aria-label="Text input for learning"
                />
                {(suggestions.length > 0 || isSuggestionsLoading) && (
                    <div className="absolute top-full left-0 right-0 bg-slate-600 border border-slate-500 rounded-b-lg z-10 max-h-60 overflow-y-auto shadow-lg">
                        {isSuggestionsLoading && !suggestions.length ? (<div className="p-3 text-slate-400 text-center flex items-center justify-center gap-2"><Spinner/><span>Loading...</span></div>) : (
                            <ul className="divide-y divide-slate-500">
                                {suggestions.map((s, i) => (
                                    <li key={i} 
                                        className="p-3 hover:bg-slate-500 cursor-pointer text-slate-200"
                                        onMouseDown={(e) => e.preventDefault()} // Prevents textarea blur before click
                                        onClick={() => handleSuggestionClick(s)}
                                    >
                                    {s}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        }
        
        {mode === 'onubad' && (
            <div className="space-y-4">
                <textarea value={text} onChange={handleTextChangeForOnubad} placeholder={`Enter text to translate to ${langConfig[language].name}...`} className="w-full h-24 p-4 bg-slate-700 text-slate-200 rounded-lg border-2 border-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-300 resize-none" rows={3} aria-label="Text input for translation"/>
                
                <div className="text-center text-slate-500 font-semibold">OR</div>

                <div className="space-y-4">
                    {/* Document Upload */}
                    <div className="w-full h-32 p-4 bg-slate-700 rounded-lg border-2 border-dashed border-slate-600 flex flex-col items-center justify-center text-center cursor-pointer hover:border-blue-500 transition-colors relative" onClick={() => !uploadedFile && onubadFileInputRef.current?.click()}>
                        {uploadedFile ? (
                            <div className="w-full h-full flex flex-col items-center justify-center">
                                {fileParseState.isLoading ? (
                                    <>
                                        <Spinner />
                                        <p className="mt-2 text-slate-400 text-sm">Parsing "{uploadedFile.name}"...</p>
                                    </>
                                ) : fileParseState.error ? (
                                    <div className="text-red-400 text-sm p-2">
                                        <p>Error: {fileParseState.error}</p>
                                        <button onClick={(e) => { e.stopPropagation(); handleClearFile(); }} className="mt-1 text-xs text-blue-400 hover:underline">Try another file</button>
                                    </div>
                                ) : (
                                    <>
                                        <p className="text-slate-200 px-8">Ready: <span className="font-semibold">{uploadedFile.name}</span></p>
                                        <button onClick={(e) => { e.stopPropagation(); handleClearFile(); }} className="absolute top-2 right-2 bg-black/50 rounded-full text-white hover:bg-black/80" title="Clear file"><XCircleIcon /></button>
                                    </>
                                )}
                            </div>
                        ) : (
                            <>
                                <input type="file" accept=".pdf,.docx,.epub" ref={onubadFileInputRef} onChange={handleFileChange} className="hidden" aria-label="File upload for translation"/>
                                <div className="text-slate-400">
                                    <SmallUploadIcon />
                                    <p className="mt-1">Upload Document</p>
                                    <p className="text-xs text-slate-500">(PDF, DOCX, EPUB)</p>
                                </div>
                            </>
                        )}
                    </div>
                    {/* Image Upload */}
                    <div className="w-full h-32 p-2 bg-slate-700 rounded-lg border-2 border-dashed border-slate-600 flex items-center justify-center text-center cursor-pointer hover:border-blue-500 transition-colors relative" onClick={() => !onubadImagePreview && onubadImageFileInputRef.current?.click()}>
                        {onubadImagePreview ? (
                            <>
                                <img src={onubadImagePreview} alt="Onubad preview" className="max-h-full rounded-md object-contain"/>
                                <button onClick={(e) => { e.stopPropagation(); handleClearOnubadImage(); }} className="absolute top-2 right-2 bg-black/50 rounded-full text-white hover:bg-black/80" title="Clear image"><XCircleIcon /></button>
                            </>
                        ) : (
                            <>
                                <input type="file" accept="image/*" ref={onubadImageFileInputRef} onChange={handleOnubadImageChange} className="hidden" aria-label="Image upload for translation"/>
                                <div className="text-slate-400">
                                    <SmallUploadIcon />
                                    <p className="mt-1">Upload Image</p>
                                    <p className="text-xs text-slate-500">(JPG, PNG, etc)</p>
                                </div>
                            </>
                        )}
                    </div>
                     {/* Google Doc URL Input */}
                    <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 space-y-2">
                        <div className="flex justify-between items-center">
                            <label htmlFor="gdoc-url" className="text-slate-200 font-semibold">Import from Google Docs</label>
                            <p className="text-xs text-slate-400">(Must be public)</p>
                        </div>
                        <div className="relative">
                             <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <svg className="w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M13.5,15V13H10.5V15H8.5V11H15.5V15H13.5M13,9V3.5L18.5,9H13Z" />
                                </svg>
                            </div>
                            <input 
                                id="gdoc-url"
                                type="url"
                                value={googleDocUrl}
                                onChange={handleGoogleDocUrlChange}
                                placeholder="Paste public Google Doc link here..."
                                className="w-full h-12 p-3 pl-10 bg-slate-600 text-slate-200 rounded-lg border-2 border-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                            />
                            {googleDocUrl && (
                                <button onClick={handleClearGoogleDoc} className="absolute inset-y-0 right-0 pr-3 flex items-center" title="Clear URL"><XCircleIcon /></button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        )}

        {mode === 'website' && (
            <div>
                 <input type="url" value={text} onChange={(e) => setText(e.target.value)} placeholder="Enter a website URL to analyze..." className="w-full h-14 p-4 bg-slate-700 text-slate-200 rounded-lg border-2 border-slate-600 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow duration-300" aria-label="Website URL input"/>
                 <p className="text-xs text-slate-500 mt-2 text-center px-4">
                    Note: Content is extracted by an AI. For complex pages, the full text may not be perfectly captured. Saved pages are for offline reading and analysis.
                </p>
            </div>
        )}
        
        {mode === 'image' && (
            <div className="w-full h-40 p-4 bg-slate-700 rounded-lg border-2 border-dashed border-slate-600 flex flex-col items-center justify-center text-center cursor-pointer hover:border-blue-500 transition-colors" onClick={() => imageFileInputRef.current?.click()}>
                <input type="file" accept="image/*" ref={imageFileInputRef} onChange={handleImageChange} className="hidden" aria-label="Image upload"/>
                {imagePreview ? (<img src={imagePreview} alt="Selected preview" className="max-h-full rounded-md object-contain"/>) : (<div className="text-slate-400"><UploadIcon /><p>Click to upload an image</p></div>)}
            </div>
        )}

        {mode === 'audio' && (
             <div className="w-full h-40 p-4 bg-slate-700 rounded-lg border-2 border-slate-600 flex flex-col items-center justify-center text-center space-y-3">
                {recordingStatus === 'idle' && (
                    <>
                        <p className="text-slate-300">Press the button to record your question.</p>
                        <button onClick={handleStartRecording} className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-blue-500 transition-colors">
                            <MicIcon />
                            <span>Start Recording</span>
                        </button>
                    </>
                )}
                {recordingStatus === 'recording' && (
                    <>
                        <div className="flex items-center gap-2 text-red-400 animate-pulse">
                            <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>
                            <p>Recording...</p>
                        </div>
                        <button onClick={handleStopRecording} className="flex items-center gap-2 bg-red-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-red-500 transition-colors">
                            <StopIcon />
                            <span>Stop Recording</span>
                        </button>
                    </>
                )}
                {recordingStatus === 'stopped' && audioUrl && (
                    <>
                        <p className="text-slate-300">Your recording is ready to be analyzed.</p>
                        <audio src={audioUrl} controls className="w-full max-w-sm rounded-lg"/>
                        <button onClick={handleStartRecording} className="text-blue-400 hover:text-blue-300 text-sm font-semibold">
                            Record Again
                        </button>
                    </>
                )}
            </div>
        )}

        {mode === 'transcription' && (
             <div className="w-full p-4 bg-slate-700 rounded-lg border-2 border-slate-600 flex flex-col items-center justify-center text-center space-y-3">
                {recordingStatus === 'idle' && (
                    <>
                        <p className="text-slate-300">Press the button to record audio for transcription.</p>
                        <button onClick={handleStartRecording} className="flex items-center gap-2 bg-blue-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-blue-500 transition-colors">
                            <MicIcon />
                            <span>Start Recording</span>
                        </button>
                    </>
                )}
                {recordingStatus === 'recording' && (
                    <>
                        <div className="flex items-center gap-2 text-red-400 animate-pulse">
                            <span className="relative flex h-3 w-3"><span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span><span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span></span>
                            <p>Recording... Press stop when finished.</p>
                        </div>
                        <button onClick={handleStopRecording} className="flex items-center gap-2 bg-red-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-red-500 transition-colors">
                            <StopIcon />
                            <span>Stop Recording</span>
                        </button>
                    </>
                )}
                {recordingStatus === 'stopped' && audioUrl && (
                    <div className="w-full flex flex-col items-center gap-4">
                        <p className="text-slate-300">Recording complete. You can now transcribe it.</p>
                        <audio src={audioUrl} controls className="w-full max-w-sm rounded-lg"/>
                        <div className="flex items-center gap-4">
                             <button onClick={handleStartRecording} className="text-blue-400 hover:text-blue-300 text-sm font-semibold">
                                Record Again
                            </button>
                            <button
                                onClick={handleTranscription}
                                disabled={!audioBase64 || isTranscribing || !isOnline}
                                title={!isOnline ? "You must be online to transcribe" : ""}
                                className="h-10 w-40 flex items-center justify-center bg-gradient-to-r from-teal-500 to-cyan-500 text-white font-bold py-2 px-4 rounded-lg shadow-lg hover:from-teal-600 hover:to-cyan-600 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isTranscribing ? <Spinner /> : 'Transcribe Audio'}
                            </button>
                        </div>
                    </div>
                )}
            </div>
        )}
        
        {mode === 'history' && renderHistory()}
        {mode === 'favorites' && renderFavorites()}
        {mode === 'golpo' && renderGolpo()}
        {mode === 'podcast' && renderPodcast()}
        {mode === 'database' && renderDatabase()}
        {mode === 'contact' && renderContact()}
        {mode === 'generate_audio' && renderGenerateAudio()}

        {mode === 'quiz' && (
             <div className="w-full h-40 p-4 bg-slate-700 rounded-lg border-2 border-slate-600 flex flex-col items-center justify-center text-center">
                <h3 className="text-lg font-semibold text-slate-200">Ready to test your knowledge?</h3>
                <p className="text-slate-400 mt-2">{!isOnline ? "You must be online to start a quiz." : sourceTextForQuiz ? "A quiz will be generated based on your last analyzed content." : "Analyze some content first to enable the quiz."}</p>
             </div>
        )}


          <div className="flex flex-col items-center gap-4">
            {getButtonText() && (
                 <button
                    onClick={handlePrimaryAction}
                    disabled={isPrimaryActionDisabled}
                    title={getPrimaryActionTitle()}
                    className="w-full h-12 flex items-center justify-center bg-gradient-to-r from-blue-500 to-teal-400 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:from-blue-600 hover:to-teal-500 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    {getButtonText()}
                </button>
            )}
          </div>
        </div>

        {error && (<div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg" role="alert"><strong className="font-bold">Error: </strong><span className="block sm:inline">{error}</span></div>)}
        
        {transcriptionResult && mode === 'transcription' && !isTranscribing && (
            <div className="space-y-6 mt-6 animate-fade-in">
                <div className="bg-slate-700/50 p-5 rounded-lg border border-slate-600">
                    <div className="flex justify-between items-center border-b-2 border-slate-600 pb-2 mb-3">
                        <h3 className="text-xl font-semibold text-slate-200">Transcription Result</h3>
                        <div className="flex items-center gap-3">
                            {isTtsEnabled && transcriptionText && (
                                <div className="flex items-center gap-1.5">
                                    <AudioControlButton
                                        id="transcription-result"
                                        activeAudio={activeAudio}
                                        onClick={() => handleToggleAudioPlayback('transcription-result', () => transcriptionText || '')}
                                    />
                                    <button
                                        onClick={() => handleToggleLoop('transcription-result')}
                                        className={`p-1 rounded-full transition-colors ${loopStates['transcription-result'] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                        title={loopStates['transcription-result'] ? 'Disable Loop' : 'Enable Loop'}
                                    >
                                        <RepeatIcon />
                                    </button>
                                    <button
                                        onClick={() => handleDownloadAudio('transcription-result', () => transcriptionText || '')}
                                        className="text-slate-400 hover:text-blue-400 transition-colors"
                                        disabled={isDownloading['transcription-result']}
                                        title="Download Audio"
                                    >
                                        {isDownloading['transcription-result'] ? <Spinner /> : <DownloadIcon />}
                                    </button>
                                </div>
                            )}
                            <CopyButton textToCopy={transcriptionText || ''} />
                        </div>
                    </div>
                    <div 
                        className="text-slate-300 mt-4 bg-slate-800/50 p-4 rounded-lg [&_p]:mb-2 [&_strong]:text-slate-100" 
                        dangerouslySetInnerHTML={{ __html: transcriptionResult }} 
                    />
                </div>
            </div>
        )}

        {(translatedText || bengaliSummary || (explanation && explanation.length > 0)) && (mode !== 'quiz' && mode !== 'transcription') && !isLoading && (
            <div className="space-y-6 mt-6 animate-fade-in">
                {translatedText && (
                     <div className="bg-slate-700/50 p-5 rounded-lg border border-slate-600">
                        <div className="flex justify-between items-center border-b-2 border-slate-600 pb-2 mb-3">
                             <h3 className="text-xl font-semibold text-slate-200">Translation</h3>
                            <div className="flex items-center gap-2">
                                {isTtsEnabled && 
                                    <div className="flex items-center gap-1.5">
                                        <AudioControlButton id="translation" activeAudio={activeAudio} onClick={() => handleToggleAudioPlayback('translation', () => translatedText || '')} />
                                        <button
                                            onClick={() => handleToggleLoop('translation')}
                                            className={`p-1 rounded-full transition-colors ${loopStates['translation'] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                            title={loopStates['translation'] ? 'Disable Loop' : 'Enable Loop'}
                                        >
                                            <RepeatIcon />
                                        </button>
                                        <button
                                            onClick={() => handleDownloadAudio('translation', () => translatedText || '')}
                                            className="text-slate-400 hover:text-blue-400 transition-colors"
                                            disabled={isDownloading['translation']}
                                            title="Download Audio"
                                        >
                                            {isDownloading['translation'] ? <Spinner /> : <DownloadIcon />}
                                        </button>
                                    </div>
                                }
                                <CopyButton textToCopy={translatedText || ''} />
                            </div>
                        </div>
                        <HighlightedText text={translatedText} highlightInfo={highlightInfo} id="translation" />
                    </div>
                )}
                {bengaliSummary && (
                    <div className="bg-slate-700/50 p-5 rounded-lg border border-slate-600">
                        <div className="flex justify-between items-center border-b-2 border-slate-600 pb-2 mb-3">
                            <h3 className="text-xl font-semibold text-slate-200">Summary</h3>
                             <div className="flex items-center gap-2">
                                {isTtsEnabled && 
                                    <div className="flex items-center gap-1.5">
                                        <AudioControlButton id="summary" activeAudio={activeAudio} onClick={() => handleToggleAudioPlayback('summary', () => bengaliSummary || '')} />
                                        <button
                                            onClick={() => handleToggleLoop('summary')}
                                            className={`p-1 rounded-full transition-colors ${loopStates['summary'] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                            title={loopStates['summary'] ? 'Disable Loop' : 'Enable Loop'}
                                        >
                                            <RepeatIcon />
                                        </button>
                                        <button
                                            onClick={() => handleDownloadAudio('summary', () => bengaliSummary || '')}
                                            className="text-slate-400 hover:text-blue-400 transition-colors"
                                            disabled={isDownloading['summary']}
                                            title="Download Audio"
                                        >
                                            {isDownloading['summary'] ? <Spinner /> : <DownloadIcon />}
                                        </button>
                                    </div>
                                }
                                <CopyButton textToCopy={bengaliSummary || ''} />
                             </div>
                        </div>
                        <HighlightedText text={bengaliSummary} highlightInfo={highlightInfo} id="summary" />
                    </div>
                )}
                {didYouKnowFacts && didYouKnowFacts.length > 0 && (
                    <div className="bg-slate-700/50 p-5 rounded-lg border border-slate-600">
                        <div className="flex justify-between items-center border-b-2 border-slate-600 pb-2 mb-3">
                            <h3 className="text-xl font-semibold text-slate-200">Did You Know?</h3>
                             <div className="flex items-center gap-2">
                                {isTtsEnabled && 
                                    <div className="flex items-center gap-1.5">
                                        <AudioControlButton id="didYouKnow" activeAudio={activeAudio} onClick={() => handleToggleAudioPlayback('didYouKnow', () => didYouKnowFacts.join('. ') || '')} />
                                        <button
                                            onClick={() => handleToggleLoop('didYouKnow')}
                                            className={`p-1 rounded-full transition-colors ${loopStates['didYouKnow'] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                            title={loopStates['didYouKnow'] ? 'Disable Loop' : 'Enable Loop'}
                                        >
                                            <RepeatIcon />
                                        </button>
                                        <button
                                            onClick={() => handleDownloadAudio('didYouKnow', () => didYouKnowFacts.join('. ') || '')}
                                            className="text-slate-400 hover:text-blue-400 transition-colors"
                                            disabled={isDownloading['didYouKnow']}
                                            title="Download Audio"
                                        >
                                            {isDownloading['didYouKnow'] ? <Spinner /> : <DownloadIcon />}
                                        </button>
                                    </div>
                                }
                                <CopyButton textToCopy={didYouKnowFacts.join('\n- ')} />
                             </div>
                        </div>
                        <ul className="list-disc list-inside space-y-2 text-slate-300">
                            {didYouKnowFacts.map((fact, index) => (
                                <li key={index} className="flex justify-between items-start gap-3">
                                    <span>{fact}</span>
                                     <button 
                                        onClick={() => handleToggleFavoriteFact(fact)} 
                                        className="text-slate-400 hover:text-yellow-400 transition-colors flex-shrink-0"
                                        title={isFactFavorite(fact) ? 'Remove from favorites' : 'Add to favorites'}
                                    >
                                        {isFactFavorite(fact) ? <StarFilledIcon /> : <StarIcon />}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                 {relatedSearches && relatedSearches.length > 0 && (
                    <div className="bg-slate-700/50 p-5 rounded-lg border border-slate-600">
                        <h3 className="text-xl font-semibold text-slate-200 border-b-2 border-slate-600 pb-2 mb-3">Related Searches</h3>
                        <div className="flex flex-wrap gap-3">
                            {relatedSearches.map((topic, index) => (
                                <button
                                    key={index}
                                    onClick={() => handleRelatedSearchClick(topic)}
                                    className="bg-slate-600 text-slate-200 px-4 py-2 rounded-lg hover:bg-slate-500 transition-colors"
                                >
                                    {topic}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
                {explanation && explanation.length > 0 && (
                    <div>
                         <h3 className="text-2xl font-semibold text-slate-200 border-b-2 border-slate-600 pb-2 mb-6">Word Analysis:</h3>
                         <div className="space-y-6">
                            {explanation.map((item, index) => (
                                <div key={index} className="bg-slate-700/50 p-5 rounded-lg border border-slate-600 space-y-4">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h4 className="text-2xl font-bold text-blue-400">{item.syllabifiedWord} <span className="text-lg font-normal text-slate-400">({item.syllabifiedPronunciation}) ({item.meaningInTargetLanguage})</span></h4>
                                        </div>
                                         <div className="flex items-center gap-3">
                                            <button 
                                                onClick={() => handleToggleFavorite(item.word)} 
                                                className="text-slate-400 hover:text-yellow-400 transition-colors"
                                                title={isFavorite(item.word) ? 'Remove from favorites' : 'Add to favorites'}
                                            >
                                                {isFavorite(item.word) ? <StarFilledIcon /> : <StarIcon />}
                                            </button>
                                         </div>
                                    </div>
                                     <div className="pt-2"><h5 className="font-semibold text-slate-100">Mnemonic:</h5><p className="text-slate-300 italic">"{item.mnemonic}"</p></div>
                                    <div>
                                        <div className="flex justify-between items-center mb-1">
                                            <h5 className="font-semibold text-slate-100">Detailed Explanation:</h5>
                                            <div className="flex items-center gap-2">
                                                {isTtsEnabled && 
                                                    <div className="flex items-center gap-1.5">
                                                        <AudioControlButton id={`word-${item.word}`} activeAudio={activeAudio} onClick={() => handleToggleAudioPlayback(`word-${item.word}`, () => item.detailedExplanation)} />
                                                        <button
                                                            onClick={() => handleToggleLoop(`word-${item.word}`)}
                                                            className={`p-1 rounded-full transition-colors ${loopStates[`word-${item.word}`] ? 'bg-blue-500/50 text-blue-300' : 'text-slate-400 hover:bg-slate-600'}`}
                                                            title={loopStates[`word-${item.word}`] ? 'Disable Loop' : 'Enable Loop'}
                                                        >
                                                            <RepeatIcon />
                                                        </button>
                                                         <button
                                                            onClick={() => handleDownloadAudio(`word-${item.word}`, () => item.detailedExplanation)}
                                                            className="text-slate-400 hover:text-blue-400 transition-colors"
                                                            disabled={isDownloading[`word-${item.word}`]}
                                                            title="Download Audio"
                                                        >
                                                            {isDownloading[`word-${item.word}`] ? <Spinner /> : <DownloadIcon />}
                                                        </button>
                                                    </div>
                                                }
                                                <CopyButton textToCopy={item.detailedExplanation} />
                                            </div>
                                        </div>
                                        <HighlightedText text={item.detailedExplanation} highlightInfo={highlightInfo} id={`word-${item.word}`} className="text-slate-300 leading-relaxed" />
                                    </div>
                                    <div><h5 className="font-semibold text-slate-100">Example:</h5><p className="text-slate-200 italic mt-1">"{item.englishExample}"</p><p className="text-slate-400 mt-1">"{item.exampleInTargetLanguage}"</p></div>
                                    {item.synonyms.length > 0 && (<div><h5 className="font-semibold text-slate-100">Synonyms:</h5><div className="flex flex-wrap gap-2 mt-2">{item.synonyms.map((syn, i) => (<button key={`syn-${i}`} onClick={() => handleWordClick(syn.english)} className="bg-sky-800/70 text-sky-200 px-3 py-1 rounded-full text-sm hover:bg-sky-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait" disabled={isDetailLoading}>{`${syn.english} (${syn.pronunciation})`}</button>))}</div></div>)}
                                    {item.antonyms.length > 0 && (<div><h5 className="font-semibold text-slate-100">Antonyms:</h5><div className="flex flex-wrap gap-2 mt-2">{item.antonyms.map((ant, i) => (<button key={`ant-${i}`} onClick={() => handleWordClick(ant.english)} className="bg-red-800/70 text-red-200 px-3 py-1 rounded-full text-sm hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait" disabled={isDetailLoading}>{`${ant.english} (${ant.pronunciation})`}</button>))}</div></div>)}
                                </div>
                            ))}
                         </div>
                    </div>
                )}
            </div>
        )}

        {explanation && explanation.length === 0 && (mode !== 'quiz') && !isLoading && (
            <div className="mt-6 p-4 bg-slate-700/50 rounded-lg text-center text-slate-400">
                {bengaliSummary ? (
                    <div className="bg-slate-700/50 p-5 rounded-lg border border-slate-600">
                        <h3 className="text-xl font-semibold text-slate-200 border-b-2 border-slate-600 pb-2 mb-3">Summary</h3>
                        <p className="text-slate-300 leading-relaxed">{bengaliSummary}</p>
                        <p className="mt-4 text-slate-400">No specific words were found for a detailed explanation.</p>
                    </div>
                ) : ("No specific words were found for a detailed explanation.")}
            </div>
        )}
    </>
  )};

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-blue-900">
        {selectionPopup.visible && (
            <SelectionPopup 
                ref={popupRef} 
                x={selectionPopup.x} 
                y={selectionPopup.y} 
                onExplain={handleExplainSelection} 
                onMakeStory={handleStoryFromSelection}
                onMakePodcast={handlePodcastFromSelection}
                onMakeVideo={handleVideoFromSelection}
            />
        )}
        {hoverPopup.visible && (
            <HoverPopup 
                x={hoverPopup.x}
                y={hoverPopup.y}
                text={hoverPopup.text}
                translation={hoverPopup.translation}
                isLoading={hoverPopup.isLoading}
                onExplain={handleExplainFromHover}
                onMouseEnter={cancelHidePopupTimer}
                onMouseLeave={startHidePopupTimer}
            />
        )}
        {(isDetailLoading || selectedWordDetail || detailError) && (
            <WordDetailModal 
                isLoading={isDetailLoading} 
                wordDetail={selectedWordDetail} 
                error={detailError} 
                onClose={handleCloseModal} 
                onWordClick={handleWordClick}
                onMakeVideo={handleMakeVideo}
                activeAudio={activeAudio}
                onToggleAudio={handleToggleAudioPlayback}
                isTtsEnabled={isTtsEnabled}
                isFavorite={!!selectedWordDetail && isFavorite(selectedWordDetail.word)}
                onToggleFavorite={handleToggleFavorite}
                highlightInfo={highlightInfo}
                loopStates={loopStates}
                onToggleLoop={handleToggleLoop}
                isDownloading={isDownloading}
                onDownloadAudio={handleDownloadAudio}
                language={language}
            />
        )}
        {(storyState.isLoading || storyState.content || storyState.error) && (
            <StoryModal
                isLoading={storyState.isLoading}
                story={storyState.content}
                error={storyState.error}
                onClose={handleCloseStoryModal}
                activeAudio={activeAudio}
                onToggleAudio={handleToggleAudioPlayback}
                isTtsEnabled={isTtsEnabled}
                isFavorite={isStoryFavorite(storyState.content)}
                onToggleFavorite={handleToggleFavoriteStory}
                highlightInfo={highlightInfo}
                loopStates={loopStates}
                onToggleLoop={handleToggleLoop}
                isDownloading={isDownloading}
                onDownloadAudio={handleDownloadAudio}
            />
        )}
         {(podcastState.isLoading || podcastState.content || podcastState.error) && (
            <PodcastModal
                isLoading={podcastState.isLoading}
                podcast={podcastState.content}
                error={podcastState.error}
                onClose={handleClosePodcastModal}
                activeAudio={activeAudio}
                onToggleAudio={handleToggleAudioPlayback}
                isTtsEnabled={isTtsEnabled}
                isFavorite={isPodcastFavorite(podcastState.content)}
                onToggleFavorite={handleToggleFavoritePodcast}
                highlightInfo={highlightInfo}
                loopStates={loopStates}
                onToggleLoop={handleToggleLoop}
                isDownloading={isDownloading}
                onDownloadAudio={handleDownloadAudio}
            />
        )}
        {viewedPage && (
            <PageViewerModal 
                page={viewedPage}
                onClose={() => setViewedPage(null)}
            />
        )}
        {viewedBengaliPage && (
            <BengaliPageViewerModal
                page={viewedBengaliPage}
                onClose={() => setViewedBengaliPage(null)}
                isTtsEnabled={isTtsEnabled}
                activeAudio={activeAudio}
                onToggleAudio={handleToggleAudioPlayback}
                highlightInfo={highlightInfo}
                loopStates={loopStates}
                onToggleLoop={handleToggleLoop}
                isDownloading={isDownloading}
                onDownloadAudio={handleDownloadAudio}
            />
        )}
        {videoGenState.status !== 'idle' && (
            <VideoGenerationModal
                state={videoGenState}
                onClose={() => setVideoGenState({ status: 'idle', topic: '' })}
                onSelectKey={handleOpenSelectKey}
            />
        )}
        
        <div className="w-full max-w-3xl bg-slate-800 rounded-2xl shadow-2xl p-8 space-y-6 transform transition-all hover:scale-[1.01]">
            {quizState === 'active' || quizState === 'finished' ? renderQuiz() : renderMainInterface()}
        </div>
    </div>
  );
};

export default App;