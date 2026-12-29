import { domainError, requirePositive, type DomainError } from './result.ts';
import type { Dimensions, Level, Shelf, Slot } from './types.ts';

/** Absorbs floating-point noise when comparing centimetres (e.g. 0.1 + 0.2). */
export const EPSILON_CM = 1e-6;

export interface ShelfStructure {
  widthCm: number;
  depthCm: number;
  levels: { heightCm: number; slots: { widthCm: number }[] }[];
}

export interface LocatedSlot {
  slot: Slot;
  level: Level;
  /** 1-based, from the top. */
  levelNumber: number;
  /** 1-based, from the left. */
  slotNumber: number;
  dimensions: Dimensions;
}

export function validateShelfStructure(structure: ShelfStructure): DomainError[] {
  const errors = [
    ...requirePositive('Shelf width', structure.widthCm),
    ...requirePositive('Shelf depth', structure.depthCm),
  ];
  if (structure.levels.length === 0) {
    errors.push(domainError('INVALID_VALUE', 'A shelf needs at least one level.'));
  }

  structure.levels.forEach((level, index) => {
    const label = `Level ${index + 1}`;
    errors.push(...requirePositive(`${label} height`, level.heightCm));
    if (level.slots.length === 0) {
      errors.push(domainError('INVALID_VALUE', `${label} needs at least one slot.`));
    }
    level.slots.forEach((slot, slotIndex) => {
      errors.push(...requirePositive(`${label}, slot ${slotIndex + 1} width`, slot.widthCm));
    });
    const used = level.slots.reduce((sum, slot) => sum + slot.widthCm, 0);
    if (used > structure.widthCm + EPSILON_CM) {
      errors.push(
        domainError(
          'LEVEL_TOO_WIDE',
          `${label} slots add up to ${formatCm(used)} cm but the shelf is ${formatCm(structure.widthCm)} cm wide.`,
        ),
      );
    }
  });
  return errors;
}

/** Every slot of a shelf with its position and full dimensions. */
export function locateSlots(shelf: Pick<Shelf, 'depthCm' | 'levels'>): LocatedSlot[] {
  return shelf.levels.flatMap((level, levelIndex) =>
    level.slots.map((slot, slotIndex) => ({
      slot,
      level,
      levelNumber: levelIndex + 1,
      slotNumber: slotIndex + 1,
      dimensions: { widthCm: slot.widthCm, heightCm: level.heightCm, depthCm: shelf.depthCm },
    })),
  );
}

export function formatCm(value: number): string {
  return String(Math.round(value * 100) / 100);
}
