export function getCapEndpoint(): string | null {
  const url = process.env.CAP_URL?.trim().replace(/\/+$/, "");
  const siteKey = process.env.CAP_SITE_KEY?.trim();
  if (!url || !siteKey) {
    return null;
  }
  return `${url}/${siteKey}/`;
}
