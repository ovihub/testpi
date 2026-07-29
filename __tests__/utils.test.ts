import { initializeGame } from '../lib/game';
import { clearGameHistory, loadGameHistory, saveGameToHistory } from '../lib/utils';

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
  });

  describe('saveGameToHistory', () => {
    it('should save game to history and limit to 5 games', () => {
      for (let i = 0; i < 6; i++) {
        const game = initializeGame(3);
        const result = saveGameToHistory(game);
        expect(result.length).toBeLessThanOrEqual(5);
      }

      const history = loadGameHistory();
      expect(history.length).toBe(5);
    });

    it('should append new game to existing history', () => {
      const game1 = initializeGame(3);
      saveGameToHistory(game1);

      const game2 = initializeGame(3);
      saveGameToHistory(game2);

      const history = loadGameHistory();
      expect(history.length).toBe(2);
    });

    it('should not duplicate the same game already in history', () => {
      const game = initializeGame(3);

      saveGameToHistory(game);
      saveGameToHistory(game);

      const history = loadGameHistory();
      expect(history).toHaveLength(1);
      expect(history[0].id).toBe(game.id);
    });
  });

  describe('clearGameHistory', () => {
    it('should clear game history from localStorage', () => {
      const game = initializeGame(3);
      saveGameToHistory(game);

      clearGameHistory();

      const history = loadGameHistory();
      expect(history).toEqual([]);
    });
  });
});
