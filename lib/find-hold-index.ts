import {
  STEADY_STATE_TOLERANCE,
  type SwitchingCoefficientSamples,
} from "./switching-waveform"

/** Find the earliest cutoff whose held coefficients approximate the entire omitted suffix. */
export function findHoldIndex({
  coefficientSamples,
  timeSeconds,
}: {
  coefficientSamples: SwitchingCoefficientSamples
  timeSeconds: number
}): number {
  let minPullup = Infinity
  let maxPullup = -Infinity
  let minPulldown = Infinity
  let maxPulldown = -Infinity
  let cut = -1
  for (let index = coefficientSamples.length - 1; index >= 0; index--) {
    const [seconds, pullup, pulldown] = coefficientSamples[index]
    if (seconds < timeSeconds) break
    minPullup = Math.min(minPullup, pullup)
    maxPullup = Math.max(maxPullup, pullup)
    minPulldown = Math.min(minPulldown, pulldown)
    maxPulldown = Math.max(maxPulldown, pulldown)
    const holdError = Math.max(
      pullup - minPullup,
      maxPullup - pullup,
      pulldown - minPulldown,
      maxPulldown - pulldown,
    )
    if (holdError <= STEADY_STATE_TOLERANCE) cut = index
  }
  return cut
}
