import type { Game } from './types';

const STORAGE_KEY = 'tic-tac-toe-games';
const MAX_HISTORY = 5;

export function loadGameHistory(): Game[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];
    return JSON.parse(stored);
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

    const savedGamesWithoutCurrentGame = savedGames.filter(savedGame => savedGame.id !== game.id);
    const updatedHistory = [...savedGamesWithoutCurrentGame, game].slice(-MAX_HISTORY);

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