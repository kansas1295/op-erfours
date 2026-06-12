import React, { useState } from "react";
import { Account, ContractState, Transaction, ChatMessage } from "./types";
import StateVisualizer from "./components/StateVisualizer";
import ContractInspector from "./components/ContractInspector";
import SimulationControls from "./components/SimulationControls";
import AiAssistant from "./components/AiAssistant";
import { HelpCircle, RefreshCw, Cpu, Layers } from "lucide-react";

export default function App() {
  // Preset addresses
  const ALICE_OWNER = "0x7011b701160601f20000000000000000000041f2";
  const BOB_USER = "0xBcD203487c83300000000000000000000000c833";
  const CHARLIE_USER = "0xDeF407a230000000000000000000000000007a23";
  const DAPP_CONTRACT = "0xdAff93e1000000000000000000000000000093e1";
  const RAINDROP_CONTRACT = "0x619D719200000000000000000000000000007192";

  // Create initial account profiles based on standard ratio = 2 (500,000,000 ERF)
  const getInitialAccountsState = (ratio: number): Account[] => {
    const rawTotalSupply = (1000000000 * 10**18) / ratio;
    const initialRewardPool = rawTotalSupply * 0.15; // allocate 15% for staking rewards
    const startingBlock = 21849104;
    // Alice gets the remaining initial supply after other static drops and reward pool Allocation
    return [
      {
        address: ALICE_OWNER,
        label: "Alice (Contract Owner)",
        erfBalance: (rawTotalSupply - 20000000 * 10**18 - initialRewardPool).toString(),
        isWhitelisted: false,
        allowance: {},
        isOwner: true,
        stakedBalance: "0",
        pendingStakingRewards: "0",
        lastUpdateBlock: startingBlock,
      },
      {
        address: BOB_USER,
        label: "Bob (Standard User)",
        erfBalance: (15000000 * 10**18).toString(), // Bob starts with 15M ERF
        isWhitelisted: false,
        allowance: {},
        stakedBalance: "0",
        pendingStakingRewards: "0",
        lastUpdateBlock: startingBlock,
      },
      {
        address: CHARLIE_USER,
        label: "Charlie (Standard User)",
        erfBalance: "0",
        isWhitelisted: false,
        allowance: {},
        stakedBalance: "0",
        pendingStakingRewards: "0",
        lastUpdateBlock: startingBlock,
      },
      {
        address: DAPP_CONTRACT,
        label: "DappStoreContract (Dapp)",
        erfBalance: (5000000 * 10**18).toString(), // starts with 5M
        isWhitelisted: true, // whitelisted by Owner upon deployment
        allowance: {},
        stakedBalance: "0",
        pendingStakingRewards: "0",
        lastUpdateBlock: startingBlock,
      },
      {
        address: RAINDROP_CONTRACT,
        label: "Raindrop Identity (Oracle)",
        erfBalance: "0",
        isWhitelisted: false,
        allowance: {},
        stakedBalance: "0",
        pendingStakingRewards: "0",
        lastUpdateBlock: startingBlock,
      },
    ];
  };

  const getInitialContractState = (ratio: number): ContractState => {
    const rawTotalSupply = (1000000000 * 10**18) / ratio;
    const initialRewardPool = rawTotalSupply * 0.15;
    return {
      ownerAddress: ALICE_OWNER,
      raindropAddress: RAINDROP_CONTRACT,
      ratio: ratio,
      totalSupply: rawTotalSupply.toString(),
      maxBurn: (100000000000000000).toString(), // 0.1 tokens default
      totalStaked: "0",
      stakingRewardRate: (5 * 10**18).toString(), // 5.0 ERF reward per block default
      rewardPoolBalance: initialRewardPool.toString(),
    };
  };

  // State
  const [ratio, setRatio] = useState(2);
  const [accounts, setAccounts] = useState<Account[]>(getInitialAccountsState(2));
  const [contractState, setContractState] = useState<ContractState>(getInitialContractState(2));
  const [activeAccountAddress, setActiveAccountAddress] = useState<string>(ALICE_OWNER);
  const [blockHeight, setBlockHeight] = useState<number>(21849104);
  const [txCount, setTxCount] = useState<number>(1);
  const [activeActionTab, setActiveActionTab] = useState<string>("erc20");

  const [transactions, setTransactions] = useState<Transaction[]>([
    {
      id: "deploy-tx",
      txHash: "0x3e1daff9000000000000000000000000000000000000000000000000de93bf12",
      timestamp: new Date().toISOString(),
      functionName: "constructor",
      sender: "0x7011b701160601f20000000000000000000041f2",
      arguments: { _ratio: 2 },
      status: "success",
      eventEmitted: "Transfer(from: 0x0000.., to: AliceOwner.., value: 500,000,000 ERF)",
      gasUsed: 841292,
    }
  ]);

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isSendingMessage, setIsSendingMessage] = useState<boolean>(false);

  // Hex hash generator
  const makeMockTxHash = () => {
    const chars = "0123456789abcdef";
    let hash = "0x";
    for (let i = 0; i < 64; i++) {
      hash += chars[Math.floor(Math.random() * 16)];
    }
    return hash;
  };

  const accrueRewards = (
    newBlockHeight: number,
    currentAccounts: Account[],
    currentState: ContractState
  ): { accounts: Account[]; state: ContractState } => {
    const elapsedBlocks = newBlockHeight - blockHeight;
    if (elapsedBlocks <= 0) return { accounts: currentAccounts, state: currentState };

    const totalStaked = parseFloat(currentState.totalStaked || "0");
    const rate = parseFloat(currentState.stakingRewardRate || "5000000000000000000"); // 5 ERF per block
    const rewardPool = parseFloat(currentState.rewardPoolBalance || "0");

    if (totalStaked === 0 || rate === 0 || rewardPool === 0) {
      const updatedAccounts = currentAccounts.map((acc) => {
        if (acc.stakedBalance && parseFloat(acc.stakedBalance) > 0) {
          return { ...acc, lastUpdateBlock: newBlockHeight };
        }
        return acc;
      });
      return { accounts: updatedAccounts, state: currentState };
    }

    let totalDistributed = elapsedBlocks * rate;
    if (totalDistributed > rewardPool) {
      totalDistributed = rewardPool;
    }

    const updatedAccounts = currentAccounts.map((acc) => {
      const userStake = parseFloat(acc.stakedBalance || "0");
      if (userStake > 0) {
        const share = userStake / totalStaked;
        const accrued = totalDistributed * share;
        const currentPending = parseFloat(acc.pendingStakingRewards || "0");
        return {
          ...acc,
          pendingStakingRewards: (currentPending + accrued).toString(),
          lastUpdateBlock: newBlockHeight,
        };
      }
      return acc;
    });

    const nextRewardPool = Math.max(0, rewardPool - totalDistributed);
    const updatedState = {
      ...currentState,
      rewardPoolBalance: nextRewardPool.toString(),
    };

    return { accounts: updatedAccounts, state: updatedState };
  };

  // Execute Tx Logic Router
  const handleExecuteTx = (
    fnName: string,
    args: { [key: string]: any },
    txFn: (caller: Account) => { success: boolean; error?: string; eventEmitted?: string }
  ) => {
    const activeCallerIdx = accounts.findIndex((a) => a.address === activeAccountAddress);
    if (activeCallerIdx === -1) return;

    const blockIncrement = Math.floor(Math.random() * 2) + 1; // standard EVM blocks increment
    const newBlockHeight = blockHeight + blockIncrement;

    // Deep copy state to safely process transitions without direct state mutation
    let clonedAccounts: Account[] = JSON.parse(JSON.stringify(accounts));
    let clonedContractState: ContractState = { ...contractState };

    // Accrue rewards for all staking pools BEFORE state transitions
    const accrual = accrueRewards(newBlockHeight, clonedAccounts, clonedContractState);
    clonedAccounts = accrual.accounts;
    clonedContractState = accrual.state;

    const callerClone = clonedAccounts[activeCallerIdx];

    // Run custom contract simulation business logic
    const outcome = txFn(callerClone);

    const newTxCount = txCount + 1;

    const txRecord: Transaction = {
      id: `tx-${Date.now()}`,
      txHash: makeMockTxHash(),
      timestamp: new Date().toISOString(),
      functionName: fnName,
      sender: activeAccountAddress,
      arguments: args,
      status: outcome.success ? "success" : "reverted",
      gasUsed: outcome.success ? Math.floor(Math.random() * 65000) + 21000 : 21000,
    };

    if (outcome.success) {
      txRecord.eventEmitted = outcome.eventEmitted;
      // Commit state modifications
      setAccounts(clonedAccounts);
      setContractState(clonedContractState);
    } else {
      txRecord.errorMsg = outcome.error;
    }

    setTransactions((prev) => [...prev, txRecord]);
    setTxCount(newTxCount);
    setBlockHeight(newBlockHeight);
  };

  // Trigger Playground transitions from Code Inspector click-throughs
  const handleTriggerSimulationTab = (action: string) => {
    if (action === "deploy") {
      setActiveActionTab("deploy");
    } else if (action === "transfer" || action === "approve") {
      setActiveActionTab("erc20");
    } else if (action === "whitelist" || action === "burn") {
      setActiveActionTab("burn");
    } else if (action === "authenticate") {
      setActiveActionTab("raindrop");
    } else if (action === "staking") {
      setActiveActionTab("staking");
    }
    // Scroll smoothly to SimulationControls panel
    const element = document.getElementById("simulation-controls-container");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Redeploy / Constructor change
  const handleRedeploy = (newRatio: number) => {
    setRatio(newRatio);
    const refreshedAccounts = getInitialAccountsState(newRatio);
    const refreshedContractState = getInitialContractState(newRatio);

    const formattedSupply = (1000000000 / newRatio).toLocaleString();

    const deployTxRecord: Transaction = {
      id: `tx-redeploy-${Date.now()}`,
      txHash: makeMockTxHash(),
      timestamp: new Date().toISOString(),
      functionName: "constructor",
      sender: ALICE_OWNER,
      arguments: { _ratio: newRatio },
      status: "success",
      eventEmitted: `Transfer(from: 0x0000.., to: AliceOwner.., value: ${formattedSupply} ERF) • ContractInitialized(ratio: ${newRatio})`,
      gasUsed: 852930,
    };

    setAccounts(refreshedAccounts);
    setContractState(refreshedContractState);
    setBlockHeight((prev) => prev + 15);
    setTxCount((prev) => prev + 1);
    setTransactions((prev) => [...prev, deployTxRecord]);
    setActiveActionTab("erc20");
  };

  const handleResetChain = () => {
    handleRedeploy(2);
  };

  // AI auditor message sender
  const handleSendAiMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };

    setChatHistory((prev) => [...prev, userMsg]);
    setIsSendingMessage(true);

    try {
      const response = await fetch("/api/gemini/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          chatHistory: chatHistory.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to retrieve smart contract analysis response.");
      }

      const data = await response.json();
      const modelMsg: ChatMessage = {
        id: `msg-model-${Date.now()}`,
        role: "model",
        content: data.text || "I apologize, No text was generated.",
        timestamp: new Date(),
      };

      setChatHistory((prev) => [...prev, modelMsg]);
    } catch (err: any) {
      console.error(err);
      const errMsg: ChatMessage = {
        id: `msg-error-${Date.now()}`,
        role: "model",
        content: `**API Configuration Notice**\n\nCould not fetch response from the AI Smart Contract Auditor service:\n\n${err.message}\n\n*If you are running in a newly deployed environment, please check if your Gemini API key is configured correctly in the **Settings > Secrets** panel.*`,
        timestamp: new Date(),
      };
      setChatHistory((prev) => [...prev, errMsg]);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleClearHistory = () => {
    setChatHistory([]);
  };

  return (
    <div className="bg-[#FAF9F6] min-h-screen text-neutral-800">
      {/* Banner / Header */}
      <header className="bg-white border-b border-neutral-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 text-white p-2 rounded-lg">
              <Layers className="size-5" />
            </div>
            <div>
              <h1 className="text-sm font-black uppercase tracking-tight text-neutral-900 font-sans">
                ERFOURS (ERF) Explorer & Playground
              </h1>
              <p className="text-[10px] text-neutral-500 font-mono font-bold leading-tight">
                Verified Solidity Smart Contract & EVM State Simulator
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs bg-neutral-100 border border-neutral-200 rounded-lg px-3 py-1 text-neutral-600 font-mono">
            <span>NETWORK: <span className="font-bold text-indigo-700">SIMULATED L1 MAINNET</span></span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Info Explainer Header */}
        <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-2xs flex flex-col md:flex-row gap-6">
          <div className="md:w-8/12 space-y-2">
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 font-sans">
              ERFOURS (ERF) Smart Contract Sandbox
            </h2>
            <p className="text-xs text-neutral-600 leading-relaxed font-sans font-medium">
              This application compiles and runs a local, sandboxed simulation of the ERFOURS token smart contract (originally deployed on Ethereum in 2021). Explore the Solidity contract source code, execute standard ERC20 functions (like transfer and approve with front-running mitigations), test Owner-governed whitelisted Dapp burns, or trigger offline Raindrop authentication challenges!
            </p>
          </div>
          <div className="md:w-4/12 bg-indigo-50/50 rounded-xl p-4 border border-indigo-100 flex flex-col justify-between shrink-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 font-sans">
              <Cpu className="size-4 text-indigo-600" />
              Interactive Solidity Mapping
            </div>
            <p className="text-[11px] text-neutral-500 leading-relaxed font-sans font-medium mt-1">
              Actions you take in the smart contract sandbox map directly to the corresponding Solidity functions inside the Inspector!
            </p>
            <div className="text-[10px] font-bold text-indigo-700 font-mono mt-2">
              Compiler Target: Solc ^0.6.0
            </div>
          </div>
        </div>

        {/* Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Metrics & Codes */}
          <div className="lg:col-span-7 space-y-6">
            <StateVisualizer
              accounts={accounts}
              contractState={contractState}
              activeAccountAddress={activeAccountAddress}
              onSelectActiveAccount={setActiveAccountAddress}
              blockHeight={blockHeight}
              txCount={txCount}
              onResetChain={handleResetChain}
            />

            <ContractInspector
              onTriggerSimulationAction={handleTriggerSimulationTab}
              activeActionTab={activeActionTab}
            />
          </div>

          {/* Right Column: Sim Controls & AI Assistant */}
          <div className="lg:col-span-5 space-y-6">
            <SimulationControls
              accounts={accounts}
              contractState={contractState}
              activeAccountAddress={activeAccountAddress}
              onExecuteTx={handleExecuteTx}
              transactions={transactions}
              onRedeploy={handleRedeploy}
              activeActionTab={activeActionTab}
              setActiveActionTab={setActiveActionTab}
            />

            <AiAssistant
              chatHistory={chatHistory}
              onSendMessage={handleSendAiMessage}
              isSendingMessage={isSendingMessage}
              onClearHistory={handleClearHistory}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-neutral-200 bg-white py-6 mt-12 text-center text-xs text-neutral-400 font-sans">
        <p>© 2026 ERFOURS Explorer. Built securely with React, Tailwind v4 and Google Gemini AI.</p>
      </footer>
    </div>
  );
}
