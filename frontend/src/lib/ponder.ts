// ponder.ts = sumber data hasil indexing. Ponder yang menyusuri chain, kita tinggal query.
// Beda dari Sesi 5–6: indexer manual diganti Ponder, jadi backfill tidak lagi bergantung
// pada RPC yang gampang rewel.

import { gql, GraphQLClient } from "graphql-request";
import type { Address } from "viem";

// GraphQLClient menolak URL relatif, padahal "/graphql" praktis saat di-deploy
// satu domain. new URL(..., origin) menerima dua-duanya: relatif maupun absolut.
const ENDPOINT = new URL(
  import.meta.env.VITE_PONDER_URL ?? "http://localhost:42069/graphql",
  window.location.origin,
).toString();

const client = new GraphQLClient(ENDPOINT);

export type Bounty = {
  id: Address; // alamat escrow
  bountyId: number;
  creator: Address;
  rewardAmount: string; // wei
  createdAtBlock: string;
  createdAt: string; // detik unix
};

export type Submission = {
  id: string;
  bountyEscrow: Address;
  worker: Address;
  proofUri: string;
  status: "submitted" | "rewarded" | "rejected";
  rewardAmount: string | null;
  submittedAt: string;
};

const BOUNTIES = gql`
  query Bounties {
    bountys(orderBy: "bountyId", orderDirection: "desc", limit: 100) {
      items {
        id
        bountyId
        creator
        rewardAmount
        createdAtBlock
        createdAt
      }
      totalCount
    }
  }
`;

const SUBMISSIONS = gql`
  query Submissions($where: submissionFilter) {
    submissions(where: $where, orderBy: "submittedAt", orderDirection: "desc", limit: 200) {
      items {
        id
        bountyEscrow
        worker
        proofUri
        status
        rewardAmount
        submittedAt
      }
    }
  }
`;

export const ponder = {
  bounties: async () => {
    const r = await client.request<{ bountys: { items: Bounty[]; totalCount: number } }>(BOUNTIES);
    return r.bountys;
  },

  submissions: async (where?: Record<string, unknown>) => {
    const r = await client.request<{ submissions: { items: Submission[] } }>(SUBMISSIONS, { where });
    return r.submissions.items;
  },

  // Peringkat dihitung di sini — Ponder cuma menyimpan baris mentahnya
  leaderboard: async () => {
    const menang = await ponder.submissions({ status: "rewarded" });
    const skor = new Map<Address, { wins: number; total: bigint }>();
    for (const s of menang) {
      const kini = skor.get(s.worker) ?? { wins: 0, total: 0n };
      skor.set(s.worker, { wins: kini.wins + 1, total: kini.total + BigInt(s.rewardAmount ?? 0) });
    }
    return [...skor]
      .map(([worker, s]) => ({ worker, wins: s.wins, total_reward: s.total.toString() }))
      .sort((a, b) => b.wins - a.wins);
  },
};
