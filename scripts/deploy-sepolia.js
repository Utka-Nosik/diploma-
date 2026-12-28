require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const { ethers } = require('ethers');
const { compile } = require('./compile-contract');

const ARTIFACT_PATH = path.join(__dirname, '..', 'contracts', 'ArtEXMarketplace.artifact.json');

async function main() {
  const privateKey = (process.env.DEPLOYER_PRIVATE_KEY || '').trim();
  const rpcUrl = (process.env.WEB3_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com').trim();
  const chainId = Number(process.env.WEB3_CHAIN_ID || 11155111);
  const explorerUrl = (process.env.WEB3_EXPLORER_URL || 'https://sepolia.etherscan.io').replace(/\/+$/, '');

  if (!privateKey) {
    console.error('❌ DEPLOYER_PRIVATE_KEY is not set in .env');
    process.exit(1);
  }

  const artifact = fs.existsSync(ARTIFACT_PATH)
    ? JSON.parse(fs.readFileSync(ARTIFACT_PATH, 'utf8'))
    : compile();

  const provider = new ethers.JsonRpcProvider(rpcUrl, chainId);
  const wallet = new ethers.Wallet(privateKey, provider);
  const balanceWei = await provider.getBalance(wallet.address);
  const balanceEth = ethers.formatEther(balanceWei);

  console.log(`🔑 Deployer address: ${wallet.address}`);
  console.log(`🌐 Network: Sepolia (chainId ${chainId}) via ${rpcUrl}`);
  console.log(`💰 Balance: ${balanceEth} Sepolia ETH`);

  if (balanceWei === 0n) {
    console.error('❌ Balance is 0 Sepolia ETH. Fund this address with ~0.01 free Sepolia ETH from a faucet and re-run.');
    process.exit(2);
  }

  console.log('🚀 Deploying ArtEXMarketplace.sol...');
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);
  const contract = await factory.deploy();
  const deployTx = contract.deploymentTransaction();
  console.log(`⏳ Tx sent: ${deployTx.hash}`);

  await contract.waitForDeployment();
  const deployedAddress = await contract.getAddress();
  const feeBps = await contract.PLATFORM_FEE_BPS();

  console.log('===============================================');
  console.log(`✅ ArtEXMarketplace deployed to Sepolia!`);
  console.log(`📍 Contract Address: ${deployedAddress}`);
  console.log(`🔍 Etherscan: ${explorerUrl}/address/${deployedAddress}`);
  console.log(`🧾 Deploy Tx: ${explorerUrl}/tx/${deployTx.hash}`);
  console.log(`🛡️ On-chain PLATFORM_FEE_BPS verified: ${feeBps.toString()} (5%)`);
  console.log('===============================================');
}

main().catch((err) => {
  console.error('❌ Deploy failed:', err.message || err);
  process.exit(1);
});
