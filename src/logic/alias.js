/**
 * Alias Game Logic
 * Pure functions for game flow, scoring, rounds, validation, and turn logic
 * No JSX, DOM, CSS, window, or document dependencies
 */

import { shuffle, uniqueBy } from '../utils/random';

/** Words per team turn (the turn's deck). */
export const TURN_DECK_SIZE = 200;

/**
 * The deck for one team's turn: up to TURN_DECK_SIZE different words in
 * random order. The pool is deduplicated first (the word collection holds
 * some words twice), so a word can't show twice in the same turn. Words may
 * come back in a later turn.
 */
export function dealTurnDeck(words, size = TURN_DECK_SIZE) {
  return shuffle(uniqueBy(words)).slice(0, size);
}

/**
 * When fewer unseen words than this are left, the game starts the word pool
 * over (only happens in very long games; more words can be added any time).
 */
export const MIN_FRESH_WORDS = 40;

const wordKey = (w) => deckWordAt([w], 0);

/**
 * The turn's deck for the "no word twice in the same game" rule: words already
 * shown in this game (`usedWords`) are left out. If too few are left, the pool
 * starts over (`restarted: true`, the caller then clears the game's list).
 */
export function dealGameTurnDeck(words, usedWords = [], size = TURN_DECK_SIZE) {
  const all = uniqueBy((words || []).map(wordKey));
  const used = new Set((usedWords || []).map(wordKey));
  const fresh = all.filter((w) => !used.has(w));
  if (fresh.length >= MIN_FRESH_WORDS || fresh.length === all.length) {
    return { deck: shuffle(fresh).slice(0, size), restarted: false };
  }
  return { deck: shuffle(all).slice(0, size), restarted: true };
}

/**
 * Words the players saw during a turn: every answered card plus the word that
 * was on screen when time ran out. Added to the game's list at the end of the turn.
 */
export function wordsShownInTurn(usedCards = [], lastWordOnTimeUp = null) {
  const shown = (usedCards || []).map((c) => wordKey(c?.words ?? c?.word));
  if (lastWordOnTimeUp) shown.push(wordKey(lastWordOnTimeUp));
  return uniqueBy(shown);
}

/**
 * Word for card number `index` of the turn. If a team ever gets through the
 * whole deck, it starts over from the top, so the next word is never the one
 * just shown (the deck holds different words) and every phone still computes
 * the same word.
 */
export function deckWordAt(deck, index) {
  if (!Array.isArray(deck) || deck.length === 0 || index < 0) return '';
  const w = deck[index % deck.length];
  if (w === undefined || w === null) return '';
  if (typeof w === 'string') return w;
  return Array.isArray(w) ? w[0] : String(w); // Older data may hold arrays
}

/**
 * Initialize a new game
 * @param {Array} teams - Array of team objects with { name, players: [], position: 0 }
 * @param {Object} options - Game options
 * @returns {Object} Initial game state
 */
export function initializeGame(teams, options = {}) {
  const {
    goldenRoundsEnabled = false,
    goldenSquares = [],
    roundDuration = 60
  } = options;

  return {
    teams: teams.map(team => ({
      ...team,
      position: 0
    })),
    currentTurn: 0,
    gameStatus: 'waiting', // 'waiting' | 'playing' | 'finished'
    roundActive: false,
    currentRoundScore: 0,
    roundStartTime: null,
    roundStartPosition: null,
    usedCards: [],
    showRoundSummary: false,
    lastWordOnTimeUp: null,
    currentWordIsGolden: false,
    winnerTeam: null,
    goldenRoundsEnabled,
    goldenSquares: goldenSquares || [],
    roundDuration
  };
}

/**
 * Generate cards from word list
 * @param {Array<string>} words - Array of words
 * @param {number} cardsCount - Number of cards to generate (default: 200)
 * @param {number} wordsPerCard - Words per card (default: 1 for single-word cards)
 * @returns {Array<string>} Array of words (each word is a card)
 */
export function generateCards(words, cardsCount = 200, wordsPerCard = 1) {
  if (words.length < cardsCount) {
    throw new Error(`Not enough words. Need at least ${cardsCount} words`);
  }

  const shuffled = shuffle(words);
  const selectedWords = shuffled.slice(0, cardsCount);
  
  // Return array of single words (each word is a card)
  return selectedWords;
}

/**
 * Start a new round
 * @param {Object} gameState - Current game state
 * @param {Array<Array<string>>} cards - Cards to use
 * @returns {Object} Updated game state
 */
export function startRound(gameState, cards) {
  if (gameState.roundActive) {
    throw new Error('Round is already active');
  }

  if (!cards || cards.length === 0) {
    throw new Error('No cards provided');
  }

  const currentTeam = gameState.teams[gameState.currentTurn];
  if (!currentTeam) {
    throw new Error('Invalid current turn');
  }

  return {
    ...gameState,
    roundActive: true,
    gameStatus: 'playing',
    currentRoundScore: 0,
    roundStartTime: Date.now(),
    roundStartPosition: currentTeam.position,
    usedCards: [],
    showRoundSummary: false,
    lastWordOnTimeUp: null,
    currentWordIsGolden: gameState.goldenRoundsEnabled && 
                        gameState.goldenSquares.includes(currentTeam.position)
  };
}

