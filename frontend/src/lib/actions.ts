// actions.ts = transaksi yang ditandatangani wallet peserta sendiri.
// Beda dari Sesi 6: di sana backend pegang private key (kustodian), di sini tidak.

import { maxUint256, parseEther, parseEventLogs, type Address } from "viem";
import { getGasPrice, readContract, waitForTransactionReceipt, writeContract } from "wagmi/actions";
import { bountyEscrowAbi, bountyFactoryAbi, CONTRACTS, rewardTokenAbi } from "./contracts";
import { config } from "./wagmi";

// BSC testnet menolak EIP-1559 → gasPrice eksplisit bikin transaksi jadi legacy
const gasPrice = () => getGasPrice(config);

// Factory menarik RWD dari dompet pembuat saat createBounty → butuh izin sekali di awal
const ensureApproval = async (account: Address, amount: bigint) => {
  const allowance = await readContract(config, {
    address: CONTRACTS.rewardToken,
    abi: rewardTokenAbi,
    functionName: "allowance",
    args: [account, CONTRACTS.bountyFactory],
  });
  if (allowance >= amount) return;

  const hash = await writeContract(config, {
    address: CONTRACTS.rewardToken,
    abi: rewardTokenAbi,
    functionName: "approve",
    args: [CONTRACTS.bountyFactory, maxUint256],
    gasPrice: await gasPrice(),
  });
  await waitForTransactionReceipt(config, { hash });
};

// Bikin bounty: approve (bila perlu) → createBounty → alamat escrow diambil dari event
export const createBounty = async (account: Address, reward: string, rulesURI: string, deadlineJam: number) => {
  const amount = parseEther(reward); // RWD 18 desimal: "10" → 10e18
  await ensureApproval(account, amount);

  const deadline = BigInt(Math.floor(Date.now() / 1000) + deadlineJam * 3600);
  const hash = await writeContract(config, {
    address: CONTRACTS.bountyFactory,
    abi: bountyFactoryAbi,
    functionName: "createBounty",
    args: [amount, rulesURI, deadline],
    gasPrice: await gasPrice(),
  });

  // Alamat escrow tidak ada di return value tx — satu-satunya sumber adalah event
  const receipt = await waitForTransactionReceipt(config, { hash });
  const [log] = parseEventLogs({
    abi: bountyFactoryAbi,
    eventName: "BountyCreated",
    logs: receipt.logs,
  });
  return { hash, escrow: log?.args.escrow };
};

// Kirim bukti kerjaan ke satu bounty
export const submitWork = async (escrow: Address, proofURI: string) => {
  const hash = await writeContract(config, {
    address: escrow,
    abi: bountyEscrowAbi,
    functionName: "submitWork",
    args: [proofURI],
    gasPrice: await gasPrice(),
  });
  await waitForTransactionReceipt(config, { hash });
  return { hash };
};

// Pesan revert viem panjang sekali — ambil baris pertama yang berguna buat peserta
export const pesanError = (e: unknown) => {
  const msg = e instanceof Error ? (("shortMessage" in e && e.shortMessage) as string) || e.message : String(e);
  if (/User rejected|denied/i.test(msg)) return "Transaksi dibatalkan di wallet.";
  return msg.split("\n")[0];
};
