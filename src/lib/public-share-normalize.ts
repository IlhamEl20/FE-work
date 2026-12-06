import type { PublicShareData } from "./api/file-manager";

export function normalizePublicShare(data: PublicShareData): PublicShareData {
  if (data.type !== "folder") {
    return data;
  }
  return {
    ...data,
    breadcrumb: data.breadcrumb ?? [],
    folders: data.folders ?? [],
    files: data.files ?? [],
  };
}
