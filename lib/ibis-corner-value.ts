import type { IbisCorner, IbisRange } from "./types"

const COLUMN = { typical: 0, minimum: 1, maximum: 2 } as const

/**
 * A corner's value. IBIS requires the typical column, so a value without one
 * has no value at any corner; an `NA` minimum or maximum uses the typical one.
 */
export function ibisCornerValue<T>({
  values,
  corner,
}: {
  values: IbisRange<T> | undefined
  corner: IbisCorner
}): T | null {
  if (!values) return null
  const typical = values[COLUMN.typical]
  if (typical === null) return null
  return values[COLUMN[corner]] ?? typical
}
