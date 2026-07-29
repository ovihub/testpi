import { checkWinner, createEmptyGrid, getGameState } from './game';
import type { CellValue, Game, GridSize, Move, Player } from './types';

const STORAGE_KEY = 'tic-tac-toe-games';
const MAX_HISTORY = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isMovePlayer(value: unknown): value is Player {
  return value === 'X' || value === 'O';
}

function isWinner(value: unknown): value is Game['winner'] {
  return value === null || isMovePlayer(value);
}

function isGridSize(value: unknown): value is GridSize {
  return value === 3 || value === 4;
}

function isBoardIndex(value: unknown, gridSize: GridSize): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < gridSize;
}

function isMove(value: unknown, gridSize: GridSize): value is Move {
  if (!isRecord(value)) {
    return false;
  }

  const { row, col, player } = value;

  return isBoardIndex(row, gridSize) && isBoardIndex(col, gridSize) && isMovePlayer(player);
}

function getExpectedMovePlayer(moveIndex: number): Player {
  return moveIndex % 2 === 0 ? 'X' : 'O';
}

function isFullGrid(grid: CellValue[][]): boolean {
  return grid.every(row => row.every(cell => cell !== null));
}

function isCompletedGrid(grid: CellValue[][], gridSize: GridSize): boolean {
  return checkWinner(grid, gridSize) !== null || isFullGrid(grid);
}

function hasValidMoves(value: unknown, gridSize: GridSize): value is Move[] {
  if (!Array.isArray(value)) {
    return false;
  }

  const occupiedCells = new Set<number>();
  const grid = createEmptyGrid(gridSize);

  for (const [moveIndex, move] of value.entries()) {
    if (!isMove(move, gridSize)) {
      return false;
    }

    const expectedPlayer = getExpectedMovePlayer(moveIndex);
    if (move.player !== expectedPlayer) {
      return false;
    }

    const cellIndex = move.row * gridSize + move.col;

    if (occupiedCells.has(cellIndex)) {
      return false;
    }

    occupiedCells.add(cellIndex);
    grid[move.row][move.col] = move.player;

    if (moveIndex < value.length - 1 && isCompletedGrid(grid, gridSize)) {
      return false;
    }
  }

  return true;
}

function isGame(value: unknown): value is Game {
  if (!isRecord(value) || !isGridSize(value.gridSize)) {
    return false;
  }

  const gridSize = value.gridSize;

  return (
    typeof value.id === 'string' &&
    typeof value.createdAt === 'string' &&
    isWinner(value.winner) &&
    typeof value.isDraw === 'boolean' &&
    typeof value.isCompleted === 'boolean' &&
    hasValidMoves(value.moves, gridSize)
  );
}

function limitGameHistory(history: Game[]): Game[] {
  return history.slice(-MAX_HISTORY);
}

function withCurrentGameResult(game: Game): Game {
  const { winner, isDraw, isCompleted } = getGameState(game);

  return {
    ...game,
    winner,
    isDraw,
    isCompleted,
  };
}

function isCompletedGame(game: Game): boolean {
  return game.isCompleted;
}

function getCompletedGameHistory(history: unknown[]): Game[] {
  const completedGames = history.filter(isGame).map(withCurrentGameResult).filter(isCompletedGame);

  return limitGameHistory(completedGames);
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

    return getCompletedGameHistory(parsedHistory);
  } catch {
    return [];
  }
}

export function saveGameToHistory(game: Game): Game[] {
  if (typeof window === 'undefined') return [];

  const existingHistory = loadGameHistory();

  try {
    const gameWithCurrentResult = withCurrentGameResult(game);

    if (!gameWithCurrentResult.isCompleted) {
      return existingHistory;
    }

    const historyWithoutCurrentGame = existingHistory.filter(
      savedGame => savedGame.id !== gameWithCurrentResult.id
    );
    const updatedHistory = limitGameHistory([...historyWithoutCurrentGame, gameWithCurrentResult]);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
    return updatedHistory;
  } catch {
    return existingHistory;
  }
}

export function clearGameHistory(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}