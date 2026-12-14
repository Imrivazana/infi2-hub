// Three-way merge for the study state document.
//
// `base` is the last version both sides agreed on, `local` holds this device's
// unsaved edits, and `remote` is what another device saved in the meantime.
// Keys changed only on one side keep that side's value. When both sides changed
// the same key, plain objects merge recursively and anything else (arrays,
// numbers, strings) takes the local value, because it is the edit the person
// just made on this device.

export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
type Obj = { [k: string]: Json };

const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) return false;
    return a.every((x, i) => deepEqual(x, b[i]));
  }
  if (isObj(a) && isObj(b)) {
    const ka = Object.keys(a).filter((k) => a[k] !== undefined);
    const kb = Object.keys(b).filter((k) => b[k] !== undefined);
    if (ka.length !== kb.length) return false;
    return ka.every((k) => deepEqual(a[k], b[k]));
  }
  return false;
}

const clone = <T>(v: T): T => (v === undefined ? v : JSON.parse(JSON.stringify(v)));

export function merge3(base: Json | undefined, local: Json | undefined, remote: Json | undefined): Json | undefined {
  if (deepEqual(local, base)) return clone(remote);
  if (deepEqual(remote, base) || deepEqual(local, remote)) return clone(local);
  if (isObj(local) && isObj(remote)) {
    const b: Obj = isObj(base) ? base : {};
    const out: Obj = {};
    const keys = new Set([...Object.keys(b), ...Object.keys(local), ...Object.keys(remote)]);
    for (const k of keys) {
      const v = merge3(b[k], local[k], remote[k]);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  return clone(local);
}
