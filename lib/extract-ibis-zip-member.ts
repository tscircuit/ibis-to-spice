import { unzipSync } from "fflate"
import { normalizeArchiveMemberPath } from "./normalize-archive-member-path"
import { IbisError } from "./parse-ibis"

export function extractIbisZipMember({
  archiveBytes,
  memberPath,
  maxBytes,
}: {
  archiveBytes: Uint8Array
  memberPath: string
  maxBytes: number
}): Uint8Array {
  const normalizedTarget = normalizeArchiveMemberPath(memberPath)
  const matchedEntryNames: string[] = []
  const archive = unzipSync(archiveBytes, {
    filter: (entry) => {
      if (entry.originalSize > maxBytes) return false
      const normalizedEntry = entry.name.replaceAll("\\", "/").replace(/^(?:\.\/)+/, "")
      if (normalizedEntry !== normalizedTarget) return false
      matchedEntryNames.push(entry.name)
      return true
    },
  })

  const rawEntryName = matchedEntryNames[0]
  const extracted = rawEntryName ? archive[rawEntryName] : undefined
  if (!extracted || extracted.byteLength > maxBytes) {
    throw new IbisError(
      "missing_archive_member",
      "Selected IBIS archive member is missing or exceeds 64 MiB",
    )
  }

  return extracted
}
