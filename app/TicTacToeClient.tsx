'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createGridFromMoves,
  getGameState,
  getRandomMoveForPlayer,
  initializeGame,
  makeMove,
  makePlayerMove,
} from '@/lib/game';
import type { Game, GameState, GridSize, Player } from '@/lib/types';
import { loadGameHistory, saveGameToHistory } from '@/lib/utils';

const DEFAULT_GRID_SIZE = 3;
const ALTERNATE_GRID_SIZE = 4;
const AI_MOVE_DELAY_MS = 300;
const AI_MODE_LABEL = 'AI Mode (play X vs random O)';
const VIEW_COMPLETED_GAMES_LABEL = 'View Completed Games';
const HIDE_COMPLETED_GAMES_LABEL = 'Hide Completed Games';
const RECENT_COMPLETED_GAMES_HEADING = 'Recent Completed Games';
const COMPLETED_GAMES_HISTORY_ID = 'completed-games-history';

type HistoryResultLabel = {
  label: string;
  className: string;
};

type RecentGameCardProps = {
  game: Game;
  onRestoreGame: (game: Game) => void;
};

type RecentGamesListProps = {
  recentGames: Game[];
  onRestoreGame: (game: Game) => void;
};

const EMPTY_GAME_HISTORY_MESSAGE = 'No completed games yet. Finish a match to save it here.';

function getQuickPlayInstructions(gridSize: GridSize): string {
  return `Get ${gridSize} in a row to win. X always starts.`;
}

function getStatusMessage(state: GameState, isWaitingForAI: boolean): string {
  if (state.isCompleted && state.winner) {
    return `${state.winner} wins!`;
  }

  if (state.isDraw) {
    return "It's a draw!";
  }

  if (isWaitingForAI) {
    return 'AI is choosing a move…';
  }

  return `Current turn: ${state.currentPlayer}`;
}

function getPlayerColorClass(value: Player | null): string {
  if (value === 'X') {
    return 'text-blue-600';
  }

  if (value === 'O') {
    return 'text-red-600';
  }

  return 'text-gray-300';
}

function getCellClass(value: Player | null, isDisabled: boolean): string {
  const colorClass = getPlayerColorClass(value);
  const interactionClass = isDisabled ? 'cursor-not-allowed' : 'hover:scale-105 active:scale-95';
  const borderClass = value ? 'border-gray-300' : 'border-gray-200 hover:border-blue-300';

  return `${colorClass} ${interactionClass} border-2 ${borderClass}`;
}

function getBoardAriaLabel(gridSize: GridSize): string {
  return `${gridSize} by ${gridSize} tic-tac-toe board`;
}

function getCellAriaLabel(row: number, col: number, value: Player | null): string {
  const cellValue = value ?? 'empty';

  return `Row ${row + 1}, column ${col + 1}, ${cellValue}`;
}

function getRestoreGameAriaLabel(game: Game, createdAtLabel: string, resultLabel: string): string {
  return `Restore saved board from ${createdAtLabel}: ${resultLabel}, ${game.gridSize} by ${game.gridSize}, ${game.moves.length} moves`;
}

function getHistoryResultLabel(game: Game): HistoryResultLabel {
  if (game.isCompleted && game.winner) {
    return {
      label: `${game.winner} won`,
      className: 'text-green-600 font-medium',
    };
  }

  if (game.isDraw) {
    return {
      label: 'Draw',
      className: 'text-gray-600',
    };
  }

  return {
    label: 'In progress',
    className: 'text-gray-500',
  };
}

function RecentGameCard({ game, onRestoreGame }: RecentGameCardProps) {
  const result = getHistoryResultLabel(game);
  const createdAtLabel = new Date(game.createdAt).toLocaleString();

  return (
    <button
      type="button"
      onClick={() => onRestoreGame(game)}
      className="w-full text-left bg-white rounded-lg p-3 sm:p-4 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
      aria-label={getRestoreGameAriaLabel(game, createdAtLabel, result.label)}
    >
      <span className="flex items-center justify-between mb-2">
        <span className="text-sm text-gray-500">
          {createdAtLabel}
        </span>
        <span className="text-sm font-medium text-gray-600">
          {game.gridSize}x{game.gridSize}
        </span>
      </span>
      <span className="block text-center">
        <span className={result.className}>{result.label}</span>
        <span className="block mt-1 text-xs text-gray-500" aria-label="Move count">
          {game.moves.length} moves
        </span>
      </span>
    </button>
  );
}

function RecentGamesList({ recentGames, onRestoreGame }: RecentGamesListProps) {
  if (recentGames.length === 0) {
    return (
      <p className="bg-white rounded-lg p-3 sm:p-4 shadow-md text-center text-gray-500">
        {EMPTY_GAME_HISTORY_MESSAGE}
      </p>
    );
  }

  return recentGames.map((game) => (
    <RecentGameCard key={game.id} game={game} onRestoreGame={onRestoreGame} />
  ));
}

