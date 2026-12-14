import type { SwitchingCoefficientSamples } from "./switching-waveform"

/** Measure the maximum coefficient error introduced by holding a tail. */
export function getHoldError({
  coefficientSamples,
  index,
}: {
  coefficientSamples: SwitchingCoefficientSamples
  index: number
}): number {
  const [, heldPullup, heldPulldown] = coefficientSamples[index]
  let maxError = 0
  for (const [, pullup, pulldown] of coefficientSamples.slice(index))
    maxError = Math.max(
      maxError,
      Math.abs(pullup - heldPullup),
      Math.abs(pulldown - heldPulldown),
    )
  return maxError
}
