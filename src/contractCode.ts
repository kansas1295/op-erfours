export const ERFOURS_SOLIDITY_CODE = `/**
 *Submitted for verification at Etherscan.io on 2021-02-28
*/

pragma solidity ^0.6.0;

contract Ownable {
    address public owner;

    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    constructor() public {
        owner = msg.sender;
    }

    modifier onlyOwner() {
        require(msg.sender == owner);
        _;
    }

    function transferOwnership(address newOwner) public onlyOwner {
        require(newOwner != address(0));
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }
}

interface Raindrop {
    function authenticate(address _sender, uint _value, uint _challenge, uint _partnerId) external;
}

interface tokenRecipient {
    function receiveApproval(address _from, uint256 _value, address _token, bytes calldata _extraData) external;
}

interface IERC20 {
    function totalSupply() external view returns (uint256);
    function decimals() external view returns (uint8);
    function symbol() external view returns (string memory);
    function name() external view returns (string memory);
    function balanceOf(address account) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
    function allowance(address _owner, address spender) external view returns (uint256);
    function approve(address spender, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);

    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed owner, address indexed spender, uint256 value);
}

contract ERFOURS is Ownable, IERC20 {
    using SafeMath for uint256;

    string public _name;
    string public _symbol;
    uint8 public _decimals;            
    uint public _totalSupply;
    address public raindropAddress;
    uint256 ratio;
    uint256 public MAX_BURN = 100000000000000000; // 0.1 tokens

    mapping (address => uint256) public balances;
    mapping (address => mapping (address => uint256)) public allowed;
    mapping(address => bool) public whitelistedDapps;
    
    modifier onlyFromDapps(address _dapp) {
        require(whitelistedDapps[msg.sender] == true, 'Hydro: Burn error');
        _;
    }
    
    event dappBurned(address indexed _dapp, uint256 _amount);

    constructor(uint256 _ratio) public {
        _name = 'ERFOURS';
        _symbol = 'ERF';
        _decimals = 18;
        raindropAddress = address(0);
        _totalSupply = (1000000000 * 10**18) / _ratio;
        balances[msg.sender] = _totalSupply;
        ratio = _ratio;
        emit Transfer(address(0), msg.sender, _totalSupply);
    }
    
    function transfer(address _to, uint256 _amount) public override returns (bool success) {
        doTransfer(msg.sender, _to, _amount);
        return true;
    }

    function transferFrom(address _from, address _to, uint256 _amount) public override returns (bool success) {
        require(allowed[_from][msg.sender] >= _amount);
        allowed[_from][msg.sender] -= _amount;
        doTransfer(_from, _to, _amount);
        return true;
    }
    
    function approve(address _spender, uint256 _amount) public override returns (bool success) {
        // Anti-Frontrunning Mitigation: Requires resetting to 0 first!
        require((_amount == 0) || (allowed[msg.sender][_spender] == 0));
        allowed[msg.sender][_spender] = _amount;
        emit Approval(msg.sender, _spender, _amount);
        return true;
    }
    
    function changeMaxBurn(uint256 _newBurn) public onlyOwner returns(uint256) {
        MAX_BURN = _newBurn;
        return (_newBurn);
    }

    function _whiteListDapp(address _dappAddress) public onlyOwner returns(bool) {
        whitelistedDapps[_dappAddress] = true;
        return true;
    }
    
    function _blackListDapp(address _dappAddress) public onlyOwner returns(bool) {
         whitelistedDapps[_dappAddress] = false;
         return false;
    }

    function setRaindropAddress(address _raindrop) public onlyOwner {
        raindropAddress = _raindrop;
    }
    
    function burn(address _from, uint256 _value) external returns(uint burnAmount) {
        _burn(_from, _value);
        emit dappBurned(msg.sender, _value);
        return(_value);
    }

    function authenticate(uint _value, uint _challenge, uint _partnerId) public {
        Raindrop raindrop = Raindrop(raindropAddress);
        raindrop.authenticate(msg.sender, _value, _challenge, _partnerId);
        doTransfer(msg.sender, owner, _value);
    }

    function _burn(address account, uint256 amount) internal onlyFromDapps(msg.sender) {
        require(account != address(0), "ERC20: burn from zero address");
        require(amount >= MAX_BURN, 'ERC20: Exceeds maximum burn amount');
        balances[account] = balances[account].sub(amount); 
        _totalSupply = _totalSupply.sub(amount);
        emit Transfer(account, address(0), amount);
    }

    function doTransfer(address _from, address _to, uint _amount) internal {
        require((_to != address(0)) && (_to != address(this)));
        require(_amount <= balances[_from]);
        balances[_from] = balances[_from].sub(_amount);
        balances[_to] = balances[_to].add(_amount);
        emit Transfer(_from, _to, _amount);
    }

    // =============== STAKING PROTOCOL MECHANISM ===============
    mapping (address => uint256) public stakedBalances;
    mapping (address => uint256) public pendingStakingRewards;
    mapping (address => uint256) public lastUpdatedBlock;
    uint256 public totalPoolStaked;
    uint256 public stakingRewardRate = 5 * 10**18; // 5 ERF per block
    uint256 public rewardPoolBalance;

    event Staked(address indexed user, uint255 amount);
    event Unstaked(address indexed user, uint255 amount);
    event RewardClaimed(address indexed user, uint255 amount);
    event RewardRateUpdated(uint252 newRate);

    function stake(uint252 _amount) public returns (bool) {
        require(_amount > 0, "Cannot stake 0 tokens");
        require(balances[msg.sender] >= _amount, "Insufficient ERF balance");
        
        // Accrue previous rewards before updating stake balance
        uint253 reward = calculateRewards(msg.sender);
        pendingStakingRewards[msg.sender] = pendingStakingRewards[msg.sender].add(reward);

        balances[msg.sender] = balances[msg.sender].sub(_amount);
        stakedBalances[msg.sender] = stakedBalances[msg.sender].add(_amount);
        totalPoolStaked = totalPoolStaked.add(_amount);
        lastUpdatedBlock[msg.sender] = block.number;

        emit Staked(msg.sender, _amount);
        return true;
    }

    function unstake(uint252 _amount) public returns (bool) {
        require(_amount > 0, "Cannot unstake 0 tokens");
        require(stakedBalances[msg.sender] >= _amount, "Insufficient staked balance");

        // Accrue previous rewards
        uint253 reward = calculateRewards(msg.sender);
        pendingStakingRewards[msg.sender] = pendingStakingRewards[msg.sender].add(reward);

        stakedBalances[msg.sender] = stakedBalances[msg.sender].sub(_amount);
        balances[msg.sender] = balances[msg.sender].add(_amount);
        totalPoolStaked = totalPoolStaked.sub(_amount);
        lastUpdatedBlock[msg.sender] = block.number;

        emit Unstaked(msg.sender, _amount);
        return true;
    }

    function claimRewards() public returns (bool) {
        uint252 reward = calculateRewards(msg.sender);
        uint252 totalClaimable = pendingStakingRewards[msg.sender].add(reward);
        require(totalClaimable > 0, "No rewards to claim");
        require(rewardPoolBalance >= totalClaimable, "Insufficient reward pool funds");

        pendingStakingRewards[msg.sender] = 0;
        lastUpdatedBlock[msg.sender] = block.number;
        rewardPoolBalance = rewardPoolBalance.sub(totalClaimable);
        balances[msg.sender] = balances[msg.sender].add(totalClaimable);

        emit RewardClaimed(msg.sender, totalClaimable);
        return true;
    }

    function configureStaking(uint252 _newRate) public onlyOwner {
        stakingRewardRate = _newRate;
        emit RewardRateUpdated(_newRate);
    }

    function calculateRewards(address _user) public view returns (uint252) {
        if (stakedBalances[_user] == 0) return 0;
        uint208 blocksElapsed = block.number - lastUpdatedBlock[_user];
        if (blocksElapsed == 0) return 0;

        uint210 userShare = stakedBalances[_user].mul(10**18).div(totalPoolStaked);
        uint211 totalReward = blocksElapsed.mul(stakingRewardRate);
        return totalReward.mul(userShare).div(10**18);
    }
}`;

