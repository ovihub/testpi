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
import type { Game, GameState, Player } from '@/lib/types';
import { loadGameHistory, saveGameToHistory } from '@/lib/utils';

function getStatusMessage(state: GameState): string {
  if (state.isCompleted && state.winner) {
    return `${state.winner} wins!`;
  }

  if (state.isDraw) {
    return "It's a draw!";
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

function getCellClass(value: Player | null, isCompleted: boolean): string {
  const colorClass = getPlayerColorClass(value);
  const interactionClass = isCompleted ? 'cursor-not-allowed' : 'hover:scale-105 active:scale-95';
  const borderClass = value ? 'border-gray-300' : 'border-gray-200 hover:border-blue-300';

  return `${colorClass} ${interactionClass} border-2 ${borderClass}`;
}

function getHistoryResultLabel(game: Game): { label: string; className: string } {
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

export default function TicTacToe() {
  const [game, setGame] = useState<Game>(() => initializeGame(3));
  const [showGameHistory, setShowGameHistory] = useState(false);
  const [gameHistory, setGameHistory] = useState<Game[]>([]);
  const [showAI, setShowAI] = useState(false);

  useEffect(() => {
    setGameHistory(loadGameHistory());
  }, []);

  const state = getGameState(game);
  const isWaitingForAI = showAI && state.currentPlayer === 'O' && !state.isCompleted;

  const applyValidatedMove = useCallback((validatedGame: Game | null, currentGame: Game) => {
    if (validatedGame === null) {
      return currentGame;
    }

    if (validatedGame.isCompleted) {
      setGameHistory(saveGameToHistory(validatedGame));
    }

    return validatedGame;
  }, []);

  const handleCellClick = useCallback((row: number, col: number) => {
    setGame(currentGame => {
      if (showAI) {
        return applyValidatedMove(makePlayerMove(currentGame, row, col, 'X'), currentGame);
      }

      return applyValidatedMove(makeMove(currentGame, row, col), currentGame);
    });
  }, [applyValidatedMove, showAI]);

  const handleAIMove = useCallback((row: number, col: number) => {
    setGame(currentGame => (
      applyValidatedMove(makePlayerMove(currentGame, row, col, 'O'), currentGame)
    ));
  }, [applyValidatedMove]);

  useEffect(() => {
    if (!isWaitingForAI) {
      return;
    }

    const timer = setTimeout(() => {
      const aiMove = getRandomMoveForPlayer(game, 'O');

      if (aiMove) {
        handleAIMove(aiMove.row, aiMove.col);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [game, handleAIMove, isWaitingForAI]);

  const resetGame = () => {
    setGame(initializeGame(3));
  };

  const toggleGridSize = () => {
    setGame(initializeGame(game.gridSize === 3 ? 4 : 3));
  };

  const statusMessage = getStatusMessage(state);
  const boardRows = Array.from({ length: game.gridSize }, (_, row) => row);
  const boardColumns = Array.from({ length: game.gridSize }, (_, col) => col);
  const moveGrid = useMemo(
    () => createGridFromMoves(game.moves, game.gridSize),
    [game.moves, game.gridSize]
  );
  const recentGames = useMemo(() => gameHistory.slice().reverse(), [gameHistory]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col">
      <div className="p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-2">
            Tic-Tac-Toe
          </h1>
          <p className="text-gray-600">{statusMessage}</p>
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
            {game.gridSize === 3 ? 'Switch to 4x4' : 'Switch to 3x3'}
          </button>
          <label className="flex items-center gap-2 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={showAI}
              onChange={(event) => setShowAI(event.target.checked)}
              className="w-4 h-4"
            />
            AI Mode
          </label>
        </div>

        <div className="flex justify-center">
          <div className="bg-white rounded-xl shadow-lg p-4 sm:p-6">
            <div
              className="grid gap-2 sm:gap-3"
              style={{
                gridTemplateColumns: `repeat(${game.gridSize}, minmax(60px, 1fr))`,
              }}
            >
              {boardRows.map(row => (
                boardColumns.map(col => {
                  const value = moveGrid[row][col];

                  return (
                    <button
                      key={`${row}-${col}`}
                      onClick={() => handleCellClick(row, col)}
                      disabled={state.isCompleted || isWaitingForAI || !!value}
                      className={`aspect-square w-full max-w-[80px] sm:max-w-[100px] mx-auto flex items-center justify-center text-3xl sm:text-4xl font-bold rounded-lg transition-all duration-200 ${getCellClass(value, state.isCompleted)}`}
                    >
                      {value}
                    </button>
                  );
                })
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 text-center">
          <button
            onClick={() => setShowGameHistory(prevShowGameHistory => !prevShowGameHistory)}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            {showGameHistory ? 'Hide History' : `View Game History (${gameHistory.length})`}
          </button>
        </div>

        {showGameHistory && (
          <div className="mt-4 sm:mt-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-3">Recent Games</h2>
            <div className="grid gap-3 max-w-2xl mx-auto">
              {recentGames.map((historicalGame) => {
                const result = getHistoryResultLabel(historicalGame);

                return (
                  <div
                    key={historicalGame.id}
                    className="bg-white rounded-lg p-3 sm:p-4 shadow-md"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-500">
                        {new Date(historicalGame.createdAt).toLocaleString()}
                      </span>
                      <span className="text-sm font-medium text-gray-600">
                        {historicalGame.gridSize}x{historicalGame.gridSize}
                      </span>
                    </div>
                    <div className="text-center">
                      <span className={result.className}>{result.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
