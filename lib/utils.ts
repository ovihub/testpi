import type { Game } from './types';

const STORAGE_KEY = 'tic-tac-toe-games';
const MAX_HISTORY = 5;

function isGameHistory(value: unknown): value is Game[] {
  return Array.isArray(value);
}

export function loadGameHistory(): Game[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const parsedHistory: unknown = JSON.parse(stored);
    return isGameHistory(parsedHistory) ? parsedHistory : [];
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