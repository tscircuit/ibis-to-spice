import type { SwitchingCoefficientSamples } from "./switching-waveform"

/** Append one measured edge and interpolate a final sample if the capture ends between knots. */
export function captureEdge({
  coefficients,
  start,
  stop,
}: {
  coefficients: SwitchingCoefficientSamples
  start: number
  stop: number
}): SwitchingCoefficientSamples {
  const points: SwitchingCoefficientSamples = []
  for (const [index, [time, ku, kd]] of coefficients.entries()) {
    const absolute = start + time
    if (absolute > stop) {
      if (points.at(-1)?.[0] !== stop && index > 0) {
        const [previousTime, previousKu, previousKd] = coefficients[index - 1]
        const fraction = (stop - start - previousTime) / (time - previousTime)
        points.push([
          stop,
          previousKu + fraction * (ku - previousKu),
          previousKd + fraction * (kd - previousKd),
        ])
      }
      break
    }
    // Multiple relative times can round to the same absolute time.
    if (points.at(-1)?.[0] !== absolute) points.push([absolute, ku, kd])
  }
  return points
}
