import type { Game } from './types';

const STORAGE_KEY = 'tic-tac-toe-games';
const MAX_HISTORY = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isPlayer(value: unknown): value is Game['winner'] {
  return value === 'X' || value === 'O' || value === null;
}

function isGridSize(value: unknown): value is Game['gridSize'] {
  return value === 3 || value === 4;
}

function isMove(value: unknown, gridSize: Game['gridSize']): boolean {
  if (!isRecord(value)) {
    return false;
  }

  const { row, col, player } = value;

  if (
    typeof row !== 'number' ||
    typeof col !== 'number' ||
    !Number.isInteger(row) ||
    !Number.isInteger(col)
  ) {
    return false;
  }

  return (
    row >= 0 &&
    row < gridSize &&
    col >= 0 &&
    col < gridSize &&
    (player === 'X' || player === 'O')
  );
}

function isGame(value: unknown): value is Game {
  if (!isRecord(value) || !isGridSize(value.gridSize) || !Array.isArray(value.moves)) {
    return false;
  }

  const gridSize = value.gridSize;

  return (
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    isPlayer(value.winner) &&
    typeof value.isDraw === 'boolean' &&
    typeof value.isCompleted === 'boolean' &&
    value.moves.every(move => isMove(move, gridSize))
  );
}

export function loadGameHistory(): Game[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const storedHistory = localStorage.getItem(STORAGE_KEY);
    if (!storedHistory) return [];

    const parsedHistory = JSON.parse(storedHistory);

    if (!Array.isArray(parsedHistory)) {
      return [];
    }

    return parsedHistory.filter(isGame);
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