'use client';

import { useState, useCallback, useEffect } from 'react';
import { initializeGame, makeMove, getGameState, getRandomMove } from '@/lib/game';
import { Game, Player } from '@/lib/types';
import { loadGameHistory, saveGameToHistory } from '@/lib/utils';

export default function TicTacToe() {
  const [game, setGame] = useState<Game>(() => initializeGame(3));
  const [showGameHistory, setShowGameHistory] = useState(false);
  const [gameHistory, setGameHistory] = useState<Game[]>([]);
  const [showAI, setShowAI] = useState(false);

  // Load game history from localStorage on mount
  useEffect(() => {
    const history = loadGameHistory();
    setGameHistory(history);
  }, []);

  const handleMove = useCallback((row: number, col: number) => {
    setGame(prevGame => {
      const newGame = makeMove(prevGame, row, col);
      if (newGame === null) return prevGame;
      
      // If game is completed, add to history
      if (newGame.isCompleted) {
        const updatedHistory = saveGameToHistory(newGame);
        setGameHistory(updatedHistory);
      }
      
      return newGame;
    });
  }, []);

  const handlePlayerMove = useCallback((row: number, col: number) => {
    handleMove(row, col);
  }, [handleMove]);

  // Effect to handle AI move after player move
  useEffect(() => {
    if (showAI && !game.isCompleted) {
      const timer = setTimeout(() => {
        const aiMove = getRandomMove(game);
        if (aiMove) {
          handleMove(aiMove.row, aiMove.col);
        }
      }, 300);
      
      return () => clearTimeout(timer);
    }
  }, [game.moves.length, showAI, game.isCompleted, handleMove]);

  const getCellValue = (row: number, col: number): Player | null => {
    const grid = Array(game.gridSize).fill(null).map(() => Array(game.gridSize).fill(null));
    for (const move of game.moves) {
      grid[move.row][move.col] = move.player;
    }
    return grid[row][col];
  };

  const resetGame = () => {
    setGame(initializeGame(3));
  };

  const toggleGridSize = () => {
    setGame(initializeGame(game.gridSize === 3 ? 4 : 3));
  };

  const state = getGameState(game);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col">
      <div className="p-4 sm:p-6 lg:p-8">
        <header className="text-center mb-6 sm:mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-800 mb-2">
            Tic-Tac-Toe
          </h1>
          <p className="text-gray-600">
            {state.isCompleted && state.winner
              ? `${state.winner} wins!`
              : state.isDraw
              ? "It's a draw!"
              : `Current turn: ${state.currentPlayer}`}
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
            {game.gridSize === 3 ? 'Switch to 4x4' : 'Switch to 3x3'}
          </button>
          <label className="flex items-center gap-2 px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={showAI}
              onChange={(e) => setShowAI(e.target.checked)}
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
              {Array(game.gridSize).fill(null).map((_, row) => {
                return Array(game.gridSize).fill(null).map((_, col) => {
                  const value = getCellValue(row, col);
                  return (
                    <button
                      key={`${row}-${col}`}
                      onClick={() => {
                        if (!state.isCompleted && !value) {
                          handlePlayerMove(row, col);
                        }
                      }}
                      disabled={state.isCompleted || !!value}
                      className={`
                        aspect-square w-full max-w-[80px] sm:max-w-[100px] mx-auto
                        flex items-center justify-center
                        text-3xl sm:text-4xl font-bold
                        rounded-lg
                        transition-all duration-200
                        ${value === 'X' ? 'text-blue-600' : value === 'O' ? 'text-red-600' : 'text-gray-300'}
                        ${state.isCompleted ? 'cursor-not-allowed' : 'hover:scale-105 active:scale-95'}
                        border-2
                        ${value ? 'border-gray-300' : 'border-gray-200 hover:border-blue-300'}
                      `}
                    >
                      {value}
                    </button>
                  );
                });
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 text-center">
          <button
            onClick={() => setShowGameHistory(!showGameHistory)}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            {showGameHistory ? 'Hide History' : `View Game History (${gameHistory.length})`}
          </button>
        </div>

        {showGameHistory && (
          <div className="mt-4 sm:mt-6">
            <h2 className="text-lg font-semibold text-gray-700 mb-3">Recent Games</h2>
            <div className="grid gap-3 max-w-2xl mx-auto">
              {gameHistory.slice().reverse().map((historicalGame) => (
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
                    {historicalGame.isCompleted && historicalGame.winner ? (
                      <span className="text-green-600 font-medium">
                        {historicalGame.winner} won
                      </span>
                    ) : historicalGame.isDraw ? (
                      <span className="text-gray-600">Draw</span>
                    ) : (
                      <span className="text-gray-500">In progress</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}