import { IbisError } from "./parse-ibis"

export function normalizeArchiveMemberPath(rawMemberPath: string): string {
  const slashPath = rawMemberPath.trim().replaceAll("\\", "/")
  if (!slashPath || slashPath.startsWith("/")) {
    throw new IbisError(
      "invalid_archive",
      "Archive member path must be a relative path",
    )
  }

  let normalizedPath = slashPath
  while (normalizedPath.startsWith("./")) {
    normalizedPath = normalizedPath.slice(2)
  }

  const segments = normalizedPath.split("/")
  if (
    !normalizedPath ||
    segments.some(
      (segment) => segment.length === 0 || segment === "." || segment === "..",
    )
  ) {
    throw new IbisError(
      "invalid_archive",
      `Archive member path "${rawMemberPath}" is invalid`,
    )
  }

  return normalizedPath
}
