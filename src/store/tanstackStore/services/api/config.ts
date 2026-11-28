/* Api Config */
// Until the backend exists the site answers from the sample data in src/data. Set VITE_USE_API=true
// (npm run dev:api) to call the real /api instead.
export const useMockApi = import.meta.env.MODE === "dummy" || import.meta.env.VITE_USE_API !== "true";
// Staff sign in from src/data/staff.json only on a developer's machine, never in a published build.
export const demoStaffSignIn = useMockApi && (import.meta.env.DEV || import.meta.env.MODE === "dummy");

const read = (key: string, fallback: string) => {
  const v: unknown = import.meta.env?.[key];
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
};

export const apiBaseUrl = read("VITE_API_BASE_URL", "").replace(/\/+$/, "");
export const apiVersion = read("VITE_API_VERSION", "v1");
export const apiTimeout = Number(read("VITE_API_TIMEOUT", "15000"));
export const apiRoot = `${apiBaseUrl}/api/${apiVersion}`;

export const apiUrl = (path: string) => `${apiRoot}/${path.replace(/^\/+/, "")}`;
