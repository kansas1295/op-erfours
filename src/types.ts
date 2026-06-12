export interface Account {
  address: string;
  label: string;
  erfBalance: string; // stored as string containing big integer or formatted number
  isWhitelisted: boolean;
  allowance: { [spender: string]: string }; // spender => allowed amount in wei / tokens
  isOwner?: boolean;
  stakedBalance?: string; // amount staked by user
  pendingStakingRewards?: string; // accrued claimable rewards
  lastUpdateBlock?: number; // block height where user last accrued rewards
}

export interface Transaction {
  id: string;
  txHash: string;
  timestamp: string;
  functionName: string;
  sender: string;
  arguments: { [key: string]: any };
  status: "success" | "reverted";
  eventEmitted?: string;
  errorMsg?: string;
  gasUsed: number;
}

export interface ContractState {
  ownerAddress: string;
  raindropAddress: string;
  ratio: number;
  totalSupply: string;
  maxBurn: string;
  totalStaked?: string; // total tokens staked in the contract
  stakingRewardRate?: string; // reward per block scaled
  rewardPoolBalance?: string; // balance of reward pool tokens
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
  timestamp: Date;
}
