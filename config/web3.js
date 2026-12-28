/**
 * ArtEX Web3 Configuration (Ethereum Sepolia Testnet)
 * Supports both deployed ArtEXMarketplace.sol smart contract mode
 * and direct Sepolia ETH transfer verification fallback when contract address is not set.
 */

const ARTEX_MARKETPLACE_ABI = [
  "function platformOwner() view returns (address)",
  "function PLATFORM_FEE_BPS() view returns (uint256)",
  "function purchaseArtwork(string artworkId, address artist) payable",
  "function getPurchase(string artworkId) view returns (address artist, address buyer, uint256 priceWei, uint256 platformFeeWei, uint256 purchasedAt, bool sold)",
  "function isArtworkSold(string artworkId) view returns (bool)",
  "event ArtworkPurchased(bytes32 indexed artworkHash, string artworkId, address indexed artist, address indexed buyer, uint256 priceWei, uint256 platformFeeWei, uint256 timestamp)"
];

// Demo testnet rate: 10,000,000 KZT = 1 Sepolia ETH
// so a 50,000 KZT artwork costs 0.005 Sepolia ETH (easy to test with free faucet funds)
const DEFAULT_KZT_PER_ETH = 10000000;
// Deployed ArtEXMarketplace.sol on Ethereum Sepolia (tx 0x7bf1c0cf4069a34217ad0963bd4a2e5a7b9ac73dd7b82a7a9606bdad200dd656)
const DEFAULT_SEPOLIA_CONTRACT_ADDRESS = '0x673a97E33b3f31Ca6fa2FBB984710229135A07aB';

function getWeb3Config() {
  const chainId = Number(process.env.WEB3_CHAIN_ID || 11155111);
  const envContract = process.env.WEB3_CONTRACT_ADDRESS;
  const contractAddress = envContract !== undefined
    ? envContract.trim()
    : (chainId === 11155111 ? DEFAULT_SEPOLIA_CONTRACT_ADDRESS : '');
  const rpcUrl = (process.env.WEB3_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com').trim();
  const explorerUrl = (process.env.WEB3_EXPLORER_URL || 'https://sepolia.etherscan.io').replace(/\/+$/, '');
  const kztPerEth = Number(process.env.WEB3_KZT_PER_ETH || DEFAULT_KZT_PER_ETH);

  return {
    chainId,
    chainIdHex: `0x${chainId.toString(16)}`,
    chainName: chainId === 11155111 ? 'Ethereum Sepolia' : `EVM Chain ${chainId}`,
    nativeCurrency: { name: 'SepoliaETH', symbol: 'ETH', decimals: 18 },
    rpcUrl,
    explorerUrl,
    contractAddress: contractAddress || null,
    mode: contractAddress ? 'contract' : 'direct',
    platformFeePercent: 5,
    kztPerEth: Number.isFinite(kztPerEth) && kztPerEth > 0 ? kztPerEth : DEFAULT_KZT_PER_ETH,
    abi: ARTEX_MARKETPLACE_ABI
  };
}

/**
 * Convert an artwork's KZT price into a clean ETH decimal string (min 0.001 ETH).
 */
function computePriceEth(artwork) {
  if (artwork && artwork.blockchain && artwork.blockchain.priceEth) {
    const parsed = Number(artwork.blockchain.priceEth);
    if (Number.isFinite(parsed) && parsed > 0) {
      return String(parsed);
    }
  }
  const { kztPerEth } = getWeb3Config();
  const kzt = Number(artwork && artwork.price) || 0;
  if (kzt <= 0) return '0.001';
  const raw = Math.max(0.001, kzt / kztPerEth);
  return Number(raw.toFixed(6)).toString();
}

module.exports = {
  ARTEX_MARKETPLACE_ABI,
  getWeb3Config,
  computePriceEth
};
