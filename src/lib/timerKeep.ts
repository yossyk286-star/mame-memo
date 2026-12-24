/**
 * 動いているタイマーを端末に残す。別のアプリを使っている間にページが読み直されても、続きから始められる。
 * id は「どの豆・どのお酒のタイマーか」。違うものを開いた時は使わない
 */
type Kept<T> = { id: string; until: number; v: T };

/** until を過ぎたら捨てる（昔のタイマーが急に出てこないように） */
export function keepTimer<T>(key: string, id: string, until: number, v: T) {
  try {
    localStorage.setItem(key, JSON.stringify({ id, until, v } satisfies Kept<T>));
  } catch {}
}

export function keptTimer<T>(key: string, id: string): T | null {
  try {
    const k = JSON.parse(localStorage.getItem(key) ?? "null") as Kept<T> | null;
    return k && k.id === id && k.until > Date.now() ? k.v : null;
  } catch {
    return null;
  }
}

export function dropTimer(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {}
}
