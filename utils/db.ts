import { type WordExplanation, type SavedPage } from '../types';

const DB_NAME = 'EnglishLearnerDB';
const DB_VERSION = 3; // Incremented version for schema change
const WORD_STORE_NAME = 'wordExplanations';
const AUDIO_STORE_NAME = 'audioCache';
const PAGE_STORE_NAME = 'savedPages';

let db: IDBDatabase;

export const initDB = (): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    if (db) {
        return resolve(true);
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('IndexedDB error:', request.error);
      reject(false);
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(true);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(WORD_STORE_NAME)) {
        db.createObjectStore(WORD_STORE_NAME, { keyPath: 'word' });
      }
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME);
      }
      if (!db.objectStoreNames.contains(PAGE_STORE_NAME)) {
        const pageStore = db.createObjectStore(PAGE_STORE_NAME, { keyPath: 'url' });
        pageStore.createIndex('savedAt', 'savedAt', { unique: false });
      }
    };
  });
};

export const saveWord = (wordData: WordExplanation): Promise<void> => {
  return new Promise((resolve, reject) => {
    if (!db) {
      console.error('DB not initialized.');
      return reject('DB not initialized.');
    }
    const transaction = db.transaction([WORD_STORE_NAME], 'readwrite');
    const store = transaction.objectStore(WORD_STORE_NAME);
    const request = store.put(wordData);

    request.onsuccess = () => {
      resolve();
    };

    request.onerror = () => {
      console.error('Error saving word:', request.error);
      reject(request.error);
    };
  });
};

export const getWord = (word: string): Promise<WordExplanation | undefined> => {
  return new Promise((resolve, reject) => {
    if (!db) {
      console.error('DB not initialized.');
      return reject('DB not initialized.');
    }
    const transaction = db.transaction([WORD_STORE_NAME], 'readonly');
    const store = transaction.objectStore(WORD_STORE_NAME);
    const request = store.get(word);

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onerror = () => {
      console.error('Error fetching word:', request.error);
      reject(request.error);
    };
  });
};

export const saveAudio = (id: string, audioBlob: Blob): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB not initialized.');
        }
        const transaction = db.transaction([AUDIO_STORE_NAME], 'readwrite');
        const store = transaction.objectStore(AUDIO_STORE_NAME);
        const request = store.put(audioBlob, id);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Error saving audio:', request.error);
            reject(request.error);
        };
    });
};

export const getAudio = (id: string): Promise<Blob | undefined> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB not initialized.');
        }
        const transaction = db.transaction([AUDIO_STORE_NAME], 'readonly');
        const store = transaction.objectStore(AUDIO_STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
            console.error('Error fetching audio:', request.error);
            reject(request.error);
        };
    });
};

export const savePage = (pageData: SavedPage): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB not initialized.');
        }
        const transaction = db.transaction([PAGE_STORE_NAME], 'readwrite');
        const store = transaction.objectStore(PAGE_STORE_NAME);
        const request = store.put(pageData);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Error saving page:', request.error);
            reject(request.error);
        };
    });
};

export const getAllPages = (): Promise<SavedPage[]> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB not initialized.');
        }
        const transaction = db.transaction([PAGE_STORE_NAME], 'readonly');
        const store = transaction.objectStore(PAGE_STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
            // Sort by savedAt date, newest first
            const sortedPages = request.result.sort((a, b) => b.savedAt.getTime() - a.savedAt.getTime());
            resolve(sortedPages);
        };
        request.onerror = () => {
            console.error('Error fetching all pages:', request.error);
            reject(request.error);
        };
    });
};


export const deletePage = (url: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        if (!db) {
            return reject('DB not initialized.');
        }
        const transaction = db.transaction([PAGE_STORE_NAME], 'readwrite');
        const store = transaction.objectStore(PAGE_STORE_NAME);
        const request = store.delete(url);

        request.onsuccess = () => resolve();
        request.onerror = () => {
            console.error('Error deleting page:', request.error);
            reject(request.error);
        };
    });
};
