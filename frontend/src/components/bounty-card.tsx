import { useState } from "react";
import { Bot, ExternalLink, Loader2, Send } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Address } from "viem";
import { useReadContracts } from "wagmi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { pesanError, submitWork } from "@/lib/actions";
import { bountyEscrowAbi, EXPLORER, statusLabel } from "@/lib/contracts";
import { pendek, rwd } from "@/lib/format";
import type { Bounty } from "@/lib/ponder";

// Warna status biar sekali lihat langsung kebaca
const warnaStatus: Record<string, string> = {
  MenungguDana: "bg-muted text-muted-foreground",
  Dibuka: "bg-emerald-100 text-emerald-800",
  Disubmit: "bg-amber-100 text-amber-800",
  Selesai: "bg-blue-100 text-blue-800",
  Dibatalkan: "bg-red-100 text-red-800",
};

export function BountyCard({ bounty, account }: { bounty: Bounty; account?: Address }) {
  const [proof, setProof] = useState("");
  const queryClient = useQueryClient();
  const escrow = bounty.id;

  // Ponder simpan riwayat; status & aturan yang BERUBAH dibaca live dari chain.
  // Tiga view sekaligus lewat multicall — satu request, bukan tiga.
  const kontrak = { address: escrow, abi: bountyEscrowAbi } as const;
  const { data: live } = useReadContracts({
    contracts: [
      { ...kontrak, functionName: "status" },
      { ...kontrak, functionName: "rulesURI" },
      { ...kontrak, functionName: "submissionDeadline" },
    ],
  });

  const status = live?.[0].status === "success" ? statusLabel[live[0].result as number] : undefined;
  const rulesURI = live?.[1].status === "success" ? (live[1].result as string) : undefined;
  const deadline = live?.[2].status === "success" ? Number(live[2].result as bigint) : undefined;
  const lewatDeadline = deadline !== undefined && deadline * 1000 < Date.now();

  const { data: verdictData } = useQuery({
    queryKey: ["verdicts", escrow],
    queryFn: () => api.verdicts(escrow),
  });
  const verdicts = verdictData?.verdicts ?? [];

  const kirim = useMutation({
    mutationFn: () => submitWork(escrow, proof.trim()),
    onSuccess: () => {
      setProof("");
      queryClient.invalidateQueries({ queryKey: ["bounties"] });
      queryClient.invalidateQueries({ queryKey: ["readContracts"] });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <span>Bounty #{bounty.bountyId}</span>
          <span className="flex items-center gap-2">
            <span className="text-base">{rwd(bounty.rewardAmount)}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-normal ${status ? warnaStatus[status] : "bg-muted"}`}
            >
              {status ?? "…"}
            </span>
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3 text-sm">
        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
          <span>Pembuat {pendek(bounty.creator)}</span>
          <a
            className="inline-flex items-center gap-1 hover:underline"
            href={`${EXPLORER}/address/${escrow}`}
            rel="noreferrer"
            target="_blank"
          >
            Escrow {pendek(escrow)} <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {rulesURI && (
          <a
            className="text-primary inline-flex items-center gap-1 break-all hover:underline"
            href={rulesURI}
            rel="noreferrer"
            target="_blank"
          >
            Aturan bounty <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        )}

        {/* Alasan juri AI cuma ada di backend — chain simpan true/false doang */}
        {verdicts.map((v) => (
          <div key={v.id} className="bg-muted/40 rounded-lg border p-3">
            <p className="flex items-center gap-1.5 font-medium">
              <Bot className="h-4 w-4" />
              Juri AI: {v.eligible ? "DITERIMA" : "DITOLAK"}
            </p>
            <p className="text-muted-foreground mt-1">{v.alasan}</p>
          </div>
        ))}

        {/* Cuma bounty yang masih Dibuka dan belum lewat deadline yang menerima submission */}
        {status === "Dibuka" &&
          (account ? (
            <div className="flex gap-2 pt-1">
              <Input
                disabled={kirim.isPending || lewatDeadline}
                placeholder="URL bukti kerjaan (raw.githubusercontent.com/…)"
                value={proof}
                onChange={(e) => setProof(e.target.value)}
              />
              <Button disabled={!proof.trim() || kirim.isPending || lewatDeadline} onClick={() => kirim.mutate()}>
                {kirim.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Kirim
              </Button>
            </div>
          ) : (
            <p className="text-muted-foreground">Sambungkan wallet untuk mengirim bukti kerjaan.</p>
          ))}

        {status === "Dibuka" && lewatDeadline && (
          <p className="text-destructive">Deadline sudah lewat — submission akan ditolak kontrak.</p>
        )}

        {kirim.error && <p className="text-destructive">{pesanError(kirim.error)}</p>}
      </CardContent>
    </Card>
  );
}
