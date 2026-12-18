/**
 * Add IBIS 5.0 power-aware keywords to a driver model's text, as DDR4
 * controller and memory drivers give them: [ISSO PD] and [ISSO PU] tables
 * before [Ramp], and a [Composite Current] table after every waveform.
 * `spelling` picks "ISSO PD" or the underscore form "ISSO_PD"; both occur
 * in vendor files.
 */
export function withPowerAwareKeywords({
  source,
  isso = true,
  compositeCurrent = true,
  spelling = " ",
}: {
  source: string
  isso?: boolean
  compositeCurrent?: boolean
  spelling?: " " | "_"
}): string {
  let text = source
  if (isso)
    text = text.replace(
      "[Ramp]",
      [
        `[ISSO${spelling}PD]`,
        "| Voltage I(typ) I(min) I(max)",
        "-1.5 90m 85m 95m",
        "0 60m 57m 63m",
        "1.5 0 0 0",
        `[ISSO${spelling}PU]`,
        "| Voltage I(typ) I(min) I(max)",
        "-1.5 -90m -85m -95m",
        "0 -60m -57m -63m",
        "1.5 0 0 0",
        "[Ramp]",
      ].join("\n"),
    )
  if (compositeCurrent)
    text = text.replace(
      /\[(Rising|Falling) Waveform\][^[]*/g,
      (block, kind: string) =>
        `${block}[Composite Current]\n| time I(typ) I(min) I(max)\n` +
        `0n 1m 1m 1m\n0.4n ${kind === "Rising" ? 20 : 5}m 19m 21m\n4n 1m 1m 1m\n`,
    )
  return text
}

/** The warning for the fixture's driver with all three power-aware keywords. */
export const POWER_AWARE_WARNING =
  "driver: [ISSO PU], [ISSO PD], [Composite Current] not applied; the driver is exact only while the supply on its pullup and pulldown rail terminals holds its nominal voltage"

/** The message start of the refusal for the die-rail fixture's first driver. */
export const POWER_AWARE_REFUSAL =
  "driver: [ISSO PU], [ISSO PD], [Composite Current] cannot be applied, and the pullup die rail of DQ0 (VDD) moves behind its package with no ideal die bias"
