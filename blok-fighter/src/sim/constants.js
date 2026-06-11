// All gameplay values are in pixels and frames (60 sim frames per second).

export const STAGE_WIDTH = 560;
export const SCREEN_WIDTH = 384;
export const SCREEN_HEIGHT = 216;

// Fighters can never be further apart than this (camera keeps both on screen).
export const MAX_SEPARATION = 330;
export const WALL_MARGIN = 14; // half of the widest pushbox

export const GRAVITY = 0.45;
export const PREJUMP_FRAMES = 3;
export const JUMP_DRIFT = 1.6;

export const ROUND_SECONDS = 99;
export const ROUNDS_TO_WIN = 2;

export const INTRO_FRAMES = 110;
export const FIGHT_FRAMES = 50; // "WALCZ!" banner overlap at round start
export const ROUND_END_FRAMES = 160;

export const GETUP_FRAMES = 18;
export const KNOCKDOWN_FRAMES = 36;
export const GETUP_INVULN_FRAMES = 30;

export const PUSHBACK_FRICTION = 0.82;
export const CORNER_EPSILON = 2;

export const SPECIAL_WINDOW = 15;   // frames to complete a motion
export const BUFFER_SIZE = 20;      // direction history length
export const EASY_SPECIAL_GAP = 3;  // HP+HK pressed within this many frames

export const CHIP_DAMAGE = 2; // specials only

export const STATES = {
  IDLE: 'idle',
  WALK_F: 'walkF',
  WALK_B: 'walkB',
  CROUCH: 'crouch',
  PREJUMP: 'prejump',
  JUMP: 'jump',
  ATTACK: 'attack',
  BLOCK_HIGH: 'blockHigh',
  BLOCK_LOW: 'blockLow',
  BLOCKSTUN: 'blockstun',
  HITSTUN: 'hitstun',
  AIR_HIT: 'airHit',
  KNOCKDOWN: 'knockdown',
  GETUP: 'getup',
  KO: 'ko',
  WIN: 'win',
};

export const PHASES = {
  INTRO: 'intro',
  FIGHT: 'fight',
  ROUND_END: 'roundEnd',
  MATCH_END: 'matchEnd',
};
