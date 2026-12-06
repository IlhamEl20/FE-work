export function getCapEndpoint(): string | null {
  const url = (process.env.NEXT_PUBLIC_CAP_URL ?? process.env.CAP_URL)?.trim().replace(/\/+$/, "");
  const siteKey = (process.env.NEXT_PUBLIC_CAP_SITE_KEY ?? process.env.CAP_SITE_KEY)?.trim();
  if (!url || !siteKey) {
    return null;
  }
  return `${url}/${siteKey}/`;
}
