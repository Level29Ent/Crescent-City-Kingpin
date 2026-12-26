import { restoreCampaign, type Campaign } from './campaign.ts';
export const SAVE_KEY = 'cck.campaign.v2';
const RESET_KEY = 'cck.resetAt';
export type Save = { version: 2; savedAt: number; campaign: Campaign; player: Record<string, any> };
export function parseSave(value: unknown): Save | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Save;
  if (v.version !== 2 || !Number.isFinite(v.savedAt) || v.savedAt <= 0) return null;
  const campaign = restoreCampaign(v.campaign);
  return campaign ? { version: 2, savedAt: v.savedAt, campaign, player: v.player && typeof v.player === 'object' && !Array.isArray(v.player) ? v.player : {} } : null;
}
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let timedOut = false;
    const timeout = setTimeout(() => { timedOut = true; reject(new Error('Save database timed out')); }, 3000);
    const request = indexedDB.open('crescent-city-kingpin', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('saves');
    request.onsuccess = () => { clearTimeout(timeout); if (timedOut) request.result.close(); else resolve(request.result); };
    request.onerror = () => { clearTimeout(timeout); reject(request.error); };
    request.onblocked = () => { timedOut = true; clearTimeout(timeout); reject(new Error('Save database blocked')); };
  });
}
async function database(write?: Save): Promise<unknown> {
  const db = await openDB();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('saves', write ? 'readwrite' : 'readonly');
      const store = tx.objectStore('saves');
      const request = write ? store.put(write, 'current') : store.get('current');
      tx.oncomplete = () => resolve(write ?? request.result);
      tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}
export class SaveStore {
  private queue = Promise.resolve();
  private lastSavedAt = 0;
  load(): Promise<Save | null> {
    return (async () => {
      let local: Save | null = null; let resetAt = 0;
      try { local = parseSave(JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null')); } catch { /* fall back to IndexedDB */ }
      try { const reset=Number(localStorage.getItem(RESET_KEY) ?? 0); resetAt=Number.isFinite(reset)?reset:0; } catch { /* storage unavailable */ }
      let backup: Save | null = null;
      try { backup = parseSave(await database()); } catch { /* localStorage-only browser */ }
      const latest=[local, backup].filter((s): s is Save => !!s && s.savedAt > resetAt).sort((a, b) => b.savedAt - a.savedAt)[0] ?? null;
      this.lastSavedAt=Math.max(this.lastSavedAt,resetAt,latest?.savedAt??0);
      return latest;
    })();
  }
  // localStorage is synchronous for pagehide; the IndexedDB mirror is serialized in the background.
  save(campaign: Campaign, player: Record<string, any>): { local: boolean; mirrored: Promise<boolean> } {
    // Keep writes ordered even if the device clock moves backward or two saves share a millisecond.
      this.lastSavedAt=Math.max(Date.now(),this.lastSavedAt+1);
      const snapshot: Save = JSON.parse(JSON.stringify({ version: 2, savedAt: this.lastSavedAt, campaign, player }));
    let local = false;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot)); local = true; } catch { /* quota/private mode */ }
    let ok = false;
    const operation = this.queue.then(async () => { try { await database(snapshot); ok = true; } catch { /* report without losing local copy */ } });
    this.queue = operation;
    return { local, mirrored: operation.then(() => ok) };
  }
  async reset() {
    // Timestamp tombstone also excludes an old IDB snapshot if deleting the database is blocked.
    this.lastSavedAt=Math.max(Date.now(),this.lastSavedAt);
    localStorage.setItem(RESET_KEY, String(this.lastSavedAt));
    localStorage.removeItem(SAVE_KEY);
    await this.queue;
    try {
      const db = await openDB();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('saves', 'readwrite'); tx.objectStore('saves').clear();
        tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
      }); db.close();
    } catch { /* tombstone remains authoritative */ }
  }
}

export function encodeSave(campaign:Campaign,player:Record<string,any>):string {
  const json=JSON.stringify({version:2,savedAt:Date.now(),campaign,player});
  const bytes=new TextEncoder().encode(json);let binary='';
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return 'CCK2.'+btoa(binary);
}
export function decodeSave(code:string):Save|null{
  if(code.length>1000000||!code.startsWith('CCK2.'))return null;
  try{return parseSave(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code.slice(5)),c=>c.charCodeAt(0)))));}catch{return null;}
}