export default function TicTacToeClient() {
  const [game, setGame] = useState<Game>(() => initializeGame(DEFAULT_GRID_SIZE));
  const [showGameHistory, setShowGameHistory] = useState(false);
  const [gameHistory, setGameHistory] = useState<Game[]>([]);
  const [isAIModeEnabled, setIsAIModeEnabled] = useState(false);

  useEffect(() => {
    setGameHistory(loadGameHistory());
  }, []);

  const state = getGameState(game);
  const isWaitingForAI = isAIModeEnabled && state.currentPlayer === 'O' && !state.isCompleted;

  const applyMoveResult = useCallback((nextGame: Game | null, currentGame: Game) => {
    if (nextGame === null) {
      return currentGame;
    }

    if (nextGame.isCompleted) {
      setGameHistory(saveGameToHistory(nextGame));
    }

    return nextGame;
  }, []);

  const handleCellClick = useCallback((row: number, col: number) => {
    setGame(currentGame => {
      const nextGame = isAIModeEnabled
        ? makePlayerMove(currentGame, row, col, 'X')
        : makeMove(currentGame, row, col);

      return applyMoveResult(nextGame, currentGame);
    });
  }, [applyMoveResult, isAIModeEnabled]);

  const handleAIMove = useCallback((row: number, col: number) => {
    setGame(currentGame => {
      const nextGame = makePlayerMove(currentGame, row, col, 'O');
      return applyMoveResult(nextGame, currentGame);
    });
  }, [applyMoveResult]);

  useEffect(() => {
    if (!isWaitingForAI) {
      return;
    }

    const timer = setTimeout(() => {
      const aiMove = getRandomMoveForPlayer(game, 'O');

      if (aiMove) {
        handleAIMove(aiMove.row, aiMove.col);
      }
    }, AI_MOVE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [game, handleAIMove, isWaitingForAI]);

  const resetGame = () => {
    setGame(previousGame => initializeGame(previousGame.gridSize));
  };

  const toggleGridSize = () => {
    const nextGridSize = game.gridSize === DEFAULT_GRID_SIZE
      ? ALTERNATE_GRID_SIZE
      : DEFAULT_GRID_SIZE;

    setGame(initializeGame(nextGridSize));
  };

  const restoreSavedGame = (savedGame: Game) => {
    setGame(savedGame);
    setShowGameHistory(false);
  };

  const statusMessage = getStatusMessage(state, isWaitingForAI);
  const moveGrid = useMemo(
    () => createGridFromMoves(game.moves, game.gridSize),
    [game.moves, game.gridSize]
  );
  const boardCells = useMemo(() => (
    moveGrid.flatMap((rowValues, row) => (
      rowValues.map((value, col) => ({ row, col, value }))
    ))
  ), [moveGrid]);
  const recentGames = useMemo(() => gameHistory.slice().reverse(), [gameHistory]);
  const gameHistoryToggleLabel = showGameHistory
    ? HIDE_COMPLETED_GAMES_LABEL
    : `${VIEW_COMPLETED_GAMES_LABEL} (${gameHistory.length})`;

  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col">
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full">
        <header className="text-center mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-2">
            Tic-Tac-Toe
          </h1>
          <p className="text-gray-600" role="status" aria-live="polite">
            {statusMessage}
          </p>
          <p className="mt-2 text-sm text-gray-500">
            {getQuickPlayInstructions(game.gridSize)}
          </p>
        </header>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
          <button
            onClick={resetGame}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            New Game
          </button>
          <button
            onClick={toggleGridSize}
            className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            {game.gridSize === DEFAULT_GRID_SIZE ? 'Switch to 4x4' : 'Switch to 3x3'}
          </button>
          <label className="flex items-center gap-2 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={isAIModeEnabled}
              onChange={(event) => setIsAIModeEnabled(event.target.checked)}
              className="w-4 h-4"
            />
            {AI_MODE_LABEL}
          </label>
        </div>

        <div className="flex justify-center">
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <div
              className="grid gap-2 sm:gap-3"
              role="group"
              aria-label={getBoardAriaLabel(game.gridSize)}
              style={{
                gridTemplateColumns: `repeat(${game.gridSize}, minmax(60px, 1fr))`,
              }}
            >
              {boardCells.map(({ row, col, value }) => {
                const isCellDisabled = state.isCompleted || isWaitingForAI || !!value;

                return (
                  <button
                    key={`${row}-${col}`}
                    onClick={() => handleCellClick(row, col)}
                    disabled={isCellDisabled}
                    aria-label={getCellAriaLabel(row, col, value)}
                    className={`aspect-square w-full max-w-[80px] sm:max-w-[100px] mx-auto flex items-center justify-center text-3xl sm:text-4xl font-bold rounded-lg transition-all duration-200 ${getCellClass(value, isCellDisabled)}`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 text-center">
          <button
            onClick={() => setShowGameHistory(prevShowGameHistory => !prevShowGameHistory)}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            aria-expanded={showGameHistory}
            aria-controls={COMPLETED_GAMES_HISTORY_ID}
          >
            {gameHistoryToggleLabel}
          </button>
        </div>

        {showGameHistory && (
          <div id={COMPLETED_GAMES_HISTORY_ID} className="mt-4 sm:mt-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-3">{RECENT_COMPLETED_GAMES_HEADING}</h2>
            <div className="grid gap-3 max-w-2xl mx-auto">
              <RecentGamesList recentGames={recentGames} onRestoreGame={restoreSavedGame} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
