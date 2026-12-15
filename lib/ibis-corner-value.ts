import type { IbisCorner, IbisRange } from "./types"

const COLUMN = { typical: 0, minimum: 1, maximum: 2 } as const

/** A corner's value; an `NA` minimum or maximum uses the typical value, the usual reading of `NA` in IBIS. */
export function ibisCornerValue<T>(
  values: IbisRange<T> | undefined,
  corner: IbisCorner,
): T | null {
  const value = values?.[COLUMN[corner]]
  if (value !== null && value !== undefined) return value
  return values?.[COLUMN.typical] ?? null
}
