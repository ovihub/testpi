import { initializeGame, makeMove } from '../lib/game';
import type { Game } from '../lib/types';
import { clearGameHistory, loadGameHistory, saveGameToHistory } from '../lib/utils';

const COMPLETED_GAME_MOVES = [
  { row: 0, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: 1 },
  { row: 1, col: 1 },
  { row: 0, col: 2 },
];

function createCompletedGame(): Game {
  let game = initializeGame(3);

  for (const { row, col } of COMPLETED_GAME_MOVES) {
    const nextGame = makeMove(game, row, col);

    if (nextGame === null) {
      throw new Error(`Failed to create completed game with move (${row}, ${col})`);
    }

    game = nextGame;
  }

  return game;
}

describe('Utils', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe('loadGameHistory', () => {
    it('should return empty array when no history exists', () => {
      const history = loadGameHistory();
      expect(history).toEqual([]);
    });

    it('should return stored game history', () => {
      const game = initializeGame(3);
      localStorage.setItem('tic-tac-toe-games', JSON.stringify([game]));

      const history = loadGameHistory();
      expect(history).toHaveLength(1);
      expect(history[0].id).toBe(game.id);
    });

    it('should ignore invalid stored history shapes', () => {
      localStorage.setItem('tic-tac-toe-games', JSON.stringify({ games: [initializeGame(3)] }));

      expect(loadGameHistory()).toEqual([]);
    });

    it('should ignore malformed game entries in stored history', () => {
      const validGame = createCompletedGame();
      localStorage.setItem(
        'tic-tac-toe-games',
        JSON.stringify([
          validGame,
          null,
          { id: 'missing-game-fields' },
          { ...validGame, moves: [{ row: 0, col: 0, player: 'Z' }] },
        ])
      );

      expect(loadGameHistory()).toEqual([validGame]);
    });

    it('should load only the last 5 valid stored games', () => {
      const storedGames = Array.from({ length: 7 }, () => createCompletedGame());
      localStorage.setItem('tic-tac-toe-games', JSON.stringify(storedGames));

      const history = loadGameHistory();

      expect(history).toEqual(storedGames.slice(-5));
    });
  });

  describe('saveGameToHistory', () => {
    it('should save completed games to history and limit to 5 games', () => {
      for (let i = 0; i < 6; i++) {
        const game = createCompletedGame();
        const result = saveGameToHistory(game);
        expect(result.length).toBeLessThanOrEqual(5);
      }

      const history = loadGameHistory();
      expect(history.length).toBe(5);
    });

    it('should append new completed game to existing history', () => {
      const game1 = createCompletedGame();
      saveGameToHistory(game1);

      const game2 = createCompletedGame();
      saveGameToHistory(game2);

      const history = loadGameHistory();
      expect(history.length).toBe(2);
    });

    it('should not duplicate the same completed game already in history', () => {
      const game = createCompletedGame();

      saveGameToHistory(game);
      saveGameToHistory(game);

      const history = loadGameHistory();
      expect(history).toHaveLength(1);
      expect(history[0].id).toBe(game.id);
    });

    it('should not save games that are still in progress', () => {
      const completedGame = createCompletedGame();
      saveGameToHistory(completedGame);

      const incompleteGame = initializeGame(3);
      const result = saveGameToHistory(incompleteGame);

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe(completedGame.id);
      expect(loadGameHistory()).toHaveLength(1);
    });
  });

  describe('clearGameHistory', () => {
    it('should clear game history from localStorage', () => {
      const game = createCompletedGame();
      saveGameToHistory(game);

      clearGameHistory();

      const history = loadGameHistory();
      expect(history).toEqual([]);
    });
  });
});
