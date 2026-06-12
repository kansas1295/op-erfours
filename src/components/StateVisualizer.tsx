import React from "react";
import { Account, ContractState } from "../types";
import { Coins, Crown, Flame, ShieldAlert, Cpu, Key, RefreshCw, Layers } from "lucide-react";

interface StateVisualizerProps {
  accounts: Account[];
  contractState: ContractState;
  activeAccountAddress: string;
  onSelectActiveAccount: (address: string) => void;
  blockHeight: number;
  txCount: number;
  onResetChain: () => void;
}

export default function StateVisualizer({
  accounts,
  contractState,
  activeAccountAddress,
  onSelectActiveAccount,
  blockHeight,
  txCount,
  onResetChain,
}: StateVisualizerProps) {
  // Format long hex addresses
  const shortenAddress = (addr: string) => {
    if (!addr) return "0x0000...0000";
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  // Safe division for big numbers in display
  const formatTokenAmount = (amountStr: string) => {
    try {
      // Amount is stored as string representing number
      const parsed = parseFloat(amountStr) / 10**18;
      return parsed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 });
    } catch {
      return "0.00";
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn" id="state-visualizer-container">
      {/* Network Header Info */}
      <div className="bg-slate-900 text-white rounded-xl p-4 shadow-md border border-slate-700">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                Local EVM Node Active
              </h3>
              <p className="text-sm font-black font-mono text-emerald-400 tracking-tight">ERFOURS (ERF) Sandbox</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300 font-mono">
            <div className="flex items-center gap-1.5 border-r border-slate-800 pr-4">
              <Layers className="size-4 text-indigo-400" />
              <span>Block: <span className="text-white font-bold">{blockHeight}</span></span>
            </div>
            <div className="flex items-center gap-1.5 border-r border-slate-800 pr-4">
              <Cpu className="size-4 text-purple-400" />
              <span>Tx Count: <span className="text-white font-bold">{txCount}</span></span>
            </div>
            <button
              onClick={onResetChain}
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 hover:text-white px-2.5 py-1 rounded-lg border border-slate-600 transition"
              title="Reset EVM state to deployment defaults"
            >
              <RefreshCw className="size-3 text-amber-400" />
              <span className="font-sans font-bold">Reset State</span>
            </button>
          </div>
        </div>
      </div>

      {/* Contract Parameters */}
      <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
        <h2 className="text-xs font-bold tracking-wider text-slate-300 uppercase flex items-center gap-2 mb-4 font-mono">
          <Coins className="size-4 text-indigo-400" />
          On-Chain Contract Metrics
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
              Total Supply
            </span>
            <span className="text-sm md:text-base font-bold font-mono text-slate-100 tracking-tight">
              {formatTokenAmount(contractState.totalSupply)} <span className="text-xs font-sans text-slate-400 font-medium">ERF</span>
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
              Decimals
            </span>
            <span className="text-lg font-bold font-mono text-slate-100">
              18
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
              Deployment Ratio
            </span>
            <span className="text-lg font-bold font-mono text-indigo-400">
              x{contractState.ratio}
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
              MAX_BURN Limit
            </span>
            <span className="text-sm md:text-base font-bold font-mono text-amber-400">
              {formatTokenAmount(contractState.maxBurn)} <span className="text-xs font-sans text-slate-400 font-medium">ERF</span>
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-700/80 flex flex-col sm:flex-row justify-between text-xs font-mono text-slate-400 gap-2">
          <div>
            Contract Owner: <span className="text-indigo-200 bg-slate-900/80 px-2 py-0.5 rounded font-bold border border-slate-700/60">{shortenAddress(contractState.ownerAddress)}</span>
          </div>
          <div>
            Raindrop contract: <span className="text-purple-200 bg-slate-900/80 px-2 py-0.5 rounded font-bold border border-slate-700/60">
              {contractState.raindropAddress === "0x0000000000000000000000000000000000000000" ? "Not Configured" : shortenAddress(contractState.raindropAddress)}
            </span>
          </div>
        </div>
      </div>

      {/* Simulated ERFOURS Staking Pool Metrics */}
      <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl" id="staking-pool-metrics-container">
        <h2 className="text-xs font-bold tracking-wider text-slate-300 uppercase flex items-center gap-2 mb-4 font-mono">
          <Layers className="size-4 text-indigo-400" />
          Simulated ERFOURS Staking Pool
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
              Total Pool Staked
            </span>
            <span className="text-sm md:text-base font-bold font-mono text-emerald-400 tracking-tight">
              {formatTokenAmount(contractState.totalStaked || "0")} <span className="text-[10px] font-sans text-slate-400 font-medium">ERF</span>
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
              Reward Rate Per Block
            </span>
            <span className="text-sm md:text-base font-bold font-mono text-indigo-400 tracking-tight">
              {formatTokenAmount(contractState.stakingRewardRate || "5000000000000000000")} <span className="text-[10px] font-sans text-slate-400 font-medium">ERF</span>
            </span>
          </div>

          <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block font-mono">
              Reward Pool Available
            </span>
            <span className="text-sm md:text-base font-bold font-mono text-amber-400 tracking-tight">
              {formatTokenAmount(contractState.rewardPoolBalance || "0")} <span className="text-[10px] font-sans text-slate-400 font-medium">ERF</span>
            </span>
          </div>
        </div>
      </div>

      {/* Account List / Environment Context */}
      <div className="bg-slate-800 rounded-xl p-5 border border-slate-700 shadow-xl">
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-700/40">
          <h2 className="text-xs font-bold tracking-wider text-slate-300 uppercase flex items-center gap-2 font-mono">
            <Key className="size-4 text-emerald-400" />
            Active EVM Accounts
          </h2>
          <span className="text-[10px] font-mono text-slate-400">Select sender (msg.sender)</span>
        </div>

        <div className="space-y-3">
          {accounts.map((acc) => {
            const isSelected = acc.address === activeAccountAddress;
            const isOwner = acc.isOwner;

            return (
              <div
                key={acc.address}
                onClick={() => onSelectActiveAccount(acc.address)}
                className={`relative p-3.5 rounded-xl border transition-all cursor-pointer group flex flex-col gap-3 ${
                  isSelected
                    ? "bg-slate-700/40 border-indigo-500 shadow-md ring-1 ring-indigo-500/20"
                    : "bg-slate-900/30 hover:bg-slate-700/25 border-slate-700/50 hover:border-slate-600"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 w-full">
                  {/* Account metadata & badges */}
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg font-mono font-bold text-xs w-9 h-9 flex items-center justify-center border transition ${
                      isSelected ? "bg-gradient-to-br from-indigo-500 to-purple-500 text-white border-indigo-400" : "bg-slate-800 text-slate-300 border-slate-750"
                    }`}>
                      {acc.label[0]}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-bold ${isSelected ? "text-indigo-300" : "text-slate-100"}`}>
                          {acc.label}
                        </span>
                        {/* Badge Tags */}
                        {isOwner && (
                          <span className="inline-flex items-center gap-0.5 bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">
                            <Crown className="size-2.5" />
                            Owner
                          </span>
                        )}
                        {acc.isWhitelisted && (
                          <span className="inline-flex items-center gap-0.5 bg-sky-500/10 text-sky-400 border border-sky-500/30 text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">
                            <Flame className="size-2.5 text-sky-400 animate-pulse" />
                            Whitelisted Dapp
                          </span>
                        )}
                        {acc.address === contractState.raindropAddress && (
                          <span className="inline-flex items-center gap-0.5 bg-purple-500/10 text-purple-400 border border-purple-500/30 text-[9px] px-1.5 py-0.5 rounded font-mono font-bold">
                            Raindrop contract
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono mt-0.5">
                        <span>{acc.address}</span>
                      </div>
                    </div>
                  </div>

                  {/* Token Balance */}
                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center pt-2 md:pt-0 border-t md:border-t-0 border-slate-700/60 md:mr-10">
                    <span className="text-[10px] text-slate-400 font-mono block md:hidden">SIMULATED BAL</span>
                    <div className="text-right">
                      <span className="text-sm md:text-base font-bold font-mono text-slate-50 block">
                        {formatTokenAmount(acc.erfBalance)}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-slate-400 font-mono tracking-wider">
                        ERF Balance
                      </span>
                    </div>
                  </div>
                </div>

                {/* Individual Staking Details if active */}
                {(parseFloat(acc.stakedBalance || "0") > 0 || parseFloat(acc.pendingStakingRewards || "0") > 0) && (
                  <div className="flex flex-wrap gap-4 justify-start md:justify-end text-[11px] font-mono pt-2.5 border-t border-slate-700/45 w-full">
                    {parseFloat(acc.stakedBalance || "0") > 0 && (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping shrink-0" />
                        Staked: <strong className="text-slate-205">{formatTokenAmount(acc.stakedBalance || "0")} ERF</strong>
                      </span>
                    )}
                    {parseFloat(acc.pendingStakingRewards || "0") > 0 && (
                      <span className="text-amber-400 flex items-center gap-1 font-bold">
                        🎁 Claimable rewards: <strong className="text-amber-305 bg-amber-450/10 px-2 py-0.5 border border-amber-500/20 rounded">{(parseFloat(acc.pendingStakingRewards || "0") / 10**18).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })} ERF</strong>
                      </span>
                    )}
                  </div>
                )}

                {/* Selection Radio Dot */}
                <div className="absolute right-3 top-3 md:top-1/2 md:-translate-y-1/2 flex items-center justify-center pointer-events-none">
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    isSelected ? "border-indigo-400 bg-slate-800" : "border-slate-600 bg-slate-900"
                  }`}>
                    {isSelected && <div className="w-2 h-2 rounded-full bg-indigo-400" />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Current Sender Info Banner */}
        <div className="bg-slate-900/80 text-slate-300 p-3 rounded-lg border border-slate-700/80 mt-4 text-xs flex items-center gap-2">
          <ShieldAlert className="size-4 text-indigo-400" />
          <p className="leading-tight font-sans">
            Transactions will execute under caller <span className="font-mono bg-slate-800 border border-slate-700 px-1.5 py-0.5 rounded font-bold text-indigo-300">{accounts.find(a => a.address === activeAccountAddress)?.label}</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
