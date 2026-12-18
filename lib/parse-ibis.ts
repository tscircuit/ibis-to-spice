import { lines, sections, type Section } from "./ibis-sections"
import { parsePackageModel } from "./package-model"
import { sumIbisTables } from "./sum-ibis-tables"
import type {
  IbisAddedSubmodel,
  IbisBuffer,
  IbisCapacitanceByRail,
  IbisComponent,
  IbisDocument,
  IbisRampRatio,
  IbisRange,
  IbisReceiverThresholds,
  IbisTable,
  IbisWaveform,
} from "./types"

export class IbisError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message)
    this.name = "IbisError"
  }
}

export function ibisNumber(token: string): number | null {
  if (/^na$/i.test(token)) return null
  const match = token.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(.*)$/i)
  if (!match)
    throw new IbisError(
      "invalid_number",
      `Invalid IBIS numeric value: ${token}`,
    )
  const scales: Record<string, number> = {
    T: 1e12,
    G: 1e9,
    M: 1e6,
    k: 1e3,
    m: 1e-3,
    u: 1e-6,
    n: 1e-9,
    p: 1e-12,
    f: 1e-15,
  }
  const suffix = match[2]
  if (!/^[TGMkmunpf]?(?:V|A|[Oo]hms?|F|H|[sS])?$/.test(suffix))
    throw new IbisError(
      "invalid_number",
      `Unsupported IBIS numeric suffix: ${token}`,
    )
  // Units such as V, A, ohms, F, H and s (or S) may follow a scale prefix.
  const factor = scales[suffix[0]] ?? 1
  const value = Number(match[1]) * factor
  if (!Number.isFinite(value))
    throw new IbisError("invalid_number", `Non-finite IBIS value: ${token}`)
  return value
}

export function cornerValue(
  values: IbisRange | undefined,
  corner: "typical" | "minimum" | "maximum",
  field: string,
): number {
  const value = values?.[{ typical: 0, minimum: 1, maximum: 2 }[corner]]
  if (value === null || value === undefined)
    throw new IbisError("missing_corner", `${field} has no ${corner} value`)
  return value
}

function range(tokens: string[]): IbisRange {
  return [0, 1, 2].map((index) =>
    ibisNumber(tokens[index] ?? "NA"),
  ) as IbisRange
}

function rampRatio(token?: string): IbisRampRatio | null {
  const [voltageToken, timeToken, extra] = token?.split("/") ?? []
  if (!voltageToken || !timeToken || extra !== undefined) return null
  const voltage = ibisNumber(voltageToken)
  const timeSeconds = ibisNumber(timeToken)
  if (voltage === null || timeSeconds === null) return null
  return { voltage, timeSeconds }
}

function rampRange(tokens: string[] = []): IbisRange<IbisRampRatio> {
  const [typical, minimum, maximum] = tokens
  return [rampRatio(typical), rampRatio(minimum), rampRatio(maximum)]
}

function table(section: Section): IbisTable {
  const rows = lines(section.body)
    .filter((line) => /^[+\-.\d]/.test(line))
    .map((line) => {
      const tokens = line.split(/\s+/)
      if (tokens.length < 4)
        throw new IbisError("invalid_table", `Incomplete ${section.key} row`)
      const x = ibisNumber(tokens[0])
      if (x === null)
        throw new IbisError(
          "invalid_table",
          `Missing ${section.key} coordinate`,
        )
      return [x, ...range(tokens.slice(1))] as [number, ...IbisRange]
    })
  if (rows.length < 2)
    throw new IbisError(
      "invalid_table",
      `${section.key} needs at least two samples`,
    )
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] <= rows[i - 1][0])
      throw new IbisError(
        "invalid_table",
        `${section.key} sample coordinates must increase`,
      )
  }
  return rows
}
function parameters(section: Section): Record<string, string[]> {
  return Object.fromEntries(
    lines(section.body)
      .filter((line) => !/^[+\-.\d]/.test(line))
      .map((line) => {
        const [key, ...tokens] = line.replace(/=/g, " ").split(/\s+/)
        return [key.toLowerCase(), tokens]
      }),
  )
}

