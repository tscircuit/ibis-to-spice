import { expect, test } from "bun:test"
import { clockWeights, type ConvertedBuffer } from "../lib"

const buffer = {
  weights: {
    rising: [
      [0, 0, 1],
      [1e-9, 0.5, 0.5],
      [2e-9, 1, 0],
    ],
    falling: [
      [0, 1, 0],
      [1e-9, 0.5, 0.5],
      [2e-9, 0, 1],
    ],
  },
} as ConvertedBuffer

test("clockWeights interpolates the final knot when duration truncates a rising edge", () => {
  const samples = clockWeights(buffer, {
    type: "clock",
    period: "6ns",
    duration: "1.5ns",
  })

  expect(samples).toHaveLength(3)
  expect(samples[0]).toEqual([0, 0, 1])
  expect(samples[1]).toEqual([1e-9, 0.5, 0.5])
  expect(samples[2][0]).toBeCloseTo(1.5e-9, 15)
  expect(samples[2][1]).toBeCloseTo(0.75, 12)
  expect(samples[2][2]).toBeCloseTo(0.25, 12)
})

test("clockWeights interpolates the final knot when duration truncates a later falling edge", () => {
  const samples = clockWeights(buffer, {
    type: "clock",
    period: "6ns",
    duration: "4.5ns",
  })

  const last = samples.at(-1)!
  expect(last[0]).toBeCloseTo(4.5e-9, 15)
  expect(last[1]).toBeCloseTo(0.25, 12)
  expect(last[2]).toBeCloseTo(0.75, 12)
  for (let i = 1; i < samples.length; i++) {
    expect(samples[i][0]).toBeGreaterThan(samples[i - 1][0])
  }
})

test("clockWeights does not duplicate the final timestamp when duration lands on an interior knot", () => {
  const samples = clockWeights(buffer, {
    type: "clock",
    period: "6ns",
    duration: "1ns",
  })

  expect(samples).toEqual([
    [0, 0, 1],
    [1e-9, 0.5, 0.5],
  ])
})