/**
 * Get current word for a team
 * @param {Array<string>} cards - Cards array (each card is a single word)
 * @param {number} cardIndex - Current card index
 * @param {number} teamPosition - Team's current position (not used for single-word cards)
 * @returns {string} Current word to display
 */
export function getCurrentWord(cards, cardIndex, teamPosition) {
  if (!cards || cardIndex >= cards.length) {
    return null;
  }

  // For single-word cards, just return the word at the index
  return cards[cardIndex] || null;
}

/**
 * Handle correct guess
 * @param {Object} gameState - Current game state
 * @param {Array<string>} cards - Cards array (each card is a single word)
 * @param {number} cardIndex - Current card index
 * @param {number} teamIndex - Team that guessed (for golden words)
 * @param {boolean} isTimeUp - Whether time is up
 * @returns {Object} Updated game state
 */
export function handleCorrect(gameState, cards, cardIndex, teamIndex = null, isTimeUp = false) {
  if (!gameState.roundActive) {
    throw new Error('No active round');
  }

  const currentTeamIndex = teamIndex !== null ? teamIndex : gameState.currentTurn;
  const currentTeam = gameState.teams[currentTeamIndex];
  if (!currentTeam) {
    throw new Error('Invalid team index');
  }

  // Get word to use (single word for single-word cards)
  let wordToUse;
  if (isTimeUp && gameState.lastWordOnTimeUp) {
    wordToUse = gameState.lastWordOnTimeUp;
  } else {
    const currentWord = cards[cardIndex];
    if (!currentWord) {
      throw new Error('Invalid card index');
    }
    wordToUse = currentWord;
  }

  const currentCard = {
    word: wordToUse, // Single word, not array
    status: 'correct',
    cardNumber: cardIndex + 1,
    isLastWord: isTimeUp,
    isGoldenWord: gameState.currentWordIsGolden && !isTimeUp,
    teamThatGuessed: isTimeUp || gameState.currentWordIsGolden ? currentTeamIndex : null
  };

  const updatedUsedCards = [...gameState.usedCards, currentCard];
  const updatedTeams = gameState.teams.map((team, idx) => {
    if (idx === currentTeamIndex) {
      return {
        ...team,
        position: Math.min(59, team.position + 1)
      };
    }
    return team;
  });

  const updatedTeam = updatedTeams[currentTeamIndex];
  const correctCount = updatedUsedCards.filter(c => c.status === 'correct').length;

  let gameStatus = gameState.gameStatus;
  let winnerTeam = gameState.winnerTeam;

  // Check win condition
  if (updatedTeam.position >= 59) {
    gameStatus = 'finished';
    winnerTeam = updatedTeam.name;
  }

  // Check if next square is golden
  const isNextSquareGolden = gameState.goldenRoundsEnabled && 
                            gameState.goldenSquares.includes(updatedTeam.position);

  return {
    ...gameState,
    teams: updatedTeams,
    usedCards: updatedUsedCards,
    currentRoundScore: correctCount,
    gameStatus,
    winnerTeam,
    currentWordIsGolden: isNextSquareGolden,
    showRoundSummary: isTimeUp,
    roundActive: isTimeUp ? false : gameState.roundActive
  };
}

/**
 * Handle skip
 * @param {Object} gameState - Current game state
 * @param {Array<string>} cards - Cards array (each card is a single word)
 * @param {number} cardIndex - Current card index
 * @param {boolean} isTimeUp - Whether time is up
 * @returns {Object} Updated game state
 */
export function handleSkip(gameState, cards, cardIndex, isTimeUp = false) {
  if (!gameState.roundActive) {
    throw new Error('No active round');
  }

  let wordToUse;
  if (isTimeUp && gameState.lastWordOnTimeUp) {
    wordToUse = gameState.lastWordOnTimeUp;
  } else {
    const currentWord = cards[cardIndex];
    if (!currentWord) {
      throw new Error('Invalid card index');
    }
    wordToUse = currentWord;
  }

  const currentCard = {
    word: wordToUse, // Single word, not array
    status: 'skipped',
    cardNumber: cardIndex + 1,
    isLastWord: isTimeUp,
    teamThatGuessed: null
  };

  const updatedUsedCards = [...gameState.usedCards, currentCard];
  const updatedTeams = gameState.teams.map((team, idx) => {
    if (idx === gameState.currentTurn) {
      return {
        ...team,
        position: Math.max(0, team.position - 1)
      };
    }
    return team;
  });

  const correctCount = updatedUsedCards.filter(c => c.status === 'correct').length;

  return {
    ...gameState,
    teams: updatedTeams,
    usedCards: updatedUsedCards,
    currentRoundScore: correctCount,
    showRoundSummary: isTimeUp,
    roundActive: isTimeUp ? false : gameState.roundActive
  };
}

