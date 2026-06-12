import React, { useState } from "react";
import { Account, ContractState, Transaction } from "../types";
import { Send, Key, Flame, Shield, Play, Terminal, AlertTriangle, ShieldCheck, HelpCircle, Layers } from "lucide-react";

interface SimulationControlsProps {
  accounts: Account[];
  contractState: ContractState;
  activeAccountAddress: string;
  onExecuteTx: (
    fnName: string,
    args: { [key: string]: any },
    txFn: (caller: Account) => { success: boolean; error?: string; eventEmitted?: string }
  ) => void;
  transactions: Transaction[];
  onRedeploy: (ratio: number) => void;
  activeActionTab: string;
  setActiveActionTab: (tab: string) => void;
}

export default function SimulationControls({
  accounts,
  contractState,
  activeAccountAddress,
  onExecuteTx,
  transactions,
  onRedeploy,
  activeActionTab,
  setActiveActionTab,
}: SimulationControlsProps) {
  // Transfer state
  const [transferTo, setTransferTo] = useState("");
  const [transferAmount, setTransferAmount] = useState("10,000,000");

  // Approve state
  const [approveSpender, setApproveSpender] = useState("");
  const [approveAmount, setApproveAmount] = useState("5,000,000");

  // TransferFrom state
  const [tfFrom, setTfFrom] = useState("");
  const [tfTo, setTfTo] = useState("");
  const [tfAmount, setTfAmount] = useState("5,000,000");

  // Whitelist state
  const [whitelistAddress, setWhitelistAddress] = useState("");
  const [isAddingWhitelist, setIsAddingWhitelist] = useState(true);

  // Burn state
  const [burnFromAddress, setBurnFromAddress] = useState("");
  const [burnAmount, setBurnAmount] = useState("50,000,000"); // 50M * 10^18 tokens or decimals

  // Change Max Burn state
  const [newMaxBurn, setNewMaxBurn] = useState("0.1");

  // Raindrop state
  const [raindropSettingAddress, setRaindropSettingAddress] = useState("");
  const [authValue, setAuthValue] = useState("5,000,000");
  const [authChallenge, setAuthChallenge] = useState("99382104");
  const [authPartnerId, setAuthPartnerId] = useState("42");

  // Deployment options
  const [deployRatio, setDeployRatio] = useState(2);

  // Staking Pool states
  const [stakeAmount, setStakeAmount] = useState("5,000,000");
  const [unstakeAmount, setUnstakeAmount] = useState("2,000,000");
  const [newRewardRate, setNewRewardRate] = useState("10");

  // active sender metadata
  const senderAccount = accounts.find((a) => a.address === activeAccountAddress);

  // Parse human readable formatting back into raw token units (18 decimals)
  const toRawWei = (amountDisplay: string): string => {
    // Remove commas
    const parsedAmt = amountDisplay.replace(/,/g, "").trim();
    if (isNaN(Number(parsedAmt)) || parsedAmt === "") {
      return "0";
    }
    // Multiply by 10^18
    try {
      // Use strings/numbers for mock safety
      const value = parseFloat(parsedAmt);
      return (value * 10**18).toString();
    } catch {
      return "0";
    }
  };

  const handleTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferTo) return;

    const rawWei = toRawWei(transferAmount);

    onExecuteTx(
      "transfer",
      { to: transferTo, amount: transferAmount },
      (caller) => {
        // Validation logic matching Solidity source
        if (!transferTo || transferTo === "0x0000000000000000000000000000000000000000") {
          return { success: false, error: "Transaction Reverted: doTransfer requires non-zero recipient. require(_to != address(0)) failed." };
        }
        if (transferTo.toLowerCase() === "0x519DE4AdbDE7AeeE000000000000000000000000".toLowerCase()) {
          // Address of token itself (simulated)
          return { success: false, error: "Transaction Reverted: doTransfer forbids transferring to the ERFOURS token address itself. require(_to != address(this)) failed." };
        }

        const calBalance = parseFloat(caller.erfBalance);
        const reqBalance = parseFloat(rawWei);
        if (calBalance < reqBalance) {
          return { success: false, error: "Transaction Reverted: Insufficient sender balance. require(_amount <= balances[_from]) failed." };
        }

        // Apply ledger changes
        caller.erfBalance = (calBalance - reqBalance).toString();
        const recipient = accounts.find((a) => a.address === transferTo);
        if (recipient) {
          recipient.erfBalance = (parseFloat(recipient.erfBalance) + reqBalance).toString();
        }

        const formattedVal = parseFloat(transferAmount).toLocaleString();
        return {
          success: true,
          eventEmitted: `Transfer(from: ${caller.address.substring(0,6)}.., to: ${transferTo.substring(0,6)}.., value: ${formattedVal} ERF)`
        };
      }
    );
  };

  const handleApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveSpender) return;

    const rawWei = toRawWei(approveAmount);

    onExecuteTx(
      "approve",
      { spender: approveSpender, amount: approveAmount },
      (caller) => {
        const allowanceValue = parseFloat(rawWei);
        const existingAllowance = parseFloat(caller.allowance[approveSpender] || "0");

        // Mitigation check : (amount == 0 || allowance == 0)
        if (allowanceValue !== 0 && existingAllowance !== 0) {
          return {
            success: false,
            error: "Transaction Reverted: EVM race condition protection. You MUST reducespender allowance to 0 first! require((_amount == 0) || (allowed[msg.sender][_spender] == 0)) failed."
          };
        }

        caller.allowance[approveSpender] = rawWei;

        const formattedVal = parseFloat(approveAmount).toLocaleString();
        return {
          success: true,
          eventEmitted: `Approval(owner: ${caller.address.substring(0,6)}.., spender: ${approveSpender.substring(0,6)}.., value: ${formattedVal} ERF)`
        };
      }
    );
  };

  const handleTransferFrom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tfFrom || !tfTo) return;

    const rawWei = toRawWei(tfAmount);

    onExecuteTx(
      "transferFrom",
      { from: tfFrom, to: tfTo, amount: tfAmount },
      (caller) => {
        const approvedAmount = parseFloat(caller.allowance[tfFrom] || "0");
        const spendAmount = parseFloat(rawWei);

        // Require allowance
        const sourceAccount = accounts.find((a) => a.address === tfFrom);
        if (!sourceAccount) {
          return { success: false, error: "Transaction Reverted: Invalid source account." };
        }

        // Standard ERFOURS logic checks allowed[from][msg.sender]
        const allowedMapping = sourceAccount.allowance[caller.address] || "0";
        if (parseFloat(allowedMapping) < spendAmount) {
          return {
            success: false,
            error: "Transaction Reverted: Spender allowance insufficient. require(allowed[_from][msg.sender] >= _amount) failed."
          };
        }

        // Require balance
        const sourceBal = parseFloat(sourceAccount.erfBalance);
        if (sourceBal < spendAmount) {
          return { success: false, error: "Transaction Reverted: SafeMath subtraction underflow. require(_amount <= balances[_from]) failed." };
        }

        // Apply deduction
        sourceAccount.allowance[caller.address] = (parseFloat(allowedMapping) - spendAmount).toString();
        sourceAccount.erfBalance = (sourceBal - spendAmount).toString();

        const recipient = accounts.find((a) => a.address === tfTo);
        if (recipient) {
          recipient.erfBalance = (parseFloat(recipient.erfBalance) + spendAmount).toString();
        }

        const formattedVal = parseFloat(tfAmount).toLocaleString();
        return {
          success: true,
          eventEmitted: `Transfer(from: ${tfFrom.substring(0,6)}.., to: ${tfTo.substring(0,6)}.., value: ${formattedVal} ERF)`
        };
      }
    );
  };

  const handleWhitelistDapp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whitelistAddress) return;

    onExecuteTx(
      isAddingWhitelist ? "_whiteListDapp" : "_blackListDapp",
      { dappAddress: whitelistAddress, isAdding: isAddingWhitelist },
      (caller) => {
        // RequireOwner modifiers
        if (caller.address.toLowerCase() !== contractState.ownerAddress.toLowerCase()) {
          return { success: false, error: "Transaction Reverted: Caller is not the contract owner. modifier onlyOwner() failed." };
        }

        const targetAccount = accounts.find((a) => a.address === whitelistAddress);
        if (targetAccount) {
          targetAccount.isWhitelisted = isAddingWhitelist;
        }

        return {
          success: true,
          eventEmitted: `DappWhitelistUpdated(dappAddress: ${whitelistAddress.substring(0,8)}.., status: ${isAddingWhitelist})`
        };
      }
    );
  };

  const handleChangeMaxBurn = (e: React.FormEvent) => {
    e.preventDefault();

    const rawWei = toRawWei(newMaxBurn);

    onExecuteTx(
      "changeMaxBurn",
      { newMaxBurnLimit: newMaxBurn },
      (caller) => {
        if (caller.address.toLowerCase() !== contractState.ownerAddress.toLowerCase()) {
          return { success: false, error: "Transaction Reverted: Only the contract owner can change Max Burn limit. modifier onlyOwner() failed." };
        }

        contractState.maxBurn = rawWei;

        return {
          success: true,
          eventEmitted: `MaxBurnChanged(newBurnLimit: ${newMaxBurn} ERF)`
        };
      }
    );
  };

  const handleBurn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!burnFromAddress) return;

    const rawWei = toRawWei(burnAmount);

    onExecuteTx(
      "burn",
      { fromAccount: burnFromAddress, amount: burnAmount },
      (caller) => {
        // Dapp modifiers
        if (!caller.isWhitelisted) {
          return { success: false, error: "Transaction Reverted: Burn error. Caller is not whitelisted as a Dapp. modifier onlyFromDapps(...) failed." };
        }

        const fromAcc = accounts.find((a) => a.address === burnFromAddress);
        if (!fromAcc) {
          return { success: false, error: "Transaction Reverted: Subject account not found." };
        }

        // Amount checks
        const reqBurn = parseFloat(rawWei);
        const maxBurnLimit = parseFloat(contractState.maxBurn);
        if (reqBurn < maxBurnLimit) {
          return { success: false, error: "Transaction Reverted: Burn amount is below current MAX_BURN floor threshold. require(amount >= MAX_BURN) failed." };
        }

        // Balance check
        const currentBal = parseFloat(fromAcc.erfBalance);
        if (currentBal < reqBurn) {
          return { success: false, error: "Transaction Reverted: Subject balance is insufficient for burning. require(amount <= balances[_from]) failed." };
        }

        // Subtract from account and contract totals
        fromAcc.erfBalance = (currentBal - reqBurn).toString();
        contractState.totalSupply = (parseFloat(contractState.totalSupply) - reqBurn).toString();

        const formattedVal = parseFloat(burnAmount).toLocaleString();
        return {
          success: true,
          eventEmitted: `dappBurned(dapp: ${caller.address.substring(0,6)}.., amount: ${formattedVal} ERF) • Transfer(account: ${fromAcc.address.substring(0,6)}.., to: 0x0000.., value: ${formattedVal} ERF)`
        };
      }
    );
  };

  const handleSetRaindropAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!raindropSettingAddress) return;

    onExecuteTx(
      "setRaindropAddress",
      { raindropAddress: raindropSettingAddress },
      (caller) => {
        if (caller.address.toLowerCase() !== contractState.ownerAddress.toLowerCase()) {
          return { success: false, error: "Transaction Reverted: Only the contract owner can set target Raindrop contract. modifier onlyOwner() failed." };
        }

        contractState.raindropAddress = raindropSettingAddress;

        return {
          success: true,
          eventEmitted: `RaindropAddressSet(raindrop: ${raindropSettingAddress.substring(0,8)}..)`
        };
      }
    );
  };

  const handleAuthenticateChallenge = (e: React.FormEvent) => {
    e.preventDefault();

    const rawWei = toRawWei(authValue);

    onExecuteTx(
      "authenticate",
      { value: authValue, challenge: authChallenge, partnerId: authPartnerId },
      (caller) => {
        // Authenticate contract must be configured
        if (contractState.raindropAddress === "0x0000000000000000000000000000000000000000") {
          return { success: false, error: "Transaction Reverted: Raindrop authenticator contract address is zero. Raindrop(raindropAddress) call will fail." };
        }

        const balValue = parseFloat(rawWei);
        const callerBal = parseFloat(caller.erfBalance);

        if (callerBal < balValue) {
          return { success: false, error: "Transaction Reverted: Challenge validation requires active ERF balance for gas/fee processing fee. require(_amount <= balances[_from]) failed." };
        }

        // Apply auth payment transfer (from caller to contract owner)
        caller.erfBalance = (callerBal - balValue).toString();
        const ownerAcc = accounts.find((a) => a.address.toLowerCase() === contractState.ownerAddress.toLowerCase());
        if (ownerAcc) {
          ownerAcc.erfBalance = (parseFloat(ownerAcc.erfBalance) + balValue).toString();
        }

        const formattedVal = parseFloat(authValue).toLocaleString();
        return {
          success: true,
          eventEmitted: `RaindropChallengePassed(user: ${caller.address.substring(0,6)}.., challenge: ${authChallenge}, fee: ${formattedVal} ERF)`
        };
      }
    );
  };

  const handleStake = (e: React.FormEvent) => {
    e.preventDefault();
    const rawWei = toRawWei(stakeAmount);
    const amountVal = parseFloat(rawWei);

    onExecuteTx(
      "stake",
      { amount: stakeAmount },
      (caller) => {
        if (amountVal <= 0) {
          return { success: false, error: "Transaction Reverted: Cannot stake 0 or negative tokens. require(_amount > 0) failed." };
        }
        const userBal = parseFloat(caller.erfBalance);
        if (userBal < amountVal) {
          return { success: false, error: "Transaction Reverted: Insufficient ERF balance to complete stake operation. require(balances[msg.sender] >= _amount) failed." };
        }

        // Subtract from balance, add to staked
        caller.erfBalance = (userBal - amountVal).toString();
        const prevStaked = parseFloat(caller.stakedBalance || "0");
        caller.stakedBalance = (prevStaked + amountVal).toString();

        // Update overall total staked in contract state
        const prevTotalStaked = parseFloat(contractState.totalStaked || "0");
        contractState.totalStaked = (prevTotalStaked + amountVal).toString();

        const formattedStake = parseFloat(stakeAmount).toLocaleString();
        return {
          success: true,
          eventEmitted: `Staked(user: ${caller.address}, amount: ${formattedStake} ERF)`
        };
      }
    );
  };

  const handleUnstake = (e: React.FormEvent) => {
    e.preventDefault();
    const rawWei = toRawWei(unstakeAmount);
    const amountVal = parseFloat(rawWei);

    onExecuteTx(
      "unstake",
      { amount: unstakeAmount },
      (caller) => {
        if (amountVal <= 0) {
          return { success: false, error: "Transaction Reverted: Cannot unstake 0 or negative tokens. require(_amount > 0) failed." };
        }
        const userStaked = parseFloat(caller.stakedBalance || "0");
        if (userStaked < amountVal) {
          return { success: false, error: "Transaction Reverted: Insufficient staked balance to unstake. require(stakedBalances[msg.sender] >= _amount) failed." };
        }

        // Subtract from staked balance, add to wallet balance
        caller.stakedBalance = (userStaked - amountVal).toString();
        const prevBal = parseFloat(caller.erfBalance);
        caller.erfBalance = (prevBal + amountVal).toString();

        // Update contract global total staked
        const prevTotalStaked = parseFloat(contractState.totalStaked || "0");
        contractState.totalStaked = Math.max(0, prevTotalStaked - amountVal).toString();

        const formattedUnstake = parseFloat(unstakeAmount).toLocaleString();
        return {
          success: true,
          eventEmitted: `Unstaked(user: ${caller.address}, amount: ${formattedUnstake} ERF)`
        };
      }
    );
  };

  const handleClaimRewards = (e: React.FormEvent) => {
    e.preventDefault();

    onExecuteTx(
      "claimRewards",
      {},
      (caller) => {
        const claimable = parseFloat(caller.pendingStakingRewards || "0");
        if (claimable <= 0) {
          return { success: false, error: "Transaction Reverted: No claimable staking rewards accrued yet. require(totalClaimable > 0) failed." };
        }

        const poolAvailable = parseFloat(contractState.rewardPoolBalance || "0");
        if (poolAvailable < claimable) {
          return { success: false, error: "Transaction Reverted: Staking Pool RFI reward reserves exhausted. require(rewardPoolBalance >= totalClaimable) failed." };
        }

        // Deduct from reward reserves
        contractState.rewardPoolBalance = (poolAvailable - claimable).toString();

        // Clear user's pending, and payout to their balance
        caller.pendingStakingRewards = "0";
        const currentBal = parseFloat(caller.erfBalance);
        caller.erfBalance = (currentBal + claimable).toString();

        const formattedRewards = (claimable / 10**18).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 });
        return {
          success: true,
          eventEmitted: `RewardClaimed(user: ${caller.address}, amount: ${formattedRewards} ERF)`
        };
      }
    );
  };

  const handleConfigureStaking = (e: React.FormEvent) => {
    e.preventDefault();
    const rawRateWei = toRawWei(newRewardRate);

    onExecuteTx(
      "configureStaking",
      { newPoolRewardRate: newRewardRate },
      (caller) => {
        if (!caller.isOwner) {
          return { success: false, error: "Transaction Reverted: Caller is not authorized. onlyOwner modifier failed." };
        }

        // Update reward rate per block
        contractState.stakingRewardRate = rawRateWei;

        const formattedRate = parseFloat(newRewardRate).toLocaleString();
        return {
          success: true,
          eventEmitted: `RewardRateUpdated(newRate: ${formattedRate} ERF/Block)`
        };
      }
    );
  };

  const handleRedeployContract = (e: React.FormEvent) => {
    e.preventDefault();
    onRedeploy(deployRatio);
  };  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden flex flex-col xl:flex-row h-[780px]" id="simulation-controls-container">
      {/* Playgrounds panel */}
      <div className="xl:w-7/12 flex flex-col h-full overflow-hidden">
        {/* Menu Tabs */}
        <div className="flex bg-slate-900/90 px-4 pt-3 border-b border-slate-700/80 gap-1.5 shrink-0 overflow-x-auto">
          {[
            { id: "erc20", title: "ERC20 Actions", icon: Send },
            { id: "burn", title: "Dapp Burning", icon: Flame },
            { id: "staking", title: "Staking Pool", icon: Layers },
            { id: "raindrop", title: "Raindrop MFA", icon: Shield },
            { id: "deploy", title: "Deploy Settings", icon: Play },
          ].map((tab) => {
            const IconComponent = tab.icon;
            const isTabActive = activeActionTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveActionTab(tab.id)}
                className={`flex items-center gap-1.5 text-xs py-2 px-3 border-t border-x rounded-t-lg font-bold font-mono transition-all -mb-[1px] ${
                  isTabActive
                    ? "bg-slate-800 border-slate-700 text-indigo-300 shadow-md"
                    : "bg-transparent border-transparent hover:bg-slate-800/50 text-slate-400 hover:text-slate-200"
                }`}
              >
                <IconComponent className={`size-3.5 ${isTabActive ? "text-indigo-400" : "text-slate-400"}`} />
                {tab.title}
              </button>
            );
          })}
        </div>

        {/* Dynamic Form Area */}
        <div className="flex-1 overflow-y-auto p-5 text-slate-100">
          {/* Active caller preview */}
          <div className="bg-indigo-950/25 rounded-xl p-3 border border-indigo-500/20 mb-5 text-xs flex justify-between items-center">
            <div>
              <span className="text-[10px] uppercase font-mono font-bold text-indigo-400 block tracking-wider">Active Tx Caller (msg.sender)</span>
              <span className="font-bold text-slate-100 font-sans">{senderAccount?.label}</span>
              <span className="text-[10px] font-mono text-indigo-300 block mt-0.5">{senderAccount?.address}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-mono font-bold text-slate-400 block tracking-wider">Available Balance</span>
              <span className="font-bold font-mono text-indigo-300 block pr-1 leading-normal">
                {(parseFloat(senderAccount?.erfBalance || "0") / 10**18).toLocaleString()} ERF
              </span>
            </div>
          </div>

          {activeActionTab === "erc20" && (
            <div className="space-y-6">
              {/* Transfer Form */}
              <form onSubmit={handleTransfer} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Send className="size-3.5 text-indigo-400" />
                    transfer(to, amount)
                  </h3>
                  <span className="text-[10px] text-indigo-400 font-mono font-bold">Standard ERC20</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Recipient Address (_to)
                    </label>
                    <select
                      value={transferTo}
                      onChange={(e) => setTransferTo(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2.5 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      required
                    >
                      <option value="" className="bg-slate-900">Select recipient...</option>
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address} className="bg-slate-900">
                          {a.label} ({a.address.substring(0,8)}...)
                        </option>
                      ))}
                      <option value="0x0000000000000000000000000000000000000000" className="bg-slate-900">Zero Address (0x0)</option>
                      <option value="0x519DE4AdbDE7AeeE000000000000000000000000" className="bg-slate-900">ERFOURS Contract (Forbid)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Amount (_amount)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={transferAmount}
                        onChange={(e) => setTransferAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 pl-2.5 pr-10 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                        placeholder="e.g. 10,000,000"
                        required
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-bold text-slate-500 font-mono">ERF</span>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20"
                >
                  Send transfer() Tx
                </button>
              </form>

              {/* Approve Form */}
              <form onSubmit={handleApprove} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Key className="size-3.5 text-indigo-400" />
                    approve(spender, amount)
                  </h3>
                  <span className="text-[10px] text-amber-400 font-mono font-bold">Exploit mitigations</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  NOTE: ERFOURS code requires reset allowance to 0 first! If other amount exists, non-zero approval will revert.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Authorized Spender (_spender)
                    </label>
                    <select
                      value={approveSpender}
                      onChange={(e) => setApproveSpender(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2.5 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      required
                    >
                      <option value="" className="bg-slate-900">Select spender...</option>
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address} className="bg-slate-900">
                          {a.label} ({a.address.substring(0,8)}...)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Allowed Amount (_amount)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={approveAmount}
                        onChange={(e) => setApproveAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 pl-2.5 pr-10 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                        placeholder="e.g. 5,000,000"
                        required
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-bold text-slate-500 font-mono">ERF</span>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20"
                >
                  Send approve() Tx
                </button>
              </form>

              {/* TransferFrom Form */}
              <form onSubmit={handleTransferFrom} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Send className="size-3.5 text-indigo-400" />
                    transferFrom(from, to, amount)
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono font-bold">Standard ERC20 spending</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Sender Source (_from)
                    </label>
                    <select
                      value={tfFrom}
                      onChange={(e) => setTfFrom(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2 text-xs font-mono text-slate-250 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      required
                    >
                      <option value="" className="bg-slate-900">Select source...</option>
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address} className="bg-slate-900">
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Recipient (_to)
                    </label>
                    <select
                      value={tfTo}
                      onChange={(e) => setTfTo(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2 text-xs font-mono text-slate-250 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      required
                    >
                      <option value="" className="bg-slate-900">Select recipient...</option>
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address} className="bg-slate-900">
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Spend Amount (_amount)
                    </label>
                    <input
                      type="text"
                      value={tfAmount}
                      onChange={(e) => setTfAmount(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2 text-xs font-mono text-slate-250 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      placeholder="e.g. 5,000,000"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20"
                >
                  Send transferFrom() Tx
                </button>
              </form>
            </div>
          )}

          {activeActionTab === "burn" && (
            <div className="space-y-6">
              {/* Whitelist Settings */}
              <form onSubmit={handleWhitelistDapp} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Shield className="size-3.5 text-indigo-400" />
                    _whiteListDapp / _blackListDapp (OnlyOwner)
                  </h3>
                  <span className="text-[10px] text-rose-400 font-mono font-bold">Governance</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Dapp Contract Address
                    </label>
                    <select
                      value={whitelistAddress}
                      onChange={(e) => setWhitelistAddress(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2.5 text-xs font-mono text-slate-250 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      required
                    >
                      <option value="" className="bg-slate-900">Select contract...</option>
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address} className="bg-slate-900">
                          {a.label} ({a.address.substring(0,8)}...)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Whitelist Operation Status
                    </label>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingWhitelist(true)}
                        className={`text-xs py-1 px-3 border rounded-md font-bold transition font-sans ${
                          isAddingWhitelist ? "bg-emerald-500/20 border-emerald-500 text-emerald-300" : "bg-slate-950 border-slate-700 text-slate-400"
                        }`}
                      >
                        Whitelist (Allow)
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddingWhitelist(false)}
                        className={`text-xs py-1 px-3 border rounded-md font-bold transition font-sans ${
                          !isAddingWhitelist ? "bg-rose-500/20 border-rose-500 text-rose-300" : "bg-slate-950 border-slate-700 text-slate-400"
                        }`}
                      >
                        Blacklist (Deny)
                      </button>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20"
                >
                  Apply Whitelist Transaction
                </button>
              </form>

              {/* Change Max Burn Settings */}
              <form onSubmit={handleChangeMaxBurn} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Shield className="size-3.5 text-indigo-400" />
                    changeMaxBurn(uint255) (OnlyOwner)
                  </h3>
                  <span className="text-[10px] text-rose-400 font-mono font-bold">Governance</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      New Burn Floor Limit
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={newMaxBurn}
                        onChange={(e) => setNewMaxBurn(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 pl-2.5 pr-10 text-xs font-mono text-slate-205"
                        required
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-bold text-slate-500 font-mono">ERF</span>
                    </div>
                  </div>
                  <div className="flex items-end text-[10px] text-slate-400 pb-2.5 font-sans leading-normal">
                    All burn invocations below this value will revert instantly.
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20"
                >
                  Set New Max Burn limit
                </button>
              </form>

              {/* burn() Call Sandbox */}
              <form onSubmit={handleBurn} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Flame className="size-3.5 text-indigo-400" />
                    burn(address _from, uint256 _value)
                  </h3>
                  <span className="text-[10px] text-sky-400 font-mono font-bold">Whitelisted Dapps only</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  NOTE: Whitelisted dapps can burn tokens *from* accounts. To successfully execute, change msg.sender to a whitelisted dapp address first, and burn more than MAX_BURN floor limit!
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Subject Address to Burn From
                    </label>
                    <select
                      value={burnFromAddress}
                      onChange={(e) => setBurnFromAddress(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2.5 text-xs font-mono text-slate-250 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      required
                    >
                      <option value="" className="bg-slate-900">Select subject...</option>
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address} className="bg-slate-900">
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Value to Burn (_value)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={burnAmount}
                        onChange={(e) => setBurnAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 pl-2.5 pr-10 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                        required
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-bold text-slate-500 font-mono">ERF</span>
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-red-400/20"
                >
                  Send burn() Tx
                </button>
              </form>
            </div>
          )}

          {activeActionTab === "staking" && (
            <div className="space-y-6">
              {/* stake() Form */}
              <form onSubmit={handleStake} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Layers className="size-3.5 text-indigo-400 animate-pulse" />
                    stake(uint256 _amount)
                  </h3>
                  <span className="text-[10px] text-emerald-400 font-mono font-bold">In-Pool Staking</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  Deposit ERF tokens directly from your wallet balance into the compound staking pool. Staked tokens accrue yield per block distributed and calculated dynamically.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Amount to Stake (_amount)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={stakeAmount}
                        onChange={(e) => setStakeAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 pl-2.5 pr-12 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                        required
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-bold text-slate-500 font-mono">ERF</span>
                    </div>
                  </div>
                  <div className="flex items-end justify-start md:justify-end">
                    <div className="text-right text-[10px] text-slate-400 font-mono leading-tight">
                      Available: <span className="font-bold text-slate-200">{parseFloat(senderAccount?.erfBalance || "0").toLocaleString(undefined, { maximumFractionDigits: 2 })}</span> ERF
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-emerald-400/20 shadow-emerald-950/10"
                >
                  Send stake() Tx
                </button>
              </form>

              {/* unstake() Form */}
              <form onSubmit={handleUnstake} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Layers className="size-3.5 text-indigo-400" />
                    unstake(uint256 _amount)
                  </h3>
                  <span className="text-[10px] text-indigo-400 font-mono font-bold">Pool Withdrawal</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  Withdraw staked ERF tokens back to your active wallet address. Any outstanding claimable rewards accumulated up to this transaction are accrued automatically to your pending balances.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Amount to Withdraw (_amount)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={unstakeAmount}
                        onChange={(e) => setUnstakeAmount(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 pl-2.5 pr-12 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                        required
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-bold text-slate-500 font-mono">ERF</span>
                    </div>
                  </div>
                  <div className="flex items-end justify-start md:justify-end">
                    <div className="text-right text-[10px] text-slate-400 font-mono leading-tight">
                      Active Stake: <span className="font-bold text-teal-400">{parseFloat(senderAccount?.stakedBalance || "0").toLocaleString(undefined, { maximumFractionDigits: 2 })}</span> ERF
                    </div>
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20"
                >
                  Send unstake() Tx
                </button>
              </form>

              {/* claimRewards() Form */}
              <form onSubmit={handleClaimRewards} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-4 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    🎁 claimRewards()
                  </h3>
                  <span className="text-[10px] text-amber-400 font-mono font-bold animate-pulse">Compound Yield Payout</span>
                </div>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/60 p-3.5 rounded-lg border border-slate-750/70">
                  <div>
                    <span className="text-[10px] text-slate-400 font-mono block">YOUR CLAIMABLE REWARDS</span>
                    <span className="text-lg font-mono font-bold text-amber-400 leading-tight">
                      {((parseFloat(senderAccount?.pendingStakingRewards || "0")) / 10**18).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })} <span className="text-xs text-slate-400 font-medium font-sans">ERF</span>
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-sans max-w-sm leading-normal">
                    Claim block-by-block accumulated yield directly into your ERC20 trade balance. Rewards are backed by the allocated 15% Staking Reserve pools.
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={parseFloat(senderAccount?.pendingStakingRewards || "0") <= 0}
                  className={`w-full font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border ${
                    parseFloat(senderAccount?.pendingStakingRewards || "0") > 0
                      ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white border-amber-400/20 shadow-amber-950/10 animate-bounce"
                      : "bg-slate-700/50 text-slate-500 border-slate-755 cursor-not-allowed"
                  }`}
                >
                  Send claimRewards() Tx
                </button>
              </form>

              {/* configureStaking() Owner Form */}
              <form onSubmit={handleConfigureStaking} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Shield className="size-3.5 text-indigo-400" />
                    configureStaking(uint256 _newRate) (OnlyOwner)
                  </h3>
                  <span className="text-[10px] text-rose-400 font-mono font-bold">Governance</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      New Reward Velocity (Per block)
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={newRewardRate}
                        onChange={(e) => setNewRewardRate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 pl-2.5 pr-12 text-xs font-mono text-slate-205 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                        required
                      />
                      <span className="absolute right-2.5 top-1.5 text-[10px] font-bold text-slate-500 font-mono">ERF</span>
                    </div>
                  </div>
                  <div className="flex items-end text-[10px] text-slate-400 pb-2 font-sans leading-normal">
                    Owner-configure the distributed yield payout velocity factor computed for all active pool participants.
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-red-400/20"
                >
                  Set New Reward Velocity
                </button>
              </form>
            </div>
          )}

          {activeActionTab === "raindrop" && (
            <div className="space-y-6">
              {/* Configure Raindrop Address */}
              <form onSubmit={handleSetRaindropAddress} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Shield className="size-3.5 text-indigo-400" />
                    setRaindropAddress (OnlyOwner)
                  </h3>
                  <span className="text-[10px] text-rose-400 font-mono font-bold">Governance</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Raindrop Contract Address
                    </label>
                    <select
                      value={raindropSettingAddress}
                      onChange={(e) => setRaindropSettingAddress(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2.5 text-xs font-mono text-slate-250 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                      required
                    >
                      <option value="" className="bg-slate-900">Select Contract Identity...</option>
                      {accounts.map((a) => (
                        <option key={a.address} value={a.address} className="bg-slate-900">
                          {a.label} ({a.address.substring(0,8)}...)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end text-[10px] text-slate-400 pb-2.5 font-sans leading-normal">
                    Enables authenticate() to connect with off-chain challenges.
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20"
                >
                  Set Raindrop Address
                </button>
              </form>

              {/* authenticate challenge Sandbox */}
              <form onSubmit={handleAuthenticateChallenge} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-3.5 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <ShieldCheck className="size-3.5 text-indigo-400" />
                    authenticate(uint256, challenge, partnerId)
                  </h3>
                  <span className="text-[10px] text-sky-400 font-mono font-bold">Raindrop 2FA MFA</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  Simulates a Raindrop 2FA response. Calls Raindrop.authenticate details internally, and transfers the _value ERF payment tokens directly to the contract Owner.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Validation Fee (_value)
                    </label>
                    <input
                      type="text"
                      value={authValue}
                      onChange={(e) => setAuthValue(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2 text-xs font-mono text-slate-250"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Challenge Hash
                    </label>
                    <input
                      type="text"
                      value={authChallenge}
                      onChange={(e) => setAuthChallenge(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2 text-xs font-mono text-slate-250"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                      Partner ID
                    </label>
                    <input
                      type="text"
                      value={authPartnerId}
                      onChange={(e) => setAuthPartnerId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2 text-xs font-mono text-slate-250"
                      required
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-bold text-xs py-2 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-emerald-400/20"
                >
                  Execute authenticate()
                </button>
              </form>
            </div>
          )}

          {activeActionTab === "deploy" && (
            <div className="space-y-6">
              {/* Deploy settings */}
              <form onSubmit={handleRedeployContract} className="bg-slate-905/60 p-4 rounded-xl border border-slate-700/80 space-y-4 shadow-md">
                <div className="flex items-center justify-between border-b border-slate-705 pb-2">
                  <h3 className="text-xs font-bold text-slate-200 uppercase flex items-center gap-1.5 font-mono tracking-wider">
                    <Play className="size-3.5 text-indigo-400" />
                    Deploy ERFOURS Contract Instance
                  </h3>
                  <span className="text-[10px] text-indigo-400 font-mono font-bold">Deployer IDE</span>
                </div>
                <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
                  Redeploying the token contract resets the local virtual machine blockchain. All account balances are restored, allowances cleared, and the total supply dynamically computed using the new deployment ratio value parameter.
                </p>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono block mb-1">
                    Deployment Supply Ratio (_ratio)
                  </label>
                  <select
                    value={deployRatio}
                    onChange={(e) => setDeployRatio(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-md py-1.5 px-2.5 text-xs font-mono text-slate-250 outline-hidden focus:border-indigo-400 focus:ring-1 focus:ring-indigo-400"
                  >
                    <option value={1} className="bg-slate-900">x1 Deploy (gives 1,000,000,000 ERF supply)</option>
                    <option value={2} className="bg-slate-900">x2 Supply Ratio (gives 500,000,000 ERF supply)</option>
                    <option value={5} className="bg-slate-900">x5 Supply Ratio (gives 200,000,000 ERF supply)</option>
                    <option value={10} className="bg-slate-900">x10 Supply Ratio (gives 100,000,000 ERF supply)</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-bold text-xs py-2.5 px-3 rounded-lg transition-transform active:scale-[0.98] shadow-md border border-indigo-400/20 font-sans"
                >
                  Clean Recompile & Redeploy Instantiation
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Monospaced EVM console on the right */}
      <div className="xl:w-5/12 bg-slate-950 font-mono text-xs flex flex-col h-72 xl:h-full border-t xl:border-t-0 xl:border-l border-slate-800">
        <div className="bg-slate-900 px-4 py-3 border-b border-slate-800/80 flex justify-between items-center text-[10px] text-slate-400 font-bold shrink-0">
          <span className="flex items-center gap-1.5 tracking-wider">
            <Terminal className="size-3.5 text-emerald-400" />
            EVM LEDGER CONSOLE FEED
          </span>
          <span className="text-emerald-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-[9px] font-bold uppercase tracking-widest leading-none">live feed</span>
        </div>

        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 select-text">
          {transactions.slice().reverse().map((tx) => (
            <div key={tx.id} className="border-b border-slate-800/60 pb-3 space-y-1.5 last:border-0 last:pb-0">
              <div className="flex justify-between items-start gap-2 flex-wrap">
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded leading-none shrink-0 ${
                  tx.status === "success" ? "bg-emerald-950/80 text-emerald-400 border border-emerald-900/40" : "bg-rose-950/80 text-rose-400 border border-rose-900/40"
                }`}>
                  {tx.status === "success" ? "TX_SUCCESS" : "TX_REVERTED"}
                </span>
                <span className="text-slate-500 text-[10px]" title={tx.timestamp}>
                  [{tx.timestamp.split("T")[1]?.substring(0, 8)}]
                </span>
              </div>

              <div className="text-slate-200 font-bold text-[11px]">
                {tx.functionName}({Object.entries(tx.arguments).map(([k, v]) => `${k}:${v}`).join(", ")})
              </div>

              <div className="text-slate-500 text-[10px] space-y-0.5 leading-snug">
                <div>TX_HASH: <span className="text-slate-400">{tx.txHash}</span></div>
                <div>SENDER: <span className="text-indigo-400">{tx.sender.substring(0, 10)}...</span></div>
                <div>GAS_USED: <span className="text-purple-400">{tx.gasUsed.toLocaleString()} units</span></div>
              </div>

              {tx.status === "success" && tx.eventEmitted && (
                <div className="bg-emerald-950/25 text-emerald-400 p-2 border border-emerald-900/20 rounded text-[10px] whitespace-pre-wrap leading-relaxed">
                  <span className="text-emerald-400 font-bold block mb-0.5 tracking-wider">⚡ EMITTED LOG EVENT</span>
                  {tx.eventEmitted}
                </div>
              )}

              {tx.status === "reverted" && tx.errorMsg && (
                <div className="bg-rose-950/25 text-rose-400 p-2 border border-rose-900/20 rounded text-[10px] whitespace-pre-wrap leading-relaxed flex gap-1.5 items-start">
                  <AlertTriangle className="size-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-rose-400 font-bold block mb-0.5 tracking-wider">⚠️ STACK_REVERTED_ERROR</span>
                    {tx.errorMsg}
                  </div>
                </div>
              )}
            </div>
          ))}

          {transactions.length === 0 && (
            <div className="text-slate-600 text-center py-12">
              No transactions detected in block. Waiting for sandbox instruction triggers...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
