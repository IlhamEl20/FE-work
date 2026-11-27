import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

function normalizeAppUrl(value: string): string {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (trimmed && !/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

export const APP_CONFIG = {
  name: "Ilham Work",
  url: normalizeAppUrl(configuredAppUrl ? configuredAppUrl : "http://localhost:7001"),
  version: packageJson.version,
  copyright: `© ${currentYear}, Ilham Work.`,
  meta: {
    title: "Ilham Work",
    description: "Manage files, users, and access in one place.",
  },
};
