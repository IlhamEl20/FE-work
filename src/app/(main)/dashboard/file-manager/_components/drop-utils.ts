export function hasDraggedFiles(dataTransfer: DataTransfer | null): boolean {
  return Boolean(dataTransfer && Array.from(dataTransfer.types).includes("Files"));
}

export function filesFromDataTransfer(dataTransfer: DataTransfer | null): File[] {
  return Array.from(dataTransfer?.files ?? []);
}