/** C_comp for each corner, and its split parts when the model gives them. */
export interface DieCapacitance {
  capacitance: IbisRange
  capacitanceByRail?: IbisCapacitanceByRail
}

const SPLIT_C_COMP_FIELDS: Record<string, keyof IbisCapacitanceByRail> = {
  c_comp_pullup: "pullup",
  c_comp_pulldown: "pulldown",
  c_comp_power_clamp: "powerClamp",
  c_comp_gnd_clamp: "groundClamp",
}

/** Add ranges column by column; a column any part leaves as NA is NA. */
function sumRanges(ranges: IbisRange[]): IbisRange {
  return [0, 1, 2].map((index) => {
    let total = 0
    for (const values of ranges) {
      const value = values[index]
      if (value === null) return null
      total += value
    }
    return total
  }) as IbisRange
}

/**
 * Read C_comp, or the split C_comp_* parameters. When the split parameters
 * are given they are used, and `capacitance` is their sum, the die
 * capacitance the pad sees while every rail is at a fixed voltage.
 */
function dieCapacitance({
  name,
  fields,
}: {
  name: string
  fields: Record<string, string[]>
}): DieCapacitance {
  const capacitanceByRail: IbisCapacitanceByRail = {}
  for (const key of Object.keys(fields)) {
    if (!key.startsWith("c_comp_")) continue
    const rail = SPLIT_C_COMP_FIELDS[key]
    if (!rail)
      throw new IbisError(
        "unsupported_feature",
        `${name}: ${key} is not a split C_comp parameter`,
      )
    capacitanceByRail[rail] = range(fields[key])
  }
  const parts = Object.values(capacitanceByRail)
  if (parts.length === 0) return { capacitance: range(fields.c_comp ?? []) }
  return { capacitance: sumRanges(parts), capacitanceByRail }
}

/**
 * [C Comp Corner] gives C_comp, or its split parts, for the typ, slow and
 * fast corners, the same columns the converter's typical, minimum and
 * maximum corners read. It takes precedence over the C_comp parameters
 * under [Model], whose minimum and maximum columns are the smallest and
 * largest values instead.
 */
function cCompCorner({
  name,
  section,
}: {
  name: string
  section: Section
}): DieCapacitance {
  const fields = parameters(section)
  if (!Object.keys(fields).some((key) => key.startsWith("c_comp")))
    throw new IbisError(
      "invalid_c_comp_corner",
      `${name}: [C Comp Corner] has no C_comp row`,
    )
  return dieCapacitance({ name, fields })
}

/** Read [Receiver Thresholds]; a field given as NA is left out. */
function receiverThresholds({
  name,
  section,
}: {
  name: string
  section: Section
}): IbisReceiverThresholds {
  const thresholds: IbisReceiverThresholds = { values: {} }
  for (const [key, tokens] of Object.entries(parameters(section))) {
    if (!tokens[0])
      throw new IbisError(
        "invalid_receiver_thresholds",
        `${name}: [Receiver Thresholds] ${key} has no value`,
      )
    if (key === "reference_supply") {
      thresholds.referenceSupply = tokens[0].toLowerCase()
      continue
    }
    const value = ibisNumber(tokens[0])
    if (value === null) continue
    thresholds.values[key] = value
  }
  return thresholds
}

/** The static clamp tables of a Dynamic_clamp [Submodel]. */
interface ClampSubmodel {
  powerClamp?: IbisTable
  groundClamp?: IbisTable
}

/**
 * Read a [Submodel] that is a Dynamic_clamp with only static [POWER Clamp]
 * and [GND Clamp] tables, such as on-die termination. Pulse tables, other
 * submodel types and other keywords are refused.
 */
