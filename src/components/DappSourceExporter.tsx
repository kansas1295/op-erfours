import React, { useState } from "react";
import { Code, Copy, CheckCircle, Smartphone, Server, FileCode, Check } from "lucide-react";

interface FileTemplate {
  name: string;
  lang: string;
  icon: any;
  content: string;
}

export default function DappSourceExporter() {
  const [activeFileIdx, setActiveFileIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const fileTemplates: FileTemplate[] = [
    {
      name: "WalletConnectHook.ts",
      lang: "typescript",
      icon: Smartphone,
      content: `import { useState, useEffect } from "react";
import { ethers } from "ethers";

// Hook sederhana untuk integrasi WalletConnect v2 & Injected Provider (MetaMask)
export function useWalletConnect() {
  const [wallet, setWallet] = useState<{
    address: string;
    chainId: number;
    isConnected: boolean;
  }>({
    address: "",
    chainId: 0,
    isConnected: false,
  });

  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);

  // Fungsi untuk menyambung ke dompet (Injected / MetaMask)
  const connectWallet = async () => {
    if (typeof window !== "undefined" && (window as any).ethereum) {
      try {
        const browserProvider = new ethers.BrowserProvider((window as any).ethereum);
        // Request accounts
        const accounts = await (window as any).ethereum.request({
          method: "eth_requestAccounts",
        });
        
        const network = await browserProvider.getNetwork();
        const chainId = Number(network.chainId);

        setWallet({
          address: accounts[0],
          chainId: chainId,
          isConnected: true,
        });
        setProvider(browserProvider);

        // Jika bukan di Optimism (ChainID 10), tawarkan untuk pindah network
        if (chainId !== 10) {
          switchNetworkToOptimism();
        }

      } catch (err) {
        console.error("Gagal menyambungkan dompet:", err);
      }
    } else {
      alert("Silakan install MetaMask atau gunakan WalletConnect compatible browser!");
    }
  };

  // Switch network otomatis ke Optimism Mainnet
  const switchNetworkToOptimism = async () => {
    if (typeof window !== "undefined" && (window as any).ethereum) {
      try {
        await (window as any).ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0xa" }], // 10 in hex
        });
      } catch (switchError: any) {
        // Jika chain belum ditambahkan ke wallet
        if (switchError.code === 4902) {
          try {
            await (window as any).ethereum.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: "0xa",
                  chainName: "Optimism Mainnet",
                  nativeCurrency: {
                    name: "Ether",
                    symbol: "ETH",
                    decimals: 18,
                  },
                  rpcUrls: ["https://mainnet.optimism.io"],
                  blockExplorerUrls: ["https://optimistic.etherscan.io"],
                },
              ],
            });
          } catch (addError) {
            console.error("Gagal menambahkan Optimism:", addError);
          }
        }
      }
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && (window as any).ethereum) {
      // Monitor pergantian account
      (window as any).ethereum.on("accountsChanged", (accounts: string[]) => {
        if (accounts.length > 0) {
          setWallet((prev) => ({ ...prev, address: accounts[0] }));
        } else {
          setWallet({ address: "", chainId: 0, isConnected: false });
        }
      });

      // Monitor pergantian network
      (window as any).ethereum.on("chainChanged", (chainIdHex: string) => {
        setWallet((prev) => ({ ...prev, chainId: Number(chainIdHex) }));
      });
    }
  }, []);

  return { wallet, provider, connectWallet, switchNetworkToOptimism };
}`
    },
    {
      name: "server.js",
      lang: "javascript",
      icon: Server,
      content: `const express = require("express");
const { ethers } = require("ethers");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Mainnet USDT di Optimism
const USDT_ADDRESS = "0x94b008aa00579c1307b0ef2c499ad98a8ce58ee2";
const USDT_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)"
];

// RPC Node Optimism Publik
const OPTIMISM_RPC = "https://mainnet.optimism.io";

// Endpoint API - Cek Saldo ETH & USDT
app.post("/api/optimism/balance", async (req, res) => {
  try {
    const { address } = req.body;
    if (!address || !ethers.isAddress(address)) {
      return res.status(400).json({ error: "Address tidak valid" });
    }

    const provider = new ethers.JsonRpcProvider(OPTIMISM_RPC);
    
    // Ambil saldo ETH
    const ethWei = await provider.getBalance(address);
    const ethBalance = ethers.formatEther(ethWei);

    // Ambil saldo USDT (6 Desimal di Optimism)
    const usdtContract = new ethers.Contract(USDT_ADDRESS, USDT_ABI, provider);
    const usdtWei = await usdtContract.balanceOf(address);
    const usdtBalance = ethers.formatUnits(usdtWei, 6);

    res.json({
      success: true,
      address,
      ethBalance,
      usdtBalance
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log("Backend DApp berjalan di port " + PORT);
});`
    },
    {
      name: "App.tsx",
      lang: "typescript",
      icon: FileCode,
      content: `import React, { useState } from "react";
import { useWalletConnect } from "./WalletConnectHook";
import { ethers } from "ethers";

export default function App() {
  const { wallet, provider, connectWallet } = useWalletConnect();
  const [balances, setBalances] = useState({ eth: "0.0", usdt: "0.0" });
  const [loading, setLoading] = useState(false);

  // Fungsi memanggil API Backend Express untuk Query Saldo Real di Blockchain Optimism
  const fetchBalancesFromBackend = async (address: string) => {
    setLoading(true);
    try {
      const resp = await fetch("http://localhost:3001/api/optimism/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      });
      const data = await resp.json();
      if (data.success) {
        setBalances({ eth: data.ethBalance, usdt: data.usdtBalance });
      }
    } catch (err) {
      console.error("Gagal fetch saldo:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "40px", fontFamily: "sans-serif", backgroundColor: "#0f172a", color: "#f8fafc", minHeight: "100vh" }}>
      <h1>Optimism DApp & USDT Wallet Connector</h1>
      
      {!wallet.isConnected ? (
        <button onClick={connectWallet} style={{ padding: "12px 24px", background: "#4f46e5", color: "white", border: "none", borderRadius: "8px", cursor: "pointer" }}>
          Hubungkan WalletConnect / MetaMask
        </button>
      ) : (
        <div style={{ background: "#1e293b", padding: "24px", borderRadius: "12px" }}>
          <p><strong>Alamat Dompet:</strong> {wallet.address}</p>
          <p><strong>Chain ID:</strong> {wallet.chainId} {wallet.chainId === 10 ? "(Optimism Mainnet)" : "(Harap ganti network)"}</p>
          
          <button onClick={() => fetchBalancesFromBackend(wallet.address)} disabled={loading} style={{ padding: "10px 20px", marginTop: "12px", background: "#10b981", color: "white", border: "none", borderRadius: "6px" }}>
            {loading ? "Mengecek..." : "Cek Saldo di Real Network (OP + USDT)"}
          </button>

          <div style={{ marginTop: "20px" }}>
            <h3>Saldo Optimism Anda:</h3>
            <p>💰 ETH Balance: {balances.eth} ETH</p>
            <p>💵 USDT Balance: {balances.usdt} USDT</p>
          </div>
        </div>
      )}
    </div>
  );
}`
    },
    {
      name: "package.json",
      lang: "json",
      icon: Code,
      content: `{
  "name": "optimism-dapp-boilerplate",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "start": "node server.js",
    "dev-frontend": "vite",
    "build-frontend": "vite build"
  },
  "dependencies": {
    "express": "^4.19.2",
    "ethers": "^6.13.0",
    "cors": "^2.8.5",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "vite": "^5.3.1",
    "typescript": "^5.4.5"
  }
}`
    },
    {
      name: "Langkah-Langkah.md",
      lang: "markdown",
      icon: CheckCircle,
      content: `# Panduan Pemasangan & Menjalankan DApp Real Network

Berikut langkah-langkah untuk menyebarkan (deploy) paket source code DApp di laptop atau server lokal:

### 1. Inisialisasi Project Berkas
Salin seluruh berkas kode ke folder komputer Anda:
- Buat berkas \`package.json\`
- Buat berkas \`server.js\` (untuk Backend Express Node.js)
- Salin hook \`WalletConnectHook.ts\` dan komponen \`App.tsx\` ke dalam direktori React Anda.

### 2. Install Dependensi 
Buka terminal Anda di root folder, kemudian jalankan perintah npm install:
\`\`\`bash
npm install
\`\`\`

### 3. Jalankan Server Backend
Jalankan file server backend dengan Node.js untuk melayani tracking saldo via standard provider RPC:
\`\`\`bash
node server.js
\`\`\`
Server akan aktif di \`http://localhost:3001\` dan siap melayani API query saldo ETH/USDT dari blockchain Optimism secara langsung.

### 4. Nyalakan Kompilasi Frontend
Jalankan dev server Vite untuk menampilkan markup visual di web browser:
\`\`\`bash
npm run dev-frontend
\`\`\`
Buka laman yang disedikan di browser Anda, klik **Hubungkan WalletConnect** untuk menghubungkan wallet real Anda (Metamask, Safe, dll.) ke jaringan asli **Optimism Mainnet**!

### 5. Transfer ETH & USDT di Real Network
Pastikan saldo dompet Anda terisi koin asli ETH/USDT Optimism. Setelah terhubung, jalankan transfer dari antarmuka dompet. MetaMask akan memicu popup konfirmasi transaksi asli dengan konsumsi gas L2 super murah!`
    }
  ];

  const handleCopyCode = () => {
    navigator.clipboard.writeText(fileTemplates[activeFileIdx].content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeFile = fileTemplates[activeFileIdx];

  return (
    <div className="bg-slate-900 border border-slate-750 rounded-2xl shadow-2xl overflow-hidden" id="source-exporter-container">
      {/* Header Panel */}
      <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Code className="size-4.5 text-indigo-400" />
            <h2 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-100">
              Bundel Source Code DApp (Package)
            </h2>
          </div>
          <p className="text-[11px] text-slate-400 font-sans mt-0.5">
            Dapatkan paket boilerplate Node + React + Ethers v6 lengkap berbahasa Indonesia untuk dideploy ke jaringan asli.
          </p>
        </div>

        <button
          onClick={handleCopyCode}
          className="self-start sm:self-center bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 hover:text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold font-mono flex items-center gap-2 transition cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="size-3.5 text-emerald-400" />
              <span className="text-emerald-400">Tersalin!</span>
            </>
          ) : (
            <>
              <Copy className="size-3.5 text-slate-400" />
              <span>Salin Berkas</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 min-h-[500px]">
        {/* Left Sidebar Map File Tree */}
        <div className="md:col-span-1 bg-slate-950/65 border-r border-slate-800 p-4 space-y-1">
          <span className="text-[10px] font-bold font-mono tracking-wider text-slate-500 uppercase block mb-3 pl-2">
            Struktur Paket Berkas
          </span>
          {fileTemplates.map((file, idx) => {
            const Icon = file.icon;
            const isActive = activeFileIdx === idx;
            return (
              <button
                key={idx}
                onClick={() => {
                  setActiveFileIdx(idx);
                  setCopied(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-mono flex items-center gap-2.5 transition cursor-pointer ${
                  isActive
                    ? "bg-indigo-600/15 text-indigo-300 border-l-2 border-indigo-500 font-bold"
                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                }`}
              >
                <Icon className={`size-4 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                <span className="truncate">{file.name}</span>
              </button>
            );
          })}
        </div>

        {/* Right Code Display Area */}
        <div className="md:col-span-3 bg-slate-950 p-5 flex flex-col overflow-hidden max-h-[580px]">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 mb-3">
            <span className="text-[10px] font-mono text-indigo-400 uppercase font-bold bg-indigo-500/10 px-2 py-0.5 rounded leading-normal border border-indigo-500/20">
              {activeFile.lang}
            </span>
            <span className="text-[11px] font-mono font-bold text-slate-500">
              {activeFile.name}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto font-mono text-[11px] text-slate-300 leading-relaxed bg-slate-900 border border-slate-800 p-4 rounded-xl select-all select-text">
            <pre className="whitespace-pre overflow-x-auto">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
