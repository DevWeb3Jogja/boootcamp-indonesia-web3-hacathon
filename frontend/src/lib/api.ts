// api.ts = yang MASIH milik backend setelah indexing pindah ke Ponder:
// alasan juri AI (tidak ada di chain) dan saldo RWD.

const BASE = (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

const get = async <T>(path: string): Promise<T> => {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`Backend balas ${res.status} untuk ${path}`);
  return res.json() as Promise<T>;
};

export type Verdict = {
  id: number;
  escrow: string;
  worker: string;
  eligible: 0 | 1;
  alasan: string;
  tx_hash: string | null;
  created_at: number;
};

export const api = {
  verdicts: (escrow: string) => get<{ verdicts: Verdict[] }>(`/verdicts/${escrow}`),
  balance: (address: string) => get<{ balance: string }>(`/balance/${address}`),
};