function parseClampSubmodel({
  name,
  text,
}: {
  name: string
  text: string
}): ClampSubmodel {
  const [head, ...rest] = sections(text)
  const type = parameters(head).submodel_type?.[0]?.toLowerCase()
  if (type !== "dynamic_clamp")
    throw new IbisError(
      "unsupported_submodel",
      `${name}: Submodel_type ${type ?? "(missing)"} is not supported; only Dynamic_clamp`,
    )
  const submodel: ClampSubmodel = {}
  for (const section of rest) {
    if (section.key === "power clamp") {
      submodel.powerClamp = table(section)
      continue
    }
    if (section.key === "gnd clamp") {
      submodel.groundClamp = table(section)
      continue
    }
    throw new IbisError(
      "unsupported_submodel",
      `${name}: [${section.key}] in a submodel is not supported; only static clamp tables`,
    )
  }
  if (!submodel.powerClamp && !submodel.groundClamp)
    throw new IbisError(
      "unsupported_submodel",
      `${name}: submodel has no clamp table`,
    )
  return submodel
}

/** Read the rows of an [Add Submodel] keyword. */
function addedSubmodels({
  name,
  section,
}: {
  name: string
  section: Section
}): IbisAddedSubmodel[] {
  return lines(section.body).map((line) => {
    const [submodel, modeToken] = line.split(/\s+/)
    const mode = modeToken?.toLowerCase()
    if (mode !== "non-driving" && mode !== "all")
      throw new IbisError(
        "unsupported_submodel",
        `${name}: [Add Submodel] ${submodel} mode ${modeToken ?? "(missing)"} is not supported; only Non-Driving or All`,
      )
    return { name: submodel, mode }
  })
}

/**
 * An Input model never drives, so a Non-Driving or All submodel is always
 * active: its clamp currents add to the model's own clamp tables, which
 * share their references. Other model types are refused, because whether a
 * Non-Driving submodel is active depends on whether the buffer drives.
 */
function withSubmodelClamps({
  buffer,
  submodels,
  submodelText,
}: {
  buffer: IbisBuffer
  submodels: IbisAddedSubmodel[]
  submodelText: Record<string, string>
}): IbisBuffer {
  if (buffer.type !== "input")
    throw new IbisError(
      "unsupported_submodel",
      `${buffer.name}: [Add Submodel] is supported only for Input models, not Model_type ${buffer.type}`,
    )
  const power: IbisTable[] = []
  const ground: IbisTable[] = []
  if (buffer.powerClamp) power.push(buffer.powerClamp)
  if (buffer.groundClamp) ground.push(buffer.groundClamp)
  for (const added of submodels) {
    const text = submodelText[added.name]
    if (!text)
      throw new IbisError(
        "missing_submodel",
        `${buffer.name}: [Submodel] ${added.name} was not found`,
      )
    const submodel = parseClampSubmodel({ name: added.name, text })
    if (submodel.powerClamp) power.push(submodel.powerClamp)
    if (submodel.groundClamp) ground.push(submodel.groundClamp)
  }
  const next: IbisBuffer = { ...buffer, submodels }
  if (power.length > 0) next.powerClamp = sumIbisTables({ tables: power })
  if (ground.length > 0) next.groundClamp = sumIbisTables({ tables: ground })
  return next
}

/**
 * Attach a [Composite Current] table to the waveform it follows. It belongs
 * to the [Rising Waveform] or [Falling Waveform] directly above it.
 */
function compositeCurrent({
  name,
  previous,
  buffer,
  section,
}: {
  name: string
  previous: string
  buffer: IbisBuffer
  section: Section
}) {
  const waveform = buffer.waveforms.at(-1)
  if (
    !waveform ||
    !["rising waveform", "falling waveform"].includes(previous)
  )
    throw new IbisError(
      "invalid_composite_current",
      `${name}: [Composite Current] must follow a [Rising Waveform] or [Falling Waveform]`,
    )
  waveform.compositeCurrent = table(section)
}

function parseBuffer({
  name,
  text,
  submodelText,
}: {
  name: string
  text: string
  submodelText: Record<string, string>
}): IbisBuffer {
  const parsed = sections(text)
  const first = parameters(parsed[0])
  const die = dieCapacitance({ name, fields: first })
  const buffer: IbisBuffer = {
    name,
    type: first.model_type?.[0]?.toLowerCase() ?? "",
    polarity: first.polarity?.[0]?.toLowerCase() as IbisBuffer["polarity"],
    enable: first.enable?.[0]?.toLowerCase() as IbisBuffer["enable"],
    capacitance: die.capacitance,
    waveforms: [],
  }
  if (die.capacitanceByRail) buffer.capacitanceByRail = die.capacitanceByRail
  if (buffer.polarity && !["inverting", "non-inverting"].includes(buffer.polarity))
    throw new IbisError("unsupported_polarity", `${name}: unsupported Polarity ${buffer.polarity}`)
  if (buffer.enable && !["active-high", "active-low"].includes(buffer.enable))
    throw new IbisError("unsupported_enable", `${name}: unsupported Enable ${buffer.enable}`)
  const scalarFields: Record<string, keyof IbisBuffer> = {
    "voltage range": "voltage",
    "pullup reference": "pullupReference",
    "pulldown reference": "pulldownReference",
    "power clamp reference": "powerClampReference",
    "gnd clamp reference": "groundClampReference",
    "external reference": "externalReference",
  }
  const tables: Record<string, keyof IbisBuffer> = {
    pullup: "pullup",
    pulldown: "pulldown",
    "power clamp": "powerClamp",
    "gnd clamp": "groundClamp",
  }
  const submodels: IbisAddedSubmodel[] = []
  let previousKey = ""
  for (const section of parsed) {
    const supported = [
      "model",
      "model spec",
      "voltage range",
      "temperature range",
      "pullup reference",
      "pulldown reference",
      "power clamp reference",
      "gnd clamp reference",
      "external reference",
      "pullup",
      "pulldown",
      "power clamp",
      "gnd clamp",
      "rising waveform",
      "falling waveform",
      "ramp",
      "c comp corner",
      "receiver thresholds",
      "add submodel",
      "isso pu",
      "isso pd",
      "composite current",
      "end model data",
    ]
    if (!supported.includes(section.key))
      throw new IbisError(
        "unsupported_feature",
        `${name}: [${section.key}] is not supported`,
      )
    if (scalarFields[section.key])
      (buffer as unknown as Record<string, unknown>)[
        scalarFields[section.key]
      ] = range(section.argument.split(/\s+/))
    if (tables[section.key])
      (buffer as unknown as Record<string, unknown>)[tables[section.key]] =
        table(section)
    if (section.key === "c comp corner") {
      const corners = cCompCorner({ name, section })
      buffer.capacitance = corners.capacitance
      delete buffer.capacitanceByRail
      if (corners.capacitanceByRail)
        buffer.capacitanceByRail = corners.capacitanceByRail
    }
    if (section.key === "isso pu" || section.key === "isso pd") {
      const field = section.key === "isso pu" ? "issoPullup" : "issoPulldown"
      buffer.powerAware = { ...buffer.powerAware, [field]: table(section) }
    }
    if (section.key === "composite current")
      compositeCurrent({ name, previous: previousKey, buffer, section })
    previousKey = section.key
    if (section.key === "add submodel")
      submodels.push(...addedSubmodels({ name, section }))
    if (section.key === "receiver thresholds")
      buffer.receiverThresholds = receiverThresholds({ name, section })
    if (section.key === "ramp") {
      const fields = parameters(section)
      buffer.ramp = {
        rising: rampRange(fields["dv/dt_r"]),
        falling: rampRange(fields["dv/dt_f"]),
      }
      const loadOhms = ibisNumber(fields.r_load?.[0] ?? "NA")
      if (loadOhms !== null) buffer.ramp.loadOhms = loadOhms
    }
    if (["rising waveform", "falling waveform"].includes(section.key)) {
      const fields = parameters(section)
      for (const field of [
        "c_fixture",
        "l_fixture",
        "r_dut",
        "l_dut",
        "c_dut",
      ]) {
        if (fields[field] && ibisNumber(fields[field][0]) !== 0)
          throw new IbisError(
            "unsupported_fixture",
            `${name}: nonzero ${field} is not supported`,
          )
      }
      const resistance = ibisNumber(fields.r_fixture?.[0] ?? "NA")
      const fixture = ibisNumber(fields.v_fixture?.[0] ?? "NA")
      if (resistance === null || resistance <= 0 || fixture === null)
        throw new IbisError(
          "invalid_fixture",
          `${name}: resistive fixture values are required`,
        )
      const waveform: IbisWaveform = {
        kind: section.key.startsWith("rising") ? "rising" : "falling",
        resistance,
        fixtureVoltage: [
          fixture,
          ibisNumber(fields.v_fixture_min?.[0] ?? String(fixture)),
          ibisNumber(fields.v_fixture_max?.[0] ?? String(fixture)),
        ],
        data: table(section).map(([time, typical, minimum, maximum]) => {
          if (typical === null)
            throw new IbisError(
              "missing_corner",
              `${name}: ${section.key} sample at ${time} s has no typical value`,
            )
          return [time, typical, minimum, maximum]
        }),
      }
      buffer.waveforms.push(waveform)
    }
  }
  if (submodels.length === 0) return buffer
  return withSubmodelClamps({ buffer, submodels, submodelText })
}

