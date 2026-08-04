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
    return 'text-cyan-300 drop-shadow-[0_0_18px_rgba(103,232,249,0.45)]';
  }

  if (value === 'O') {
    return 'text-fuchsia-300 drop-shadow-[0_0_18px_rgba(240,171,252,0.45)]';
  }

  return 'text-slate-600';
}

function getCellClass(value: Player | null, isDisabled: boolean): string {
  const colorClass = getPlayerColorClass(value);
  const interactionClass = isDisabled ? 'cursor-not-allowed' : 'hover:scale-105 active:scale-95';
  const borderClass = value ? 'border-white/20 bg-slate-900/80' : 'border-white/15 bg-white/10 hover:border-cyan-300/70 hover:bg-cyan-300/10';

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
      className: 'font-medium text-emerald-200',
    };
  }

  if (game.isDraw) {
    return {
      label: 'Draw',
      className: 'text-slate-200',
    };
  }

  return {
    label: 'In progress',
    className: 'text-slate-300',
  };
}

function RecentGameCard({ game, onRestoreGame }: RecentGameCardProps) {
  const result = getHistoryResultLabel(game);
  const createdAtLabel = new Date(game.createdAt).toLocaleString();

  return (
    <button
      type="button"
      onClick={() => onRestoreGame(game)}
      className="w-full text-left rounded-2xl border border-white/10 bg-white/10 p-3 sm:p-4 text-slate-100 shadow-md backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white/15 hover:shadow-lg focus:outline-none focus-visible:ring focus:ring-2 focus:ring-cyan-300"
      aria-label={getRestoreGameAriaLabel(game, createdAtLabel, result.label)}
    >
      <span className="flex items-center justify-between mb-2">
        <span className="text-sm text-slate-300">
          {createdAtLabel}
        </span>
        <span className="rounded-full bg-white/10 px-2 py-1 text-sm font-medium text-cyan-100">
          {game.gridSize}x{game.gridSize}
        </span>
      </span>
      <span className="block text-center">
        <span className={result.className}>{result.label}</span>
        <span className="block mt-1 text-xs text-slate-300" aria-label="Move count">
          {game.moves.length} moves
        </span>
      </span>
    </button>
  );
}

function RecentGamesList({ recentGames, onRestoreGame }: RecentGamesListProps) {
  if (recentGames.length === 0) {
    return (
      <p className="rounded-2xl border border-white/10 bg-white/10 p-3 sm:p-4 text-center text-slate-300 shadow-md backdrop-blur">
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
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-sky-900 flex flex-col text-white">
      <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full">
        <section className="overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 p-4 shadow-2xl shadow-sky-950/40 backdrop-blur sm:p-6 lg:p-8">
          <header className="text-center mb-6 sm:mb-8">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.35em] text-cyan-200">
              AGE-16 quick play
            </p>
            <h1 className="text-4xl font-black tracking-tight text-white sm:text-6xl">
              Tic-Tac-Toe
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-200 sm:text-base">
              A polished responsive board with quick controls, readable turns, and saved match history.
            </p>
          </header>

          <div className="mb-6 grid gap-3 rounded-3xl border border-white/10 bg-slate-950/60 p-4 shadow-inner shadow-black/30 sm:grid-cols-3">
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-200">Status</p>
              <p className="mt-2 text-2xl font-bold text-white" role="status" aria-live="polite">
                {statusMessage}
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-200">Next up</p>
              <p className="mt-2 text-2xl font-bold text-white">{state.isCompleted ? 'Game over' : state.currentPlayer}</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-200">Board</p>
              <p className="mt-2 text-2xl font-bold text-white">{game.gridSize} × {game.gridSize}</p>
              <p className="mt-1 text-sm text-slate-300">
                {getQuickPlayInstructions(game.gridSize)}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
            <button
              onClick={resetGame}
              className="rounded-2xl bg-cyan-300 px-6 py-3 font-bold text-slate-950 shadow-lg shadow-cyan-950/30 transition-all hover:-translate-y-0.5 hover:bg-cyan-200 focus:outline-none focus-visible:ring focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              New Game
            </button>
            <button
              onClick={toggleGridSize}
              className="rounded-2xl border border-emerald-300/40 bg-emerald-400/20 px-6 py-3 font-bold text-emerald-50 transition-all hover:-translate-y-0.5 hover:bg-emerald-400/30 focus:outline-none focus-visible:ring focus-visible:ring-emerald-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              {game.gridSize === DEFAULT_GRID_SIZE ? 'Switch to 4x4' : 'Switch to 3x3'}
            </button>
            <label className="flex cursor-pointer items-center justify-center gap-3 rounded-2xl border border-fuchsia-300/40 bg-fuchsia-400/20 px-4 py-3 font-bold text-fuchsia-50 transition-all hover:-translate-y-0.5 hover:bg-fuchsia-400/30 focus-within:ring focus-within:ring-fuchsia-200 focus-within:ring-offset-2 focus-within:ring-offset-slate-950">
              <input
                type="checkbox"
                checked={isAIModeEnabled}
                onChange={(event) => setIsAIModeEnabled(event.target.checked)}
                className="h-5 w-5 rounded border-white/40 bg-slate-950 text-fuchsia-400 focus-visible:ring focus-visible:ring-fuchsia-200"
              />
              {AI_MODE_LABEL}
            </label>
          </div>

          <div className="flex justify-center">
            <div className="rounded-[1.75rem] border border-white/10 bg-slate-950/70 p-4 shadow-2xl shadow-black/30 sm:p-6">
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
                      className={`aspect-square w-full max-w-[80px] sm:max-w-[100px] mx-auto flex items-center justify-center text-3xl sm:text-5xl font-black rounded-2xl shadow-lg shadow-black/20 transition-all duration-200 focus:outline-none focus-visible:ring focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${getCellClass(value, isCellDisabled)}`}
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
              className="rounded-full px-4 py-2 font-semibold text-cyan-100 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring focus-visible:ring-cyan-200 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
              aria-expanded={showGameHistory}
              aria-controls={COMPLETED_GAMES_HISTORY_ID}
            >
              {gameHistoryToggleLabel}
            </button>
          </div>

          {showGameHistory && (
            <div id={COMPLETED_GAMES_HISTORY_ID} className="mt-4 sm:mt-6">
              <h2 className="mb-3 text-lg font-semibold text-white">{RECENT_COMPLETED_GAMES_HEADING}</h2>
              <div className="grid gap-3 max-w-2xl mx-auto">
                <RecentGamesList recentGames={recentGames} onRestoreGame={restoreSavedGame} />
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
