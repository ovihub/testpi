import type { Game } from './types';

const STORAGE_KEY = 'tic-tac-toe-games';
const MAX_HISTORY = 5;

export function loadGameHistory(): Game[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const storedHistory = localStorage.getItem(STORAGE_KEY);
    if (!storedHistory) return [];

    const parsedHistory = JSON.parse(storedHistory);

    if (!Array.isArray(parsedHistory)) {
      return [];
    }

    return parsedHistory;
  } catch {
    return [];
  }
}

export function saveGameToHistory(game: Game): Game[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const savedGames = loadGameHistory();

    if (!game.isCompleted) {
      return savedGames;
    }

    const historyWithoutCurrentGame = savedGames.filter(savedGame => savedGame.id !== game.id);
    const updatedHistory = [...historyWithoutCurrentGame, game].slice(-MAX_HISTORY);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
    return updatedHistory;
  } catch {
    return [];
  }
}

export function clearGameHistory(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}