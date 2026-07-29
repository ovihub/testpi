import { Game } from '../lib/types';
import { initializeGame } from '../lib/game';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('Utils', () => {
  beforeEach(() => {
    localStorageMock.clear();
    jest.clearAllMocks();
  });

  describe('loadGameHistory', () => {
    it('should return empty array when no history exists', () => {
      // Dynamic import to test in browser-like environment
      const { loadGameHistory } = require('../lib/utils');
      const history = loadGameHistory();
      expect(history).toEqual([]);
    });

    it('should return stored game history', () => {
      const game = initializeGame(3);
      const stored = JSON.stringify([game]);
      localStorageMock.setItem('tic-tac-toe-games', stored);
      
      const { loadGameHistory } = require('../lib/utils');
      const history = loadGameHistory();
      expect(history).toHaveLength(1);
      expect(history[0].id).toBe(game.id);
    });
  });

  describe('saveGameToHistory', () => {
    it('should save game to history and limit to 5 games', () => {
      const { saveGameToHistory } = require('../lib/utils');
      
      // Create 6 games
      for (let i = 0; i < 6; i++) {
        const game = initializeGame(3);
        const result = saveGameToHistory(game);
        expect(result.length).toBeLessThanOrEqual(5);
      }
      
      const { loadGameHistory } = require('../lib/utils');
      const history = loadGameHistory();
      expect(history.length).toBe(5);
    });

    it('should append new game to existing history', () => {
      const { saveGameToHistory, loadGameHistory } = require('../lib/utils');
      
      const game1 = initializeGame(3);
      saveGameToHistory(game1);
      
      const game2 = initializeGame(3);
      saveGameToHistory(game2);
      
      const history = loadGameHistory();
      expect(history.length).toBe(2);
    });
  });

  describe('clearGameHistory', () => {
    it('should clear game history from localStorage', () => {
      const { saveGameToHistory, loadGameHistory, clearGameHistory } = require('../lib/utils');
      
      const game = initializeGame(3);
      saveGameToHistory(game);
      
      clearGameHistory();
      
      const history = loadGameHistory();
      expect(history).toEqual([]);
    });
  });
});