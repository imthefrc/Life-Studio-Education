
export interface PairedWordSummary {
  english: string;
  pronunciation: string; // Pronunciation in the target language script
}

export interface PairedWordDetail {
  english: string;
  meaningInTargetLanguage: string;
  pronunciation: string; // Pronunciation in the target language script
}

export interface SummaryWordExplanation {
  word: string;
  syllabifiedWord: string;
  pronunciation: string; // Pronunciation in the target language script
  syllabifiedPronunciation: string; // Syllabified pronunciation in the target language script
  meaningInTargetLanguage: string;
  detailedExplanation: string; // Explanation in the target language
  englishExample: string;
  exampleInTargetLanguage: string;
  synonyms: PairedWordSummary[];
  antonyms: PairedWordSummary[];
  mnemonic: string; // Mnemonic in the target language
}

export interface WordExplanation {
  word: string;
  syllabifiedWord: string;
  pronunciation: string;
  syllabifiedPronunciation: string;
  meaningInTargetLanguage: string;
  detailedExplanation: string;
  englishExample: string;
  exampleInTargetLanguage: string;
  synonyms: PairedWordDetail[];
  antonyms: PairedWordDetail[];
  mnemonic: string;
}

export interface QuizQuestion {
  questionText: string;
  options: string[];
  correctAnswer: string;
  pronunciation: string; // Pronunciation of the correct answer in target script
  type: string;
  hint: string;
  meaningInTargetLanguage: string;
  mnemonic: string;
  explanation: string;
}


export interface SavedPage {
  url: string;
  title: string;
  content: string;
  bengaliContent: string;
  savedAt: Date;
  reviewPoints?: string[];
}

export interface FavoritePodcast {
  id: string; // e.g., 'podcast-The-Moon'
  title: string;
  topic: string;
  script: string;
}

export interface VoiceOption {
  name: string;
  value: string;
}

export interface VideoGenState {
  status: 'idle' | 'key_needed' | 'generating' | 'success' | 'error';
  topic: string;
  progressMessage?: string;
  videoUri?: string;
  error?: string;
}