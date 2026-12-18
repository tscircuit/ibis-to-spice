import { IbisError } from "./parse-ibis"
import type {
  IbisConversionMetadata,
  IbisModelDefinition,
  IbisPackageDieRails,
} from "./types"

/** Validated die rail connection, ball counts and die rail voltages, and whether they change the output. */
export interface PackageRailOptions {
  dieRails: IbisPackageDieRails
  ballCounts: Record<string, number>
  dieRailVoltages: Record<string, number>
  /** True when the options keep the default package network. */
  isDefault: boolean
  /** Present when any option is set; part of the subcircuit name. */
  identity?: {
    dieRails: IbisPackageDieRails
    ballCounts: Array<[string, number]>
    /** Present only when a die rail voltage is set, so other names are unchanged. */
    dieRailVoltages?: Array<[string, number]>
  }
}

/**
 * Check packageDieRails, packageBallCounts and dieRailVoltages. A ball count
 * must be a positive integer on a mapped rail pin. A die rail voltage must be
 * finite, on a port a buffer uses as a reference, and needs the vendor package
 * with ideal die biases.
 */
export function resolvePackageRailOptions({
  definition,
  packageData,
  bufferReferencePorts,
}: {
  definition: IbisModelDefinition
  packageData: IbisConversionMetadata["packageData"]
  bufferReferencePorts: string[]
}): PackageRailOptions {
  const dieRails = definition.packageDieRails || "ideal-bias"
  if (dieRails !== "ideal-bias" && dieRails !== "package")
    throw new IbisError(
      "invalid_die_rails",
      `packageDieRails must be "ideal-bias" or "package", not ${String(dieRails)}`,
    )
  const ballCounts = definition.packageBallCounts || {}
  const entries = Object.entries(ballCounts).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  for (const [physicalPin, count] of entries) {
    if (!Number.isSafeInteger(count) || count < 1)
      throw new IbisError(
        "invalid_ball_count",
        `${physicalPin}: ball count must be a positive integer, not ${count}`,
      )
    const mapped = packageData.mappedPins.find(
      (pin) => pin.physicalPin === physicalPin,
    )
    if (mapped?.role !== "reference")
      throw new IbisError(
        "invalid_ball_count",
        `${physicalPin}: ball counts apply to mapped power, ground or reference rail pins`,
      )
  }
  const dieRailVoltages = definition.dieRailVoltages || {}
  const voltageEntries = Object.entries(dieRailVoltages).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  for (const [port, volts] of voltageEntries) {
    if (!Number.isFinite(volts))
      throw new IbisError(
        "invalid_die_rail_voltage",
        `${port}: die rail voltage must be a finite number, not ${volts}`,
      )
    if (!bufferReferencePorts.includes(port))
      throw new IbisError(
        "invalid_die_rail_voltage",
        `${port}: die rail voltages apply to ports a buffer uses as a reference`,
      )
    if (definition.packagePolicy !== "vendor")
      throw new IbisError(
        "invalid_die_rail_voltage",
        `${port}: die rail voltages need packagePolicy "vendor"`,
      )
    if (dieRails === "package")
      throw new IbisError(
        "invalid_die_rail_voltage",
        `${port}: die rail voltages need packageDieRails "ideal-bias"`,
      )
  }
  const isDefault = dieRails === "ideal-bias" && entries.length === 0
  const result: PackageRailOptions = {
    dieRails,
    ballCounts,
    dieRailVoltages,
    isDefault,
  }
  if (isDefault && voltageEntries.length === 0) return result
  result.identity = { dieRails, ballCounts: entries }
  if (voltageEntries.length > 0)
    result.identity.dieRailVoltages = voltageEntries
  return result
}