/**
 * Freeze word when timer expires
 * @param {Object} gameState - Current game state
 * @param {Array<string>} cards - Cards array (each card is a single word)
 * @param {number} cardIndex - Current card index
 * @returns {Object} Updated game state with frozen word
 */
export function freezeWordOnTimeUp(gameState, cards, cardIndex) {
  if (!gameState.roundActive) {
    throw new Error('No active round');
  }

  const currentTeam = gameState.teams[gameState.currentTurn];
  if (!currentTeam) {
    throw new Error('Invalid current turn');
  }

  const currentWord = cards[cardIndex];
  if (!currentWord) {
    throw new Error('Invalid card');
  }

  // For single-word cards, just freeze the word at the current index
  const wordToFreeze = currentWord;

  return {
    ...gameState,
    lastWordOnTimeUp: wordToFreeze
  };
}

/**
 * Finish round and advance to next turn
 * @param {Object} gameState - Current game state
 * @returns {Object} Updated game state
 */
export function finishRound(gameState) {
  if (!gameState.showRoundSummary) {
    throw new Error('Round summary must be shown before finishing');
  }

  const nextTurn = (gameState.currentTurn + 1) % gameState.teams.length;

  return {
    ...gameState,
    currentTurn: nextTurn,
    roundActive: false,
    showRoundSummary: false,
    currentRoundScore: 0,
    usedCards: [],
    lastWordOnTimeUp: null,
    currentWordIsGolden: false
  };
}

/**
 * Check if it's a player's turn
 * @param {Object} gameState - Current game state
 * @param {string} playerName - Player name
 * @returns {boolean} Whether it's the player's turn
 */
export function isPlayerTurn(gameState, playerName) {
  if (!gameState.teams || gameState.teams.length === 0) {
    return false;
  }

  const currentTeam = gameState.teams[gameState.currentTurn];
  if (!currentTeam) {
    return false;
  }

  return currentTeam.players && currentTeam.players.includes(playerName);
}

/**
 * Get current team
 * @param {Object} gameState - Current game state
 * @returns {Object|null} Current team object
 */
export function getCurrentTeam(gameState) {
  if (!gameState.teams || gameState.currentTurn >= gameState.teams.length) {
    return null;
  }

  return gameState.teams[gameState.currentTurn];
}

/**
 * Calculate progress for current team
 * @param {Object} gameState - Current game state
 * @returns {Object} Progress information
 */
export function calculateProgress(gameState) {
  const currentTeam = getCurrentTeam(gameState);
  if (!currentTeam) {
    return { startPos: 0, currentPos: 0, moved: 0 };
  }

  const startPos = gameState.roundStartPosition || currentTeam.position;
  const currentPos = currentTeam.position;
  const moved = currentPos - startPos;

  return { startPos, currentPos, moved };
}

/**
 * Get final rankings
 * @param {Object} gameState - Current game state
 * @returns {Array} Sorted teams by position
 */
export function getFinalRankings(gameState) {
  if (!gameState.teams) {
    return [];
  }

  return [...gameState.teams].sort((a, b) => b.position - a.position);
}

/**
 * Validate game state
 * @param {Object} gameState - Game state to validate
 * @returns {Object} Validation result { valid: boolean, errors: Array<string> }
 */
export function validateGameState(gameState) {
  const errors = [];

  if (!gameState.teams || !Array.isArray(gameState.teams)) {
    errors.push('Teams must be an array');
  } else {
    gameState.teams.forEach((team, idx) => {
      if (!team.name) {
        errors.push(`Team ${idx} missing name`);
      }
      if (!Array.isArray(team.players)) {
        errors.push(`Team ${idx} players must be an array`);
      }
      if (typeof team.position !== 'number' || team.position < 0 || team.position > 59) {
        errors.push(`Team ${idx} position must be between 0 and 59`);
      }
    });
  }

  if (typeof gameState.currentTurn !== 'number' || 
      gameState.currentTurn < 0 || 
      gameState.currentTurn >= (gameState.teams?.length || 0)) {
    errors.push('Invalid current turn');
  }

  if (!['waiting', 'playing', 'finished'].includes(gameState.gameStatus)) {
    errors.push('Invalid game status');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Reset game
 * @param {Object} gameState - Current game state
 * @returns {Object} Reset game state
 */
export function resetGame(gameState) {
  return {
    ...gameState,
    teams: gameState.teams.map(team => ({
      ...team,
      position: 0
    })),
    currentTurn: 0,
    gameStatus: 'waiting',
    roundActive: false,
    currentRoundScore: 0,
    roundStartTime: null,
    roundStartPosition: null,
    usedCards: [],
    showRoundSummary: false,
    lastWordOnTimeUp: null,
    currentWordIsGolden: false,
    winnerTeam: null
  };
}

