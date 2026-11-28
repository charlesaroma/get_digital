/* Http Client */
import { memberToken } from "../auth/memberSession";
import { apiTimeout, apiUrl } from "./config";
import { deviceId } from "./device";
import { ApiError } from "./error";

/** "member": a signed-in voter. Sends their token and this browser's device id. */
type Realm = "public" | "member";
interface Opts { signal?: AbortSignal; realm?: Realm }

const withTimeout = (signal?: AbortSignal) => {
  const timeout = AbortSignal.timeout(apiTimeout);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
};

const headersFor = (realm: Realm = "public", body = false) => {
  const h: Record<string, string> = { Accept: "application/json" };
  if (body) h["Content-Type"] = "application/json";
  if (realm === "member") {
    const token = memberToken();
    if (token) h.Authorization = `Bearer ${token}`;
    h["X-Device-Id"] = deviceId();
  }
  return h;
};

/** Errors carry the server's own { code, message } when it sends one. */
async function parse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let code = "http_error";
    let message = res.statusText || "Something went wrong. Please try again.";
    try {
      const body = await res.json();
      if (body?.code) code = String(body.code);
      if (body?.message) message = String(body.message);
    } catch {
      /* not JSON */
    }
    throw new ApiError(res.status, code, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

const send = async <T>(method: string, path: string, body: unknown, opts: Opts) => {
  const res = await fetch(apiUrl(path), {
    method,
    signal: withTimeout(opts.signal),
    headers: headersFor(opts.realm, body !== undefined),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return parse<T>(res);
};

export const http = {
  get: <T>(path: string, opts: Opts = {}) => send<T>("GET", path, undefined, opts),
  post: <T>(path: string, body: unknown, opts: Opts = {}) => send<T>("POST", path, body, opts),
  put: <T>(path: string, body: unknown, opts: Opts = {}) => send<T>("PUT", path, body, opts),
};
