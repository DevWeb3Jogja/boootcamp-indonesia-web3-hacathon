// Jembatan RainbowKit ↔ wagmi v3.
// RainbowKit 2.2.11 masih mengimpor connector `gemini` dan `porto` dari
// "wagmi/connectors", padahal wagmi v3 sudah menghapus keduanya. Tanpa berkas ini
// build gagal dengan "gemini is not exported". Hapus begitu RainbowKit rilis
// versi yang mendukung wagmi v3.

export * from "wagmi-connectors-asli";

const dihapus = (nama: string) => () => {
  throw new Error(`Connector "${nama}" sudah dihapus di wagmi v3.`);
};

export const gemini = dihapus("gemini");
export const porto = dihapus("porto");
