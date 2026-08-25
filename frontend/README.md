# Frontend — Papan Sayembara (Sesi 7, versi lengkap)

dApp UI untuk Papan Sayembara di **BNB Smart Chain Testnet**.

Stack: Vite + React 19 + Tailwind v4 + shadcn/ui + **RainbowKit/wagmi** (wallet) +
**TanStack Query** (cache) + **graphql-request** (baca Ponder).

## Tiga sumber data, tiga alasan

| Sumber                      | Dipakai untuk                        | Kenapa di situ                                                                              |
| --------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------- |
| **Ponder** `:42069/graphql` | daftar bounty, submission, peringkat | riwayat hasil indexing — Ponder yang menyusuri chain, jadi tidak bergantung backfill manual |
| **Chain langsung** (wagmi)  | status, aturan, deadline per escrow  | keadaan yang berubah-ubah, harus paling segar                                               |
| **Backend** `:3000`         | alasan juri AI, saldo RWD            | alasan AI tidak ada di chain sama sekali                                                    |

## Jalankan

```bash
bun install
cp .env.example .env    # isi VITE_WC_PROJECT_ID
bun dev
```

Butuh dua proses lain di terminal terpisah:

```bash
cd ../ponder   && bun install && bun dev   # indexer + GraphQL :42069
cd ../backend  && bun install && bun dev   # API + juri AI :3000
```

## Yang perlu disiapkan

1. MetaMask atau Binance Web3 Wallet di **BSC Testnet** (ditambahkan otomatis RainbowKit)
2. **tBNB** → https://www.bnbchain.org/en/testnet-faucet
3. **RWD** → https://faucet-rwd-papan-sayembara.netlify.app
4. **WalletConnect projectId** (gratis) → https://cloud.reown.com

## Catatan versi

- **RainbowKit belum mendukung wagmi v3**, jadi ada `src/shims/wagmi-connectors.ts` +
  alias di `vite.config.ts` yang menambal connector `gemini`/`porto`. Hapus begitu
  RainbowKit rilis dukungannya.
- **typescript-eslint belum mendukung TypeScript 7**, jadi proyek ini pakai Prettier
  saja (`bun run format`), tanpa ESLint.
