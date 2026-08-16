// wagmi.ts = satu config untuk semua: chain, RPC, dan daftar wallet yang ditawarkan

import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { binanceWallet, injectedWallet, metaMaskWallet, walletConnectWallet } from "@rainbow-me/rainbowkit/wallets";
import { fallback, http } from "viem";
import { bscTestnet } from "wagmi/chains";

export const CHAIN = bscTestnet;

// RPC publik suka mati mendadak → fallback berperingkat, sama seperti backend
const RPC_URLS = [
  import.meta.env.VITE_RPC_URL,
  "https://bnb-testnet.api.onfinality.io/public",
  "https://bsc-testnet-rpc.publicnode.com",
].filter(Boolean) as string[];

export const config = getDefaultConfig({
  appName: "Papan Sayembara",
  // Wajib dari WalletConnect Cloud (gratis): https://cloud.reown.com
  projectId: import.meta.env.VITE_WC_PROJECT_ID,
  chains: [CHAIN],
  transports: {
    [CHAIN.id]: fallback(
      RPC_URLS.map((url) => http(url)),
      { rank: true },
    ),
  },
  wallets: [
    {
      groupName: "Direkomendasikan",
      // binanceWallet sudah bawaan RainbowKit — paket @binance/w3w-* tidak perlu
      wallets: [binanceWallet, metaMaskWallet, injectedWallet, walletConnectWallet],
    },
  ],
});
