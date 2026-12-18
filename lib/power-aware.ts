import { IbisError } from "./parse-ibis"
import type {
  IbisBuffer,
  IbisConversionMetadata,
  IbisPackageRails,
} from "./types"

/** The power-aware keywords a buffer gives, in IBIS spelling. */
export function powerAwareKeywords(buffer: IbisBuffer): string[] {
  const keywords: string[] = []
  if (buffer.powerAware?.issoPullup) keywords.push("[ISSO PU]")
  if (buffer.powerAware?.issoPulldown) keywords.push("[ISSO PD]")
  if (buffer.waveforms.some((waveform) => waveform.compositeCurrent))
    keywords.push("[Composite Current]")
  return keywords
}

/** The warning for a power-aware driver whose rails are terminals the caller drives. */
export function powerAwareWarning({
  model,
  keywords,
}: {
  model: string
  keywords: string[]
}): string {
  return `${model}: ${keywords.join(", ")} not applied; the driver is exact only while the supply on its pullup and pulldown rail terminals holds its nominal voltage`
}

/**
 * [ISSO PU], [ISSO PD] and [Composite Current] describe how a driver responds
 * to its rails moving. The converter does not apply them, which is exact
 * only while the pullup and pulldown die rails of a driving buffer hold their
 * nominal voltages. A die rail pinned by an ideal VDIE source holds it. A die
 * rail that is a subcircuit terminal holds whatever the caller connects, so
 * it is accepted with a warning. A die rail behind a package branch without
 * VDIE moves with switching current, so the conversion is refused.
 */
export function checkPowerAwareRails({
  pins,
  buffers,
  packageRails,
}: {
  pins: IbisConversionMetadata["pins"]
  buffers: IbisBuffer[]
  packageRails: IbisPackageRails
}): string[] {
  const warnings: string[] = []
  for (const [index, pin] of pins.entries()) {
    if (pin.runState.mode !== "output" || !pin.runState.enabled) continue
    const keywords = powerAwareKeywords(buffers[index])
    if (keywords.length === 0) continue
    let usesTerminal = false
    for (const role of ["pullup", "pulldown"] as const) {
      const port = pin.references[role]
      const rail = packageRails.railPins.find((entry) => entry.port === port)
      if (!rail || rail.dieNode === rail.subcircuitPort) {
        usesTerminal = true
        continue
      }
      if (rail.dieBiasSource !== undefined) continue
      throw new IbisError(
        "unsupported_power_aware",
        `${pin.model}: ${keywords.join(", ")} cannot be applied, and the ${role} die rail of ${pin.port} (${port}) moves behind its package with no ideal die bias; use packageDieRails "ideal-bias" with a resistive rail package, or a model without power-aware data`,
      )
    }
    if (usesTerminal)
      warnings.push(powerAwareWarning({ model: pin.model, keywords }))
  }
  return [...new Set(warnings)]
}
