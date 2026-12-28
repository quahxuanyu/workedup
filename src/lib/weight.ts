import type { Enums } from './database.types'

// The database always stores kilograms. These convert at the edges: when showing a weight
// and when saving one the user typed. So changing the unit in Profile re-displays the same
// weight, and never changes what it means.

export type WeightUnit = Enums<'weight_unit'>

const LB_PER_KG = 2.2046226218

const round = (n: number, step: number) => Math.round(n / step) * step

/** A stored weight as a number in the user's unit, e.g. 60 -> 60 (kg) or 132.3 (lb). */
export function fromKg(kg: number, unit: WeightUnit): number {
  if (unit === 'kg') return kg
  const lb = kg * LB_PER_KG
  // Storing 2 decimals of kg moves a pound value by up to 0.011. Snap back to the quarter
  // pound that was typed (135, 47.5, 46.25); a true conversion gets 1 decimal.
  const quarter = round(lb, 0.25)
  return Math.abs(lb - quarter) <= 0.012 ? quarter : Number(lb.toFixed(1))
}

/** A weight typed in the user's unit, as kilograms with the 2 decimals the column holds. */
export function toKg(weight: number, unit: WeightUnit): number {
  return unit === 'kg' ? weight : Number((weight / LB_PER_KG).toFixed(2))
}