/** Parse metadata once, then parse only selected buffers; large vendor files stay usable. */
export function parseIbis(text: string): IbisDocument {
  text = text.replace(/^\uFEFF/, "")
  for (const declaration of text.matchAll(
    /^[ \t]*\[comment[ _]char\]\s*(.)_char/gim,
  ))
    if (declaration[1] !== "|")
      throw new IbisError(
        "unsupported_feature",
        "Non-pipe IBIS comment characters are not supported",
      )
  if (
    !/^[ \t]*\[ibis[ _]ver\]/im.test(text) ||
    /<html|<!doctype/i.test(text.slice(0, 512))
  )
    throw new IbisError("invalid_ibis", "Expected an IBIS text file")
  const headers = [
    ...text.matchAll(
      /^[ \t]*\[(component|model|model[ _]selector|submodel|define[ _]package[ _]model|end)\][ \t]*([^\r\n]*)/gim,
    ),
  ]
  const components: Record<string, IbisComponent> = Object.create(null)
  const selectors: Record<string, string[]> = Object.create(null)
  const modelText: Record<string, string> = Object.create(null)
  const submodelText: Record<string, string> = Object.create(null)
  const packageDefinitions = new Map<string, string[]>()
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i]
    const key = header[1].toLowerCase().replace(/_/g, " "),
      name = header[2].split("|")[0].trim()
    const block = text.slice(
      header.index!,
      headers[i + 1]?.index ?? text.length,
    )
    if (key === "define package model") {
      const definitions = packageDefinitions.get(name) || []
      packageDefinitions.set(name, [...definitions, block])
    }
    if (key === "model") {
      if (modelText[name])
        throw new IbisError("duplicate_model", `Duplicate IBIS buffer: ${name}`)
      modelText[name] = block
    }
    if (key === "submodel") {
      if (submodelText[name])
        throw new IbisError(
          "duplicate_submodel",
          `Duplicate IBIS submodel: ${name}`,
        )
      submodelText[name] = block
    }
    if (key === "model selector")
      selectors[name] = lines(block.slice(header[0].length)).map(
        (line) => line.split(/\s+/)[0],
      )
    if (key === "component") {
      const component: IbisComponent = {
        name,
        pins: Object.create(null),
        package: {},
        differentialPins: [],
        pinMapping: Object.create(null),
        unsupportedFeatures: [],
      }
      for (const section of sections(block)) {
        if (["series pin mapping", "series switch groups", "external circuit", "circuit call", "driver schedule", "node declarations"].includes(section.key))
          component.unsupportedFeatures!.push(section.key)
        if (section.key === "diff pin")
          for (const line of lines(section.body)) {
            const [pin, invertedPin, voltage, ...delay] = line.split(/\s+/)
            if (!invertedPin || voltage === undefined)
              throw new IbisError("invalid_diff_pin", `${name}: incomplete [Diff Pin] row`)
            component.differentialPins.push({ pin, invertedPin, voltage: ibisNumber(voltage), delay: range(delay) })
          }
        if (section.key === "pin mapping") {
          const columns = section.argument.toLowerCase().split(/\s+/)
          for (const line of lines(section.body)) {
            const tokens = line.split(/\s+/), pin = tokens[0]
            const value = (field: string) => {
              const index = columns.indexOf(field), token = index < 0 ? undefined : tokens[index + 1]
              return token && !/^nc$/i.test(token) ? token : undefined
            }
            component.pinMapping[pin] = { pullup: value("pullup_ref"), pulldown: value("pulldown_ref"), powerClamp: value("power_clamp_ref"), groundClamp: value("gnd_clamp_ref"), external: value("ext_ref") }
          }
        }
        if (section.key === "package model")
          component.coupledPackage = section.argument
        if (section.key === "package") {
          const fields = parameters(section)
          for (const [field, property] of [
            ["r_pkg", "resistance"],
            ["l_pkg", "inductance"],
            ["c_pkg", "capacitance"],
          ] as const)
            if (fields[field])
              component.package[property] = range(fields[field])
        }
        if (section.key === "pin")
          for (const line of lines(section.body)) {
            const tokens = line.split(/\s+/)
            const [pin, signal, model] = tokens
            const columns = section.argument.toLowerCase().split(/\s+/)
            const value = (field: string) =>
              columns.includes(field)
                ? tokens[columns.indexOf(field) + 1]
                : undefined
            const r = value("r_pin"),
              l = value("l_pin"),
              c = value("c_pin")
            if (!model)
              throw new IbisError(
                "invalid_pin",
                `Incomplete pin row in ${name}`,
              )
            if (component.pins[pin]) throw new IbisError("duplicate_pin", `Duplicate physical pin ${pin} in ${name}`)
            component.pins[pin] = {
              name: pin,
              signal,
              model,
              resistance: r ? (ibisNumber(r) ?? undefined) : undefined,
              inductance: l ? (ibisNumber(l) ?? undefined) : undefined,
              capacitance: c ? (ibisNumber(c) ?? undefined) : undefined,
            }
          }
      }
      components[name] = component
    }
  }
  return {
    version: text.match(/\[ibis[ _]ver\]\s*(\S+)/i)![1],
    components,
    selectors,
    modelNames: Object.keys(modelText),
    getPackageModel(name) {
      const definitions = packageDefinitions.get(name)
      if (!definitions) {
        throw new IbisError("invalid_package", `${name}: [Define Package Model] missing in IBIS source; external .pkg lookup is unsupported; scalar fallback is forbidden`)
      }
      if (definitions.length > 1) {
        throw new IbisError("invalid_package", `${name}: duplicate package definition`)
      }
      return parsePackageModel({ name, block: definitions[0] })
    },
    getBuffer(name) {
      if (!modelText[name])
        throw new IbisError(
          "missing_model",
          `IBIS buffer ${name} was not found`,
        )
      return parseBuffer({ name, text: modelText[name], submodelText })
    },
  }
}
