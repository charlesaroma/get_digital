/* Device Id: a random id kept in this browser, so the server can hold one free vote per device a day. */
const KEY = "gd-device";
let memo = "";

const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function deviceId() {
  if (memo) return memo;
  try {
    memo = localStorage.getItem(KEY) || "";
    if (!memo) {
      memo = uuid();
      localStorage.setItem(KEY, memo);
    }
  } catch {
    memo ||= uuid();
  }
  return memo;
}
