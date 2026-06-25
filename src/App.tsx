import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import { 
  Network, 
  Wallet, 
  RefreshCw, 
  Send, 
  History, 
  MessageSquare, 
  Sparkles, 
  Copy, 
  Check, 
  HelpCircle, 
  AlertCircle, 
  Smartphone, 
  ShieldCheck, 
  Search, 
  Key, 
  ExternalLink,
  ChevronRight,
  CreditCard,
  Coins,
  Info,
  X
} from "lucide-react";
import { OptimismStatus, WalletState, TransactionRecord, ChatMessage } from "./types";
import AiAssistant from "./components/AiAssistant";
import DappSourceExporter from "./components/DappSourceExporter";

const USDT_CONTRACT_ADDRESS = "0x94b008aa00579c1307b0ef2c499ad98a8ce58ee2";

export default function App() {
  // Network Status
  const [networkStatus, setNetworkStatus] = useState<OptimismStatus | null>(null);
  const [fetchingNetwork, setFetchingNetwork] = useState(false);

  // Real-time ETH/USD price (fetched every 8s)
  const [ethPrice, setEthPrice] = useState<number | null>(null);
  const [fetchingPrice, setFetchingPrice] = useState(false);

  // Active Wallet State
  const [wallet, setWallet] = useState<WalletState>({
    address: "",
    ethBalance: "0.0",
    usdtBalance: "0.0",
    isConnected: false,
    type: "readonly",
    label: "Belum Terhubung"
  });

  // Client provider for Browser Wallet (MetaMask / Ethers v6 BrowserProvider)
  const [browserProvider, setBrowserProvider] = useState<ethers.BrowserProvider | null>(null);

  // Input states
  const [customAddressInput, setCustomAddressInput] = useState("0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"); // Vitalik.eth address
  const [customPrivateKey, setCustomPrivateKey] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);

  // Transfer Forms states
  const [transferToken, setTransferToken] = useState<"ETH" | "USDT">("ETH");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferResult, setTransferResult] = useState<{ success: boolean; msg: string; txHash?: string } | null>(null);

  // Transaction history backlogs
  const [history, setHistory] = useState<TransactionRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Etherscan API States (Optimism L2)
  const [etherscanChainId, setEtherscanChainId] = useState<string>("10");
  const [etherscanAction, setEtherscanAction] = useState<"txsBeaconWithdrawal" | "txlist" | "tokentx">("txsBeaconWithdrawal");
  const [etherscanResults, setEtherscanResults] = useState<any[]>([]);
  const [etherscanLoading, setEtherscanLoading] = useState(false);
  const [etherscanError, setEtherscanError] = useState<string | null>(null);
  const [etherscanAddressInput, setEtherscanAddressInput] = useState("0xa4b3ab9f46ee6f839bdea48661be55d3e5c1ba24");

  // Fiat-to-Crypto Buy Modal States
  const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
  const [buyWalletAddress, setBuyWalletAddress] = useState("");

  // Chat agent states
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      content: "Halo! Saya asisten AI pengembang DApp Anda. Saya siap membantu Anda mengonfigurasikan WalletConnect v2, menguji koneksi Optimism Mainnet, membaca koin ERC-20, serta merapikan naskah backend Node.js. Silakan tanyakan hal teknis apa pun!",
      timestamp: new Date()
    }
  ]);
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Clipboard copies
  const [copiedAddress, setCopiedAddress] = useState(false);

  // On mount check Optimism RPC Status & Get real-time ETH price & initial Etherscan
  useEffect(() => {
    fetchNetworkStatus();
    fetchEthPrice();
    fetchEtherscanData("0xa4b3ab9f46ee6f839bdea48661be55d3e5c1ba24", "txsBeaconWithdrawal");

    const interval = setInterval(() => {
      fetchEthPrice();
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (wallet.address) {
      setBuyWalletAddress(wallet.address);
    }
  }, [wallet.address]);

  const fetchEthPrice = async () => {
    setFetchingPrice(true);
    try {
      const resp = await fetch("/api/optimism/eth-price");
      const data = await resp.json();
      if (data.success && data.price) {
        setEthPrice(parseFloat(data.price));
      }
    } catch (err) {
      console.error("Gagal mengambil harga ETH/USD:", err);
    } finally {
      setFetchingPrice(false);
    }
  };

  const fetchNetworkStatus = async () => {
    setFetchingNetwork(true);
    try {
      const resp = await fetch("/api/optimism/status");
      const data = await resp.json();
      if (data.success) {
        setNetworkStatus(data);
      }
    } catch (err) {
      console.error("Gagal mendeteksi status RPC Optimism:", err);
    } finally {
      setFetchingNetwork(false);
    }
  };

  const fetchEtherscanData = async (addr: string = etherscanAddressInput, actionType: string = etherscanAction, chainId: string = etherscanChainId) => {
    if (addr && !ethers.isAddress(addr)) {
      setEtherscanError("Format alamat Ethereum tidak valid.");
      return;
    }
    setEtherscanLoading(true);
    setEtherscanError(null);
    try {
      const url = `/api/optimism/etherscan?action=${actionType}&chainid=${chainId}` + (addr ? `&address=${addr}` : "");
      const resp = await fetch(url);
      const data = await resp.json();
      if (data.status === "1" || data.message === "OK") {
        setEtherscanResults(Array.isArray(data.result) ? data.result : []);
      } else {
        setEtherscanError(data.result && typeof data.result === "string" ? data.result : (data.message || "Etherscan API returned error status."));
        setEtherscanResults([]);
      }
    } catch (err: any) {
      console.error("Gagal memuat data dari Etherscan:", err);
      setEtherscanError("Gagal menyambungkan ke API Etherscan Proxy.");
    } finally {
      setEtherscanLoading(false);
    }
  };

  // Option A: Connect MetaMask / Browser Extension (real injected wallet)
  const connectBrowserWallet = async () => {
    if (typeof window !== "undefined" && (window as any).ethereum) {
      try {
        const provider = new ethers.BrowserProvider((window as any).ethereum);
        
        // Request accounts
        const accounts = await (window as any).ethereum.request({
          method: "eth_requestAccounts",
        });
        
        const network = await provider.getNetwork();
        const chainId = Number(network.chainId);

        setBrowserProvider(provider);

        // Fetch balances through local Express backend (which leverages multi-RPC node failover)
        await loadWalletBalances(accounts[0], "injected", provider);

        // Auto check if Optimism network is selected (chain 10)
        if (chainId !== 10) {
          alert("Wallet terhubung tapi terdeteksi di selain Optimism Mainnet. Mengusulkan pemindahan otomatis...");
          await requestOptimismNetworkSwitch();
        }
      } catch (err: any) {
        alert("Gagal menyambungkan Browser Wallet: " + err.message);
      }
    } else {
      alert("Browser Wallet (MetaMask/W3 compatible) tidak terdeteksi. Silakan gunakan opsi pencarian Alamat Publik (Mode Baca-saja) atau Private Key di bawah untuk mencoba!");
    }
  };

  const requestOptimismNetworkSwitch = async () => {
    if (typeof window !== "undefined" && (window as any).ethereum) {
      try {
        await (window as any).ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: "0xa" }], // 10 in hex
        });
        // Reload balances after successful switch
        if (wallet.address) {
          await loadWalletBalances(wallet.address, "injected", browserProvider);
        }
      } catch (switchError: any) {
        // chain not added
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
            if (wallet.address) {
              await loadWalletBalances(wallet.address, "injected", browserProvider);
            }
          } catch (addError: any) {
            console.error("Gagal menambahkan Optimism:", addError.message);
          }
        }
      }
    }
  };

  // Option B: Public Address Lookup (Cek Saldo Wallet Siapapun di Optimism Network)
  const handleAddressLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const addr = customAddressInput.trim();
    if (!ethers.isAddress(addr)) {
      alert("Format alamat Ethereum tidak valid!");
      return;
    }
    setLookupLoading(true);
    try {
      await loadWalletBalances(addr, "readonly");
    } catch (err: any) {
      alert("Gagal memuat alamat: " + err.message);
    } finally {
      setLookupLoading(false);
    }
  };

  // Option C: Setup simulated Key (Wallet interface on client inside sandbox)
  const handleSimulatedKeySetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const key = customPrivateKey.trim();
    if (!key.startsWith("0x") || key.length !== 66) {
      alert("Format private key tidak valid! Harus diawali '0x' diikuti 64 digit hex (66 karakter).");
      return;
    }
    setLookupLoading(true);
    try {
      // derive wallet address safely
      const sandboxWallet = new ethers.Wallet(key);
      const addr = sandboxWallet.address;
      await loadWalletBalances(addr, "simulated", null, key);
      setCustomPrivateKey(""); // clear sensitive var
    } catch (err: any) {
      alert("Kunci privat tidak valid atau bermasalah: " + err.message);
    } finally {
      setLookupLoading(false);
    }
  };

  // Universal Balance Loader (leveraging node backend)
  const loadWalletBalances = async (address: string, type: "injected" | "simulated" | "readonly", web3Provider?: any, privateKey?: string) => {
    try {
      const resp = await fetch("/api/optimism/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address })
      });
      const data = await resp.json();
      if (data.success) {
        setWallet({
          address: data.address,
          ethBalance: parseFloat(data.ethBalance).toFixed(6),
          usdtBalance: parseFloat(data.usdtBalance).toFixed(2),
          isConnected: true,
          type,
          label: type === "injected" ? "MetaMask" : type === "simulated" ? "Sandbox Wallet" : "Mode Baca-Saja",
          privateKey
        });

        // Set Etherscan lookup address to matches address and fetch
        setEtherscanAddressInput(data.address);
        fetchEtherscanData(data.address, etherscanAction);

        // Load transaction history for this address in the background
        loadTransactionHistory(data.address);
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      console.error("Gagal sinkron saldo address:", err);
      throw err;
    }
  };

  const loadTransactionHistory = async (address: string) => {
    setHistoryLoading(true);
    try {
      const resp = await fetch("/api/optimism/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address })
      });
      const data = await resp.json();
      if (data.success) {
        setHistory(data.history);
      }
    } catch (err) {
      console.error("Gagal load history:", err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Execution Handlers: Transfer ETH / USDT on Optimism Network
  const handleExecuteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferResult(null);

    if (!wallet.isConnected) {
      alert("Harap hubungkan dompet atau siapkan sandbox wallet terlebih dahulu!");
      return;
    }

    if (!ethers.isAddress(recipientAddress)) {
      alert("Format alamat penerima tidak valid!");
      return;
    }

    const value = parseFloat(transferAmount);
    if (isNaN(value) || value <= 0) {
      alert("Masukkan nominal transfer yang valid (lebih dari 0)!");
      return;
    }

    setTransferLoading(true);

    try {
      // Scenario 1: Executed via Injected Browser Wallet (real signature)
      if (wallet.type === "injected") {
        if (!browserProvider) throw new Error("Injected wallet provider not found!");
        
        const signer = await browserProvider.getSigner();

        if (transferToken === "ETH") {
          const tx = await signer.sendTransaction({
            to: recipientAddress,
            value: ethers.parseEther(transferAmount)
          });
          setTransferResult({
            success: true,
            msg: `Permintaan transaksi ETH berhasil terkirim! Klik pranala luar di bawah untuk melacak perkembangannya pada Optimism Explorer.`,
            txHash: tx.hash
          });
        } else {
          // USDT transfer
          const usdtContract = new ethers.Contract(USDT_CONTRACT_ADDRESS, [
            "function transfer(address to, uint256 value) public returns (bool)"
          ], signer);

          // USDT is 6 decimals
          const decimals = 6;
          const rawAmount = ethers.parseUnits(transferAmount, decimals);
          const tx = await usdtContract.transfer(recipientAddress, rawAmount);
          setTransferResult({
            success: true,
            msg: `Transfer USDT berhasil disubmit! Silakan tunggu beberapa detik hingga konsensus L2 rollup rampung.`,
            txHash: tx.hash
          });
        }
      }
      // Scenario 2: Executed via Custom Private Key Sandbox Wallet
      else if (wallet.type === "simulated" && wallet.privateKey) {
        // connect to free public rpc
        const provider = new ethers.JsonRpcProvider("https://mainnet.optimism.io");
        const senderWallet = new ethers.Wallet(wallet.privateKey, provider);

        if (transferToken === "ETH") {
          const tx = await senderWallet.sendTransaction({
            to: recipientAddress,
            value: ethers.parseEther(transferAmount)
          });
          setTransferResult({
            success: true,
            msg: `Transaksi ETH dikirim via sandboxed wallet berhasil! Tabungan gas Optimism dihemat.`,
            txHash: tx.hash
          });
        } else {
          // USDT Transfer Standard ERC20
          const usdtContract = new ethers.Contract(USDT_CONTRACT_ADDRESS, [
            "function transfer(address to, uint256 value) public returns (bool)"
          ], senderWallet);

          const decimals = 6;
          const rawAmount = ethers.parseUnits(transferAmount, decimals);
          const tx = await usdtContract.transfer(recipientAddress, rawAmount);

          setTransferResult({
            success: true,
            msg: `Transaksi USDT berhasil ditandatangani dan dibroadcast!`,
            txHash: tx.hash
          });
        }
      }
      // Scenario 3: Read-Only
      else {
        // Simulate broadcast request / throw error
        throw new Error("Anda berada dalam mode Baca-Saja. Untuk mengirim transaksi, mohon masuk menggunakan MetaMask atau masukkan private key untuk menandatangani!");
      }

      // Refresh wallet balances and logs after slightly delay
      setTimeout(() => {
        loadWalletBalances(wallet.address, wallet.type, browserProvider, wallet.privateKey);
      }, 3000);

      // Clear input form
      setTransferAmount("");
      setRecipientAddress("");

    } catch (err: any) {
      console.error(err);
      setTransferResult({
        success: false,
        msg: err.reason || err.message || "Kesalahan internal dalam memproses transaksi."
      });
    } finally {
      setTransferLoading(false);
    }
  };

  // Chat with Gemini API Agent
  const handleSendMessage = async (text: string) => {
    setIsSendingMessage(true);
    
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date()
    };
    
    const currentHistory = [...chatHistory, userMsg];
    setChatHistory(currentHistory);

    try {
      const resp = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          chatHistory: chatHistory.map(h => ({ role: h.role, content: h.content }))
        })
      });

      const data = await resp.json();
      if (resp.ok && data.text) {
        setChatHistory(prev => [
          ...prev,
          {
            id: `model-${Date.now()}`,
            role: "model",
            content: data.text,
            timestamp: new Date()
          }
        ]);
      } else {
        throw new Error(data.error || "Gagal memperoleh respon AI.");
      }
    } catch (err: any) {
      setChatHistory(prev => [
        ...prev,
        {
          id: `model-err-${Date.now()}`,
          role: "model",
          content: `Kritikal: Maaf asisten gagal memproses respon. Error: ${err.message}`,
          timestamp: new Date()
        }
      ]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleClearHistory = () => {
    setChatHistory([
      {
        id: "welcome",
        role: "model",
        content: "Riwayat percakapan dibersihkan. Apa yang ingin Anda kembangkan hari ini?",
        timestamp: new Date()
      }
    ]);
  };

  const disconnectWallet = () => {
    setWallet({
      address: "",
      ethBalance: "0.0",
      usdtBalance: "0.0",
      isConnected: false,
      type: "readonly",
      label: "Belum Terhubung"
    });
    setHistory([]);
    setTransferResult(null);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen pb-16 selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* 1. Global Navigation Bar */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-650 p-2.5 rounded-xl border border-indigo-500/30 flex items-center justify-center">
              <Network className="size-5 text-indigo-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-white font-sans">
                  Optimism Web3 DApp Simulator
                </h1>
                <span className="bg-red-500/10 text-red-500 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider animate-pulse inline-flex items-center gap-1 border border-red-500/20 leading-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Live Mainnet
                </span>
              </div>
              <p className="text-[10px] text-slate-500 font-mono tracking-tight">
                Ethereum Layer 2 (Optimism) & USDT Broker Service
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Real-time ETH Ticker */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono select-none">
              <span className="text-slate-400">ETH/USD:</span>
              <span className="text-emerald-400 font-bold tracking-wider">
                {ethPrice ? `$${ethPrice.toLocaleString("en-US", { minimumFractionDigits: 2 })}` : "Loading..."}
              </span>
              <button 
                onClick={fetchEthPrice} 
                className="hover:text-amber-400 text-slate-500 transition-all outline-hidden ml-1 p-0.5 cursor-pointer flex items-center justify-center"
                title="Refresh Harga ETH"
              >
                <RefreshCw className={`size-3 ${fetchingPrice ? 'animate-spin text-amber-400' : ''}`} />
              </button>
            </div>

            {/* RPC Network connection state */}
            {networkStatus ? (
              <div className="hidden md:flex items-center gap-4 bg-slate-900/60 border border-slate-800/80 px-3.5 py-1.5 rounded-xl text-xs font-mono">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-slate-400">Block:</span>
                  <span className="text-slate-100 font-bold">{networkStatus.blockNumber.toLocaleString()}</span>
                </div>
                <div className="h-3.5 w-px bg-slate-800" />
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">Gas L2:</span>
                  <span className="text-indigo-400 font-bold">{parseFloat(networkStatus.gasPrice).toFixed(3)} Gwei</span>
                </div>
              </div>
            ) : (
              <button 
                onClick={fetchNetworkStatus}
                disabled={fetchingNetwork}
                className="hidden md:flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] text-slate-400 px-3 py-1.5 rounded-lg transition"
              >
                <RefreshCw className={`size-3 text-slate-500 ${fetchingNetwork ? 'animate-spin' : ''}`} />
                Hubungkan Blockchain
              </button>
            )}

            {wallet.isConnected && (
              <button
                onClick={disconnectWallet}
                className="bg-slate-900 hover:bg-rose-950/20 border border-slate-800 hover:border-rose-900/40 text-slate-300 hover:text-rose-400 px-3 py-1.5 rounded-xl text-xs font-semibold tracking-wide transition cursor-pointer"
              >
                Putuskan Sambungan
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. Main Layout Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Columns (Ethereum operations details + Transfers): col-span-8 */}
        <div className="lg:col-span-7 space-y-8">
          
          {/* Connection Selection Box */}
          {!wallet.isConnected ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
              <div className="border-b border-slate-800/80 pb-3">
                <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                  <Wallet className="size-4.5 text-indigo-400" />
                  Gerbang Koneksi Jaringan Asli (Optimism)
                </h2>
                <p className="text-xs text-slate-400 font-sans mt-0.5">
                  Pilih cara Anda ingin membaca atau bertransaksi di Dompet Optimism Mainnet:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Method A: MetaMask / Browser */}
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 hover:border-indigo-500/30 transition flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-slate-200">
                      <Smartphone className="size-4.5 text-orange-400" />
                      <span className="text-xs font-bold text-slate-200 font-sans">Dompet Web3 Ekstensi</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                      Mendukung koneksi langsung menggunakan **Injected Provider** seperti MetaMask, Brave Wallet, atau Safe. Klik tombol di bawah untuk memicu persetujuan popup browser.
                    </p>
                  </div>
                  <button
                    onClick={connectBrowserWallet}
                    className="w-full bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-600 hover:to-amber-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2 border border-orange-400/20 cursor-pointer"
                  >
                    🚀 Hubungkan Browser Wallet
                  </button>
                </div>

                {/* Method B: Public Address Observer */}
                <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 hover:border-indigo-500/30 transition flex flex-col justify-between space-y-4">
                  <form onSubmit={handleAddressLookup} className="space-y-4 h-full flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-slate-200">
                        <Search className="size-4.5 text-indigo-400" />
                        <span className="text-xs font-bold text-slate-200 font-sans">Pencarian Alamat Publik</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                        Ingin menguji saldo tanpa memasang ekstensi dompet? Masukkan alamat blockchain valid apa pun di Optimism Mainnet untuk memproyeksikan saldonya.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        value={customAddressInput}
                        onChange={(e) => setCustomAddressInput(e.target.value)}
                        placeholder="Masukkan alamat 0x..."
                        className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-2.5 text-[11px] font-mono text-slate-200 outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        required
                      />
                      <button
                        type="submit"
                        disabled={lookupLoading}
                        className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs py-2 px-3 rounded-xl transition disabled:opacity-40 border border-slate-700 cursor-pointer"
                      >
                        {lookupLoading ? "Mencari data..." : "Intip Saldo Real Address"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Method C: Developer Private Key Signer */}
              <div className="bg-slate-950/80 p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-start gap-3">
                  <Key className="size-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-slate-200 font-sans">Secure Private Key Sandbox (Penanda Tangan Dompet)</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed font-sans mt-0.5">
                      Ingin mengirim transfer asli melompati MetaMask? Anda patut mencoba sandbox ini. Cukup input private key Anda secara lokal. Kunci diolah secara sandboxed di sisi browser dan tidak akan disimpan di server backend.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleSimulatedKeySetup} className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="password"
                    value={customPrivateKey}
                    onChange={(e) => setCustomPrivateKey(e.target.value)}
                    placeholder="Masukkan Private Key 0x..."
                    className="flex-1 bg-slate-900 border border-slate-850 rounded-xl py-2 px-3 text-xs font-mono text-slate-150 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-indigo-650 hover:bg-indigo-700 font-bold text-xs text-white px-4 py-2 rounded-xl transition whitespace-nowrap cursor-pointer shadow-md"
                  >
                    Mulai Transaksi Real
                  </button>
                </form>
              </div>
            </div>
          ) : (
            
            // Connected Wallet / Sandbox Profile Section
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
              
              {/* Account Title metadata */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600/10 border border-indigo-500/20 rounded-full flex items-center justify-center font-mono font-bold text-xs text-indigo-400">
                    O
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-100 font-mono">
                        {wallet.label}
                      </span>
                      <span className="bg-emerald-500/10 text-emerald-400 text-[9px] px-2 py-0.5 border border-emerald-500/20 font-mono font-bold rounded-lg uppercase">
                        {wallet.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-400 font-mono">
                      <span className="truncate max-w-[200px] sm:max-w-xs">{wallet.address}</span>
                      <button 
                        onClick={() => copyToClipboard(wallet.address)}
                        className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-slate-350 transition"
                        title="Copy Address"
                      >
                        {copiedAddress ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] text-indigo-400 font-mono block">CHAIN ID: 10</span>
                  <span className="text-xs font-sans text-slate-500">Optimism Mainnet Live</span>
                </div>
              </div>

              {/* Balances Display Card */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* ETH Balance Card */}
                <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 flex items-center justify-between">
                  <div className="flex-1">
                    <span className="text-[10px] font-mono text-slate-500 uppercase block tracking-wider font-bold">
                      Saldo Gas ETH (Real)
                    </span>
                    <span className="text-xl font-bold font-mono text-slate-100 tracking-tight mt-1.5 block">
                      {wallet.ethBalance} <span className="text-xs text-slate-500 font-sans font-medium">ETH</span>
                    </span>
                    {ethPrice !== null ? (
                      <span className="text-xs font-semibold text-emerald-400 font-mono mt-1 block">
                        ≈ ${(parseFloat(wallet.ethBalance) * ethPrice).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[10px] text-slate-500 font-sans font-normal">USD</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-500 font-mono mt-1 block">Menghitung...</span>
                    )}
                    <button
                      onClick={() => setIsBuyModalOpen(true)}
                      className="mt-2.5 inline-flex items-center gap-1.5 text-[10px] text-indigo-400 hover:text-indigo-300 font-bold tracking-wide uppercase transition cursor-pointer bg-indigo-500/5 hover:bg-indigo-500/10 px-2 py-1 rounded-md border border-indigo-500/10"
                    >
                      <CreditCard className="size-3" />
                      Beli / Top Up ETH
                    </button>
                  </div>
                  <div className="bg-indigo-500/10 p-2.5 rounded-xl border border-indigo-500/20 flex items-center justify-center font-mono font-bold text-indigo-400 text-xs self-start">
                    Ξ
                  </div>
                </div>

                {/* USDT Balance Card */}
                <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase block tracking-wider font-bold">
                      Saldo OP USDT (Real)
                    </span>
                    <span className="text-xl font-bold font-mono text-indigo-300 tracking-tight mt-1.5 block">
                      ${wallet.usdtBalance} <span className="text-xs text-indigo-500 font-sans font-medium">USDT</span>
                    </span>
                    <span className="text-xs font-semibold text-emerald-400 font-mono mt-1 block">
                      ≈ ${(parseFloat(wallet.usdtBalance) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-[10px] text-slate-500 font-sans font-normal">USD</span>
                    </span>
                  </div>
                  <div className="bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20 flex items-center justify-center font-mono font-bold text-emerald-400 text-xs">
                    $
                  </div>
                </div>
              </div>

              {/* Total estimated fiat wallet valuation */}
              {ethPrice !== null && (
                <div className="bg-slate-950/40 border border-slate-850 rounded-2xl p-4.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 uppercase font-bold tracking-wider block">
                      TOTAL VALUASI FIAT WALLET
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Estimasi total nilai wallet Anda berdasarkan konversi real-time ETH/USD saat ini.
                    </p>
                  </div>
                  <div className="text-emerald-400 font-mono font-bold text-lg">
                    ≈ ${(
                      parseFloat(wallet.ethBalance) * ethPrice + 
                      parseFloat(wallet.usdtBalance)
                    ).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} <span className="text-xs text-slate-500 font-sans font-medium">USD</span>
                  </div>
                </div>
              )}

              {/* Buy ETH Banner CTA */}
              <div className="bg-gradient-to-r from-indigo-950/30 to-slate-950/40 border border-indigo-900/40 rounded-2xl p-4.5 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-indigo-400 shrink-0 mt-0.5">
                    <Coins className="size-4.5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-200">Butuh Saldo Gas ETH di Optimism?</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Beli Ether (ETH) secara langsung menggunakan Kartu Kredit, Debit, atau Transfer Bank ke jaringan Optimism melalui partner fiat-to-crypto terverifikasi.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsBuyModalOpen(true)}
                  className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-3.5 rounded-xl transition shadow-md whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98] shrink-0"
                >
                  <CreditCard className="size-3.5" />
                  Beli ETH Sekarang
                </button>
              </div>

              {/* Warning note for Readonly */}
              {wallet.type === "readonly" && (
                <div className="bg-indigo-950/20 border border-indigo-900/40 rounded-xl p-4 flex gap-3 text-xs text-indigo-300">
                  <AlertCircle className="size-4 text-indigo-400 shrink-0 mt-0.5" />
                  <p className="leading-relaxed leading-normal">
                    <strong>Catatan Mode Baca-Saja:</strong> Anda dapat memeriksa seluruh saldo dan riwayat logs address ini secara real-time. Jika Anda ingin melakukan <strong>Transfer ETH atau USDT</strong>, harap sambungkan dompet MetaMask Anda atau masukkan kunci privat secara sandboxed.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 3. Real Broker Transfer Form Widget */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
            <div className="border-b border-slate-800/80 pb-3">
              <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                <Send className="size-4.5 text-indigo-400 animate-pulse" />
                Kirim Pembayaran ETH / USDT (L2 Optimism)
              </h3>
              <p className="text-xs text-slate-400 font-sans mt-0.5">
                Kirim token instan ke alamat penerima di jaringan asli dengan gas fee sangat bersahabat.
              </p>
            </div>

            <form onSubmit={handleExecuteTransfer} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Select Token */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1.5">
                    1. Token Transaksi
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTransferToken("ETH")}
                      className={`py-2 px-3 text-xs font-mono font-bold rounded-xl border transition ${
                        transferToken === "ETH"
                          ? "bg-indigo-650 border-indigo-400 text-white"
                          : "bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      Ξ ETH
                    </button>
                    <button
                      type="button"
                      onClick={() => setTransferToken("USDT")}
                      className={`py-2 px-3 text-xs font-mono font-bold rounded-xl border transition ${
                        transferToken === "USDT"
                          ? "bg-emerald-700/20 border-emerald-500/40 text-emerald-400"
                          : "bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      $ USDT
                    </button>
                  </div>
                </div>

                {/* Amount input */}
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1.5">
                    2. Jumlah Transfer
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={transferAmount}
                      onChange={(e) => setTransferAmount(e.target.value)}
                      placeholder="0.0"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 pl-3 pr-16 text-xs font-mono text-slate-200 outline-hidden focus:border-indigo-400"
                      required
                    />
                    <span className="absolute right-3.5 top-2.5 text-[10px] font-bold text-slate-500 font-mono">
                      {transferToken}
                    </span>
                  </div>
                </div>
              </div>

              {/* Recipient Input */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1.5">
                  3. Alamat Penerima (Ethereum/Optimism Address)
                </label>
                <input
                  type="text"
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  placeholder="0x..."
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs font-mono text-slate-200 outline-hidden focus:border-indigo-400"
                  required
                />
              </div>

              {/* Transfer results triggers */}
              {transferResult && (
                <div className={`p-4 rounded-xl border text-xs leading-normal leading-relaxed ${
                  transferResult.success
                    ? "bg-emerald-950/20 border-emerald-900/45 text-emerald-350"
                    : "bg-rose-950/20 border-rose-900/45 text-rose-350"
                }`}>
                  <div className="flex gap-2">
                    <AlertCircle className="size-4.5 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block mb-0.5">{transferResult.success ? "Transaksi Dikirim!" : "Gagal Memproses Transaksi"}</span>
                      <span>{transferResult.msg}</span>
                      
                      {transferResult.txHash && (
                        <div className="mt-3 flex items-center gap-1.5">
                          <span className="text-[10px] font-mono select-all font-bold text-slate-400">Hash: {transferResult.txHash}</span>
                          <a 
                            href={`https://optimistic.etherscan.io/tx/${transferResult.txHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-indigo-400 hover:underline flex items-center gap-1 leading-none font-bold font-mono"
                          >
                            Explore <ExternalLink className="size-2.5" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Submit Trigger */}
              <button
                type="submit"
                disabled={transferLoading || !wallet.isConnected || wallet.type === "readonly"}
                className={`w-full font-bold text-xs py-3 px-4 rounded-xl transition shadow-md active:scale-[0.98] border ${
                  wallet.isConnected && wallet.type !== "readonly"
                    ? "bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-400/20"
                    : "bg-slate-800 text-slate-500 border-slate-850 cursor-not-allowed"
                }`}
              >
                {transferLoading ? "Menandatangani & Mengirim Transaksi..." : "Kirim Transaksi ke Blockchain"}
              </button>
            </form>
          </div>

          {/* 4. Real Network Transfer Logs (History) */}
          {wallet.isConnected && (
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                  <History className="size-4.5 text-indigo-400" />
                  Riwayat Transaksi Real (USDT L2 Logs)
                </h3>
                <span className="text-[10px] text-slate-500 font-mono">Mengecek 15,000 Blok Terakhir</span>
              </div>

              {historyLoading ? (
                <div className="py-6 text-center text-xs text-slate-500 font-mono flex items-center justify-center gap-2">
                  <RefreshCw className="size-3.5 text-indigo-400 animate-spin" />
                  Memindai log blockchain...
                </div>
              ) : history.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 font-mono">
                  Tidak ditemukan aktivitas logs transfer koin USDT di asalnya pada blocks rentang ini.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px] font-mono leading-relaxed border-collapse">
                    <thead>
                      <tr className="border-b border-slate-850 text-slate-500 uppercase tracking-tight">
                        <th className="py-2.5">Tipe</th>
                        <th className="py-2.5">Pengirim / Penerima</th>
                        <th className="py-2.5 text-right">Jumlah</th>
                        <th className="py-2.5 text-right">Link</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850">
                      {history.map((tx, idx) => (
                        <tr key={idx} className="hover:bg-slate-950/40">
                          <td className="py-3">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              tx.type === "SEND"
                                ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                            }`}>
                              {tx.type}
                            </span>
                          </td>
                          <td className="py-3 text-slate-300">
                            {tx.type === "SEND" ? (
                              <span className="truncate block max-w-[120px] sm:max-w-xs" title={tx.to}>Ke: {tx.to}</span>
                            ) : (
                              <span className="truncate block max-w-[120px] sm:max-w-xs" title={tx.from}>Dari: {tx.from}</span>
                            )}
                          </td>
                          <td className="py-3 text-right font-bold text-slate-100">
                            {tx.amount} USDT
                          </td>
                          <td className="py-3 text-right">
                            <a
                              href={`https://optimistic.etherscan.io/tx/${tx.transactionHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                            className="text-indigo-400 hover:underline font-bold inline-flex items-center gap-1 leading-none"
                            title="Buka block explorer"
                          >
                            Explore
                          </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Etherscan v2 Live Explorer Widget */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800/80 pb-3 gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                  <Network className="size-4.5 text-indigo-400" />
                  Etherscan Live Explorer (V2 API)
                </h3>
                <p className="text-xs text-slate-400 font-sans mt-0.5">
                  Kueri live data historis terverifikasi langsung dari database Etherscan API.
                </p>
              </div>
              <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-indigo-950 text-indigo-300 border border-indigo-900 self-start sm:self-center">
                Etherscan v2 API
              </span>
            </div>

            {/* Address Search & Select Action */}
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                    Pilih Jaringan / Chain
                  </label>
                  <select
                    value={etherscanChainId}
                    onChange={(e) => {
                      const cid = e.target.value;
                      setEtherscanChainId(cid);
                      fetchEtherscanData(etherscanAddressInput, etherscanAction, cid);
                    }}
                    className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 px-3 text-xs font-mono text-slate-200 outline-hidden focus:border-indigo-400"
                  >
                    <option value="10">Optimism Mainnet (10)</option>
                    <option value="1">Ethereum Mainnet (1)</option>
                  </select>
                </div>

                <div className="md:col-span-6">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                    Cek Alamat di Etherscan (Opsional)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 pl-3 pr-10 text-xs font-mono text-slate-200 outline-hidden focus:border-indigo-400"
                      placeholder="0x... (Kosongkan jika tidak diperlukan)"
                      value={etherscanAddressInput}
                      onChange={(e) => setEtherscanAddressInput(e.target.value)}
                    />
                    <button
                      onClick={() => fetchEtherscanData(etherscanAddressInput, etherscanAction, etherscanChainId)}
                      className="absolute right-2.5 top-1.5 p-1 text-slate-400 hover:text-white transition"
                      title="Cari"
                    >
                      <Search className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="md:col-span-3">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                    Preset Alamat Tes
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const tAddr = "0xa4b3ab9f46ee6f839bdea48661be55d3e5c1ba24";
                      setEtherscanAddressInput(tAddr);
                      fetchEtherscanData(tAddr, etherscanAction, etherscanChainId);
                    }}
                    className="w-full text-left bg-slate-950 hover:bg-slate-900 border border-slate-850 rounded-xl py-2 px-3 text-[11px] font-mono text-indigo-400 flex items-center justify-between transition"
                  >
                    <span>0xa4b3ab9f...ba24</span>
                    <ChevronRight className="size-3" />
                  </button>
                </div>
              </div>

              {/* Action Filters Tabs */}
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setEtherscanAction("txsBeaconWithdrawal");
                    fetchEtherscanData(etherscanAddressInput, "txsBeaconWithdrawal", etherscanChainId);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                    etherscanAction === "txsBeaconWithdrawal"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-md shadow-indigo-500/10"
                      : "bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Beacon Withdrawals
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEtherscanAction("txlist");
                    fetchEtherscanData(etherscanAddressInput, "txlist", etherscanChainId);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                    etherscanAction === "txlist"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-md shadow-indigo-500/10"
                      : "bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Normal Tx List
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEtherscanAction("tokentx");
                    fetchEtherscanData(etherscanAddressInput, "tokentx", etherscanChainId);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold border transition ${
                    etherscanAction === "tokentx"
                      ? "bg-indigo-600 border-indigo-400 text-white shadow-md shadow-indigo-500/10"
                      : "bg-slate-950 border-slate-850 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  ERC20 Transfers
                </button>
              </div>
            </div>

            {/* Results Grid / Table */}
            {etherscanLoading ? (
              <div className="py-12 text-center text-xs text-slate-500 font-mono flex items-center justify-center gap-2">
                <RefreshCw className="size-4 text-indigo-400 animate-spin" />
                Dihubungkan ke Etherscan API...
              </div>
            ) : etherscanError ? (
              <div className="bg-rose-950/20 border border-rose-900/40 rounded-xl p-4 text-xs text-rose-300 font-mono leading-relaxed">
                <p className="font-bold mb-1">Status Etherscan API:</p>
                <p className="text-[11px]">{etherscanError}</p>
                <p className="text-[10px] text-slate-500 mt-2">
                  Tips: Kueri Beacon Withdrawals hanya mengembalikan data jika validator Ethereum POS melakukan withdrawal reward ke alamat ini di L2 Optimism (Chain ID: 10).
                </p>
              </div>
            ) : etherscanResults.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-mono border border-dashed border-slate-800 rounded-2xl">
                Tidak ada data histori ditemukan pada aksi "{etherscanAction}" untuk wallet terpilih.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-850/60 rounded-2xl">
                <table className="w-full text-left text-[11px] font-mono leading-relaxed border-collapse">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-850 text-slate-400 font-bold uppercase tracking-tight text-[10px]">
                      {etherscanAction === "txsBeaconWithdrawal" ? (
                        <>
                          <th className="py-2.5 px-3">Idx / Val</th>
                          <th className="py-2.5 px-3">Block / Waktu</th>
                          <th className="py-2.5 px-3 text-right">Reward</th>
                        </>
                      ) : (
                        <>
                          <th className="py-2.5 px-3">Tx Hash</th>
                          <th className="py-2.5 px-3">From / To</th>
                          <th className="py-2.5 px-3 text-right">Nilai</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 bg-slate-950/20">
                    {etherscanResults.slice(0, 15).map((item, index) => {
                      if (etherscanAction === "txsBeaconWithdrawal") {
                        const amountGwei = parseFloat(item.amount || "0");
                        const valEth = (amountGwei / 1000000000).toFixed(6);

                        return (
                          <tr key={index} className="hover:bg-slate-900/40">
                            <td className="py-2.5 px-3">
                              <span className="text-slate-300 font-bold">W-{item.withdrawalIndex || item.index || index}</span>
                              <span className="block text-[9px] text-slate-500">Val: {item.validatorIndex}</span>
                            </td>
                            <td className="py-2.5 px-3 text-left">
                              <span className="text-slate-300 block">Block #{item.blockNumber}</span>
                              <span className="text-[9px] text-slate-500 block">
                                {item.timestamp ? new Date(parseInt(item.timestamp) * 1000).toLocaleString("id-ID") : "N/A"}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-bold text-emerald-400">
                              {valEth} ETH
                              <span className="block text-[9px] text-slate-500 font-normal">{amountGwei.toLocaleString()} Gwei</span>
                            </td>
                          </tr>
                        );
                      } else {
                        const isErc20 = etherscanAction === "tokentx";
                        const isSend = item.from?.toLowerCase() === etherscanAddressInput.toLowerCase();
                        let displayValue = "0";
                        if (isErc20) {
                          const decimals = parseInt(item.tokenDecimal || "18");
                          displayValue = parseFloat(ethers.formatUnits(item.value || "0", decimals)).toFixed(4);
                        } else {
                          displayValue = parseFloat(ethers.formatEther(item.value || "0")).toFixed(5);
                        }

                        return (
                          <tr key={index} className="hover:bg-slate-900/40">
                            <td className="py-3 px-3">
                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold inline-block mb-1 ${
                                isSend
                                  ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                                  : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              }`}>
                                {isSend ? "SEND" : "RECV"}
                              </span>
                              <a
                                href={`https://optimistic.etherscan.io/tx/${item.hash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block font-bold text-indigo-400 hover:underline select-all text-[10px]"
                                title={item.hash}
                              >
                                {item.hash ? `${item.hash.slice(0, 6)}...${item.hash.slice(-4)}` : "Explore"}
                              </a>
                            </td>
                            <td className="py-3 px-3">
                              <span className="text-slate-400 block truncate max-w-[100px] sm:max-w-xs" title={item.from}>
                                F: {item.from ? `${item.from.slice(0, 6)}...${item.from.slice(-4)}` : "N/A"}
                              </span>
                              <span className="text-slate-400 block truncate max-w-[100px] sm:max-w-xs" title={item.to}>
                                T: {item.to ? `${item.to.slice(0, 6)}...${item.to.slice(-4)}` : "N/A"}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <span className="text-slate-100 font-bold block">
                                {displayValue} {isErc20 ? (item.tokenSymbol || "ERC20") : "ETH"}
                              </span>
                              <span className="text-[9px] text-slate-500 block">
                                {item.timeStamp ? new Date(parseInt(item.timeStamp) * 1000).toLocaleDateString() : "N/A"}
                              </span>
                            </td>
                          </tr>
                        );
                      }
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

        {/* Right Column (Gemini chat bot): col-span-4 */}
        <div className="lg:col-span-5">
          <AiAssistant 
            chatHistory={chatHistory}
            onSendMessage={handleSendMessage}
            isSendingMessage={isSendingMessage}
            onClearHistory={handleClearHistory}
          />
        </div>

      </main>

      {/* 5. Complete DApp source code export pack */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12">
        <DappSourceExporter />
      </section>

      {/* 6. Buy ETH Fiat-to-Crypto Modal (MoonPay / Transak) */}
      {isBuyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 relative shadow-2xl space-y-6 my-8">
            {/* Close Button */}
            <button
              onClick={() => setIsBuyModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1.5 hover:bg-slate-800 rounded-xl transition cursor-pointer"
              title="Tutup"
            >
              <X className="size-5" />
            </button>

            {/* Header */}
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="p-2.5 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400 shrink-0">
                <CreditCard className="size-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-1.5">
                  Beli / Top Up ETH
                  <span className="text-[9px] font-bold font-mono bg-indigo-950 text-indigo-300 border border-indigo-900 px-1.5 py-0.5 rounded-full">
                    Optimism L2
                  </span>
                </h3>
                <p className="text-[11px] text-slate-400 font-sans mt-0.5">
                  Top up Ether instan ke Optimism menggunakan partner fiat-to-crypto tepercaya.
                </p>
              </div>
            </div>

            {/* Destination Wallet Address Form */}
            <div className="space-y-2 bg-slate-950 p-4 rounded-2xl border border-slate-850">
              <div className="flex justify-between items-center">
                <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block">
                  Alamat Wallet Penerima (Optimism L2)
                </label>
                {wallet.address && (
                  <button
                    onClick={() => setBuyWalletAddress(wallet.address)}
                    className="text-[9px] font-bold text-indigo-400 hover:underline cursor-pointer"
                    type="button"
                  >
                    Gunakan Dompet Aktif
                  </button>
                )}
              </div>
              <input
                type="text"
                value={buyWalletAddress}
                onChange={(e) => setBuyWalletAddress(e.target.value)}
                placeholder="Masukkan alamat 0x..."
                className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-xs font-mono text-slate-100 focus:border-indigo-400 outline-hidden"
              />
              {!buyWalletAddress ? (
                <p className="text-[10px] text-amber-400 flex items-center gap-1">
                  <Info className="size-3 shrink-0" />
                  Harap masukkan alamat penerima agar tautan partner dapat langsung terisi.
                </p>
              ) : !ethers.isAddress(buyWalletAddress) ? (
                <p className="text-[10px] text-rose-400 flex items-center gap-1">
                  <AlertCircle className="size-3 shrink-0" />
                  Format alamat Ethereum tidak valid.
                </p>
              ) : (
                <p className="text-[10px] text-emerald-400 flex items-center gap-1">
                  <Check className="size-3 shrink-0" />
                  Alamat valid. Tautan prefilled siap digunakan.
                </p>
              )}
            </div>

            {/* Partners Grid */}
            <div className="grid grid-cols-1 gap-4">
              {/* MoonPay */}
              <div className="bg-slate-950/60 hover:bg-slate-950 border border-slate-850 rounded-2xl p-4 transition flex flex-col justify-between space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold font-mono bg-pink-950/40 text-pink-300 border border-pink-900">
                      MoonPay Bridge
                    </span>
                    <h4 className="text-xs font-bold text-slate-100 mt-2">MoonPay Crypto</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Sangat cepat dengan Visa/Mastercard, Apple Pay, Google Pay, dan transfer bank SEPA/UK.
                    </p>
                  </div>
                  <div className="shrink-0 text-pink-400 font-mono font-bold text-xs bg-pink-500/10 border border-pink-500/20 py-1 px-2.5 rounded-lg">
                    MoonPay
                  </div>
                </div>
                <a
                  href={`https://buy.moonpay.com/?currencyCode=eth_optimism${buyWalletAddress && ethers.isAddress(buyWalletAddress) ? `&walletAddress=${buyWalletAddress}` : ""}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition text-center flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg cursor-pointer"
                >
                  Beli via MoonPay
                  <ExternalLink className="size-3.5" />
                </a>
              </div>

              {/* Transak */}
              <div className="bg-slate-950/60 hover:bg-slate-950 border border-slate-850 rounded-2xl p-4 transition flex flex-col justify-between space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold font-mono bg-blue-950/40 text-blue-300 border border-blue-900">
                      Transak Gateway
                    </span>
                    <h4 className="text-xs font-bold text-slate-100 mt-2">Transak Global</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      Mendukung transfer bank lokal di lebih dari 125 negara dengan biaya rendah dan gas optimal.
                    </p>
                  </div>
                  <div className="shrink-0 text-blue-400 font-mono font-bold text-xs bg-blue-500/10 border border-blue-500/20 py-1 px-2.5 rounded-lg">
                    Transak
                  </div>
                </div>
                <a
                  href={`https://global.transak.com/?cryptoCurrencyCode=ETH&network=optimism${buyWalletAddress && ethers.isAddress(buyWalletAddress) ? `&walletAddress=${buyWalletAddress}` : ""}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition text-center flex items-center justify-center gap-1.5 shadow-md hover:shadow-lg cursor-pointer"
                >
                  Beli via Transak
                  <ExternalLink className="size-3.5" />
                </a>
              </div>
            </div>

            {/* Informational tips footer */}
            <div className="bg-indigo-950/20 border border-indigo-950/40 p-4 rounded-2xl text-[10.5px] text-slate-400 leading-normal flex gap-2.5">
              <Info className="size-4 text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-indigo-300 mb-0.5">Keuntungan Membeli Langsung di Optimism L2:</p>
                <p>
                  Dengan membeli ETH langsung di jaringan Optimism, Anda menghindari biaya gas transfer & bridging yang mahal dari Ethereum Mainnet (bisa hemat sampai Rp 200rb+ per transaksi).
                </p>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
