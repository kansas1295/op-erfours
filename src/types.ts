export interface OptimismStatus {
  success: boolean;
  blockNumber: number;
  gasPrice: string;
  chainId: number;
  networkName: string;
  usdtAddress: string;
}

export interface WalletState {
  address: string;
  ethBalance: string;
  usdtBalance: string;
  isConnected: boolean;
  type: "injected" | "simulated" | "readonly";
  label: string;
  privateKey?: string; // only used in simulation test account mode
}

export interface TransactionRecord {
  blockNumber?: number;
  transactionHash: string;
  type: "SEND" | "RECEIVE" | "SIMULATION";
  from: string;
  to: string;
  amount: string;
  symbol: "ETH" | "USDT";
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}