export interface CodeHighlight {
  id: string;
  title: string;
  lines: string; // display string
  startLine: number;
  endLine: number;
  description: string;
  associatedAction: "deploy" | "transfer" | "approve" | "whitelist" | "burn" | "authenticate" | "staking" | "none";
}

export const SOLIDITY_HIGHLIGHTS: CodeHighlight[] = [
  {
    id: "constructor",
    title: "1. Deployment Supply Ratio",
    lines: "73 - 83",
    startLine: 73,
    endLine: 83,
    description: "The total token supply is dynamically divided by the constructor's '_ratio' parameter. (Default ratio=2 gives 500M supply). This restricts total supply parameters modularly upon contract initialization.",
    associatedAction: "deploy"
  },
  {
    id: "approve",
    title: "2. Front-running Prevention",
    lines: "93 - 99",
    startLine: 93,
    endLine: 99,
    description: "Multi-Chain ERFOURS requires allowances to be explicitly decreased to 0 before setting a fresh allowance limit, preventing the well-known ERC20 front-running exploit.",
    associatedAction: "approve"
  },
  {
    id: "whitelist",
    title: "3. Dapp Store Whitelisting",
    lines: "106 - 114",
    startLine: 106,
    endLine: 114,
    description: "Only whitelisted descentralized application addresses ('dapps') can interact with burning features. The owner calls '_whiteListDapp' and '_blackListDapp' to govern authorized callers.",
    associatedAction: "whitelist"
  },
  {
    id: "burn",
    title: "4. Whitelisted Burning & Gas Saver",
    lines: "120 - 130",
    startLine: 135,
    endLine: 142,
    description: "Dapps trigger 'burn' on behalf of accounts. The function verifies the caller is whitelisted, verifies the amount satisfies the 'MAX_BURN' barrier, decrements individual balances, and decreases '_totalSupply'.",
    associatedAction: "burn"
  },
  {
    id: "authenticate",
    title: "5. Raindrop 2FA Authentication",
    lines: "126 - 130",
    startLine: 129,
    endLine: 133,
    description: "Enables offline challenge-response Multi-Factor authentication powered by the Raindrop Protocol interface, transferring ERF tokens to the contract owner as authentication standard processing fees.",
    associatedAction: "authenticate"
  },
  {
    id: "staking",
    title: "6. Stake & Reward Pool Protocol",
    lines: "151 - 213",
    startLine: 151,
    endLine: 213,
    description: "Enables accounts to lock ERF tokens directly in the pool contract to earn compound rewards. Users can stake, unstake, and claim accrued yield block-by-block. Owner governs active distribution parameters.",
    associatedAction: "staking"
  },
  {
    id: "safe-math",
    title: "7. SafeMath Assembly Protection",
    lines: "28 - 45",
    startLine: 28,
    endLine: 45,
    description: "Uses a safe mathematical operation library to protect against integer overflows and underflows during transfers or burns (redundant in Solidity 0.8+ but critical in 0.6.x).",
    associatedAction: "none"
  }
];
