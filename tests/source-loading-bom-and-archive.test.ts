import { expect, test } from "bun:test"
import { strToU8, zipSync } from "fflate"
import {
  createIbisModelResolver,
  loadIbisDefinitionSource,
  loadIbisSource,
  resolveIbisModel,
  sourceHash,
} from "../lib"

const bomIbisModelText = `\uFEFF[IBIS Ver] 4.2
[Component] Input
[Pin] signal_name model_name
1 IN A
[Model] A
Model_type Input
C_comp 1p 1p 1p
[Voltage Range] 1.5 1.4 1.6
[End]
`

test("resolveIbisModel and createIbisModelResolver preserve UTF-8 BOM hashes against raw source bytes", async () => {
  const rawBomBytes = new TextEncoder().encode(bomIbisModelText)
  const expectedSha256 = sourceHash(rawBomBytes)
  const modelUrl = "https://example.test/bom-model.ibs"
  const fakeFetch = async () =>
    new Response(Uint8Array.from(rawBomBytes).buffer)

  const resolvedModel = await resolveIbisModel(
    {
      sourceUrl: modelUrl,
      sha256: expectedSha256,
      component: "Input",
      pins: { IN: { pin: "1", mode: "input" } },
      power: { vdd: "VDD", vss: "GND" },
      packageModel: "none",
    },
    fakeFetch,
  )
  const resolver = createIbisModelResolver(fakeFetch)
  const cachedResolvedModel = await resolver({
    sourceUrl: modelUrl,
    sha256: expectedSha256,
    component: "Input",
    pins: { IN: { pin: "1", mode: "input" } },
    power: { vdd: "VDD", vss: "GND" },
    packageModel: "none",
  })

  expect(resolvedModel.sourceSha256).toBe(expectedSha256)
  expect(cachedResolvedModel.sourceSha256).toBe(expectedSha256)
})

test("archive and inline source loaders normalize Windows ZIP paths and reject invalid inputs", async () => {
  const ibisText = "[IBIS Ver] 4.2\n[File Name] input.ibs\n[End]\n"
  const zipBytes = zipSync({
    "models\\input.ibs": strToU8(ibisText),
  })
  const zipSha256 = sourceHash(zipBytes)
  const memberSha256 = sourceHash(ibisText)
  const fakeZipFetch = async () =>
    new Response(Uint8Array.from(zipBytes).buffer)

  const loadedLegacy = await loadIbisSource(
    {
      sourceUrl: "https://example.test/win-paths.zip",
      archivePath: "./models/input.ibs",
      sha256: memberSha256,
    },
    fakeZipFetch,
  )
  const loadedDefinition = await loadIbisDefinitionSource(
    {
      url: "https://example.test/win-paths.zip",
      sha256: zipSha256,
      archive: {
        member: "./models/input.ibs",
        memberSha256,
      },
    },
    { fetcher: fakeZipFetch },
  )

  expect(loadedLegacy).toBe(ibisText)
  expect(loadedDefinition).toBe(ibisText)

  await expect(
    loadIbisSource(
      {
        sourceUrl: "https://example.test/win-paths.zip",
        archivePath: "../models/input.ibs",
        sha256: memberSha256,
      },
      fakeZipFetch,
    ),
  ).rejects.toThrow("invalid")

  await expect(
    loadIbisDefinitionSource({
      url: "https://example.test/win-paths.zip",
      sha256: zipSha256,
      archive: { member: "../models/input.ibs" },
    }),
  ).rejects.toThrow("invalid")

  await expect(
    loadIbisSource({
      source: ibisText,
      archivePath: "models/input.ibs",
    }),
  ).rejects.toThrow("archivePath")

  await expect(
    loadIbisSource({
      source: ibisText,
      sha256: "not-a-sha256",
    }),
  ).rejects.toThrow("64 hex digits")
})
