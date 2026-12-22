import { BoardSlot, BoardUnit, GAME_CONFIG } from '../types/game';

export function createEmptyBoard(): BoardSlot[] {
  return Array.from({ length: GAME_CONFIG.MAX_BOARD_SIZE }, () => null);
}

/** Ensures a board array has exactly MAX_BOARD_SIZE (5) slots, padding trailing holes with null. */
export function normalizeBoard(board: readonly BoardSlot[]): BoardSlot[] {
  const out = createEmptyBoard();
  for (let i = 0; i < Math.min(board.length, GAME_CONFIG.MAX_BOARD_SIZE); i++) {
    out[i] = board[i] ?? null;
  }
  return out;
}

export function getOccupiedUnits(board: readonly BoardSlot[]): BoardUnit[] {
  const out: BoardUnit[] = [];
  for (const slot of board) {
    if (slot) out.push(slot);
  }
  return out;
}

export function getLiveUnits(board: readonly BoardSlot[]): BoardUnit[] {
  const out: BoardUnit[] = [];
  for (const slot of board) {
    if (slot && !slot.isDying) out.push(slot);
  }
  return out;
}

export function countOccupiedSlots(board: readonly BoardSlot[]): number {
  let count = 0;
  for (const slot of board) {
    if (slot) count++;
  }
  return count;
}

export function findFirstEmptySlot(board: readonly BoardSlot[]): number {
  const max = GAME_CONFIG.MAX_BOARD_SIZE;
  for (let i = 0; i < max; i++) {
    if (!board[i]) return i;
  }
  return -1;
}

export function isValidEmptySlot(board: readonly BoardSlot[], slot: number): boolean {
  return (
    Number.isInteger(slot) &&
    slot >= 0 &&
    slot < GAME_CONFIG.MAX_BOARD_SIZE &&
    !board[slot]
  );
}

export function mapOccupiedUnits(
  board: readonly BoardSlot[],
  fn: (unit: BoardUnit, slot: number) => BoardUnit | null
): BoardSlot[] {
  const out = normalizeBoard(board);
  for (let i = 0; i < out.length; i++) {
    const u = out[i];
    if (u) out[i] = fn(u, i);
  }
  return out;
}

export function findUnitById(
  board: readonly BoardSlot[],
  instanceId: string
): BoardUnit | undefined {
  for (const u of board) {
    if (u && u.instanceId === instanceId) return u;
  }
  return undefined;
}

export function findSlotByUnitId(
  board: readonly BoardSlot[],
  instanceId: string
): number {
  for (let i = 0; i < board.length; i++) {
    if (board[i]?.instanceId === instanceId) return i;
  }
  return -1;
}
