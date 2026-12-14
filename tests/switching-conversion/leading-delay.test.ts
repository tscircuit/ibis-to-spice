import { test } from "bun:test"
import assert from "node:assert/strict"
import {
  convert,
  points,
  run,
  source,
  switchingInput,
} from "../fixtures/switching"

test("a delayed edge keeps its active samples at their measured times", () => {
  const text = source
    .split("\n")
    .map((line) => {
      const [first, ...rest] = line.split(" ")
      if (first === "0n") return line + "\n0.45n " + rest.join(" ")
      if (!first.endsWith("n") || !(Number(first.slice(0, -1)) > 0)) return line
      return [Number(first.slice(0, -1)) + 0.5 + "n", ...rest].join(" ")
    })
    .join("\n")
  const input = switchingInput()
  const next = run({ input, bits: "10", interval: "1ns" })
  const result = convert({ next, text })
  assert.ok(
    result.metadata.switchingTails?.every(
      (t) => Math.abs((t.maxLeadingOverlapSeconds ?? 0) - 0.3e-9) < 1e-20,
    ),
  )
  const reference = convert({
    next: run({ input, bits: "10", interval: "2ns" }),
    text,
  })
  for (const label of ["KU", "KD"] as const) {
    const samples = points({ text: result.source, label })
    const isolated = points({ text: reference.source, label })
    assert.ok(samples.every(([time], i) => !i || time > samples[i - 1][0]))
    let compared = 0
    for (const [time, value] of isolated) {
      if (time < 2.6e-9 || time > 3.31e-9) continue
      compared++
      assert.ok(
        samples.some(
          ([t, v]) => Math.abs(t - (time - 1e-9)) < 1e-20 && v === value,
        ),
      )
    }
    assert.ok(compared >= 3)
  }
  assert.throws(
    () =>
      convert({ next: run({ input, bits: "10", interval: "0.4ns" }), text }),
    /has not settled/,
  )
})
