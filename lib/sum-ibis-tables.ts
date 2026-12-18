import type { IbisRange, IbisTable } from "./types"

/**
 * A table's current in one corner column at voltage `x`: linear between
 * samples, and the end current outside the table, as the converter's bounded
 * pwl() reads it.
 */
function currentAt({
  table,
  x,
  column,
}: {
  table: IbisTable
  x: number
  column: 1 | 2 | 3
}): number | null {
  if (x <= table[0][0]) return table[0][column]
  const last = table[table.length - 1]
  if (x >= last[0]) return last[column]
  for (let i = 1; i < table.length; i++) {
    const [x1] = table[i]
    if (x > x1) continue
    const [x0] = table[i - 1]
    const y0 = table[i - 1][column]
    const y1 = table[i][column]
    if (y0 === null || y1 === null) return null
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0)
  }
  return last[column]
}

/** True when every row of `table` has a current in `column`. */
function hasColumn({
  table,
  column,
}: {
  table: IbisTable
  column: 1 | 2 | 3
}): boolean {
  return table.every((row) => row[column] !== null)
}

/**
 * The sum of I-V tables that share a reference, sampled on the union of their
 * voltages. Each table holds its end current outside its own range, so the sum
 * matches the converter's reading of each table separately. A corner column
 * that any table leaves as NA is NA in the sum.
 */
export function sumIbisTables({ tables }: { tables: IbisTable[] }): IbisTable {
  const voltages = [
    ...new Set(tables.flatMap((table) => table.map((row) => row[0]))),
  ].sort((a, b) => a - b)
  const columns = [1, 2, 3] as const
  const complete = columns.map((column) =>
    tables.every((table) => hasColumn({ table, column })),
  )
  return voltages.map((x) => {
    const currents = columns.map((column, index) => {
      if (!complete[index]) return null
      let total = 0
      for (const table of tables) total += currentAt({ table, x, column })!
      return total
    }) as IbisRange
    return [x, ...currents]
  })
}
