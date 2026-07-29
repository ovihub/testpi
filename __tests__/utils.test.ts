import { initializeGame, makeMove } from '../lib/game';
import type { Game } from '../lib/types';
import { clearGameHistory, loadGameHistory, saveGameToHistory } from '../lib/utils';

const STORAGE_KEY = 'tic-tac-toe-games';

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

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('loadGameHistory', () => {
    it('should return empty array when no history exists', () => {
      const history = loadGameHistory();
      expect(history).toEqual([]);
    });

    it('should return stored completed game history', () => {
      const game = createCompletedGame();
      localStorage.setItem(STORAGE_KEY, JSON.stringify([game]));

      const history = loadGameHistory();
      expect(history).toHaveLength(1);
      expect(history[0].id).toBe(game.id);
    });

    it('should ignore invalid stored history shapes', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ games: [initializeGame(3)] }));

      expect(loadGameHistory()).toEqual([]);
    });

    it('should ignore malformed, incomplete, overwritten-cell, and non-alternating game entries in stored history', () => {
      const validGame = createCompletedGame();
      const overwrittenCellGame: Game = {
        ...validGame,
        id: 'overwritten-cell-game',
        moves: [
          { row: 2, col: 2, player: 'X' },
          { row: 2, col: 2, player: 'O' },
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 0, col: 1, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
        ],
      };
      const nonAlternatingGame: Game = {
        ...validGame,
        id: 'non-alternating-game',
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'X' },
          { row: 0, col: 1, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
        ],
      };
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          validGame,
          initializeGame(3),
          null,
          { id: 'missing-game-fields' },
          { ...validGame, moves: [{ row: 0, col: 0, player: 'Z' }] },
          overwrittenCellGame,
          nonAlternatingGame,
        ])
      );

      expect(loadGameHistory()).toEqual([validGame]);
    });

    it('should ignore stored games with moves after the match was already completed', () => {
      const validGame = createCompletedGame();
      const gameWithMoveAfterWin: Game = {
        ...validGame,
        id: 'move-after-win-game',
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 0, col: 1, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 2, player: 'X' },
          { row: 2, col: 2, player: 'O' },
        ],
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify([validGame, gameWithMoveAfterWin]));

      expect(loadGameHistory()).toEqual([validGame]);
    });

    it('should load games whose moves are complete even when stored flags are stale', () => {
      const staleCompletedGame: Game = {
        ...createCompletedGame(),
        winner: null,
        isDraw: false,
        isCompleted: false,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify([staleCompletedGame]));

      expect(loadGameHistory()).toEqual([
        {
          ...staleCompletedGame,
          winner: 'X',
          isDraw: false,
          isCompleted: true,
        },
      ]);
    });

    it('should load only the last 5 valid stored games', () => {
      const olderGames = Array.from({ length: 2 }, () => createCompletedGame());
      const expectedGames = Array.from({ length: 5 }, () => createCompletedGame());
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...olderGames, { id: 'invalid-game' }, ...expectedGames])
      );

      const history = loadGameHistory();

      expect(history).toEqual(expectedGames);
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

    it('should not save completed games with invalid move history', () => {
      const completedGame = createCompletedGame();
      saveGameToHistory(completedGame);
      const invalidCompletedGame: Game = {
        ...createCompletedGame(),
        id: 'invalid-overwritten-cell-game',
        moves: [
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 0, player: 'O' },
          { row: 0, col: 0, player: 'X' },
          { row: 1, col: 1, player: 'O' },
          { row: 0, col: 1, player: 'X' },
          { row: 2, col: 2, player: 'O' },
          { row: 0, col: 2, player: 'X' },
        ],
        winner: 'X',
        isCompleted: true,
      };

      const result = saveGameToHistory(invalidCompletedGame);

      expect(result).toEqual([completedGame]);
      expect(loadGameHistory()).toEqual([completedGame]);
    });

    it('should save games whose moves are complete even when stored flags are stale', () => {
      const staleCompletedGame: Game = {
        ...createCompletedGame(),
        winner: null,
        isDraw: false,
        isCompleted: false,
      };

      const result = saveGameToHistory(staleCompletedGame);

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        ...staleCompletedGame,
        winner: 'X',
        isDraw: false,
        isCompleted: true,
      });
    });

    it('should preserve existing history when a new completed game cannot be serialized', () => {
      const existingGame = createCompletedGame();
      const unsavedGame = createCompletedGame();
      saveGameToHistory(existingGame);

      jest.spyOn(JSON, 'stringify').mockImplementation(() => {
        throw new Error('serialization failed');
      });

      const result = saveGameToHistory(unsavedGame);

      expect(result).toEqual([existingGame]);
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
