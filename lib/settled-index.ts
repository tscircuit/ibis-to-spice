/** Earliest sample whose entire suffix stays in tolerance; a late excursion resets the window. */
export function settledIndex({
  deviations,
  limit,
}: {
  deviations: number[]
  limit: number
}): number {
  let index = deviations.length
  while (index > 0 && deviations[index - 1] <= limit) index--
  return index
}
