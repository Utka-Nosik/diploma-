# ArtEX Web3 & MetaMask Setup Guide (Ethereum Sepolia Testnet)

ArtEX supports purchasing artworks on-chain via **MetaMask** on the free **Ethereum Sepolia Testnet** (no real money required).

## Live Deployed Smart Contract (Ethereum Sepolia)
- **Contract:** `ArtEXMarketplace.sol` (`solc 0.8.28`)
- **Contract Address:** `0x673a97E33b3f31Ca6fa2FBB984710229135A07aB`
- **Sepolia Etherscan:** https://sepolia.etherscan.io/address/0x673a97E33b3f31Ca6fa2FBB984710229135A07aB
- **Deploy Transaction:** https://sepolia.etherscan.io/tx/0x7bf1c0cf4069a34217ad0963bd4a2e5a7b9ac73dd7b82a7a9606bdad200dd656
- **Platform Fee:** `500 bps` (5% platform fee, 95% paid directly to artist)

## How It Works
1. **Wallet Ownership Proof (`personal_sign`):** Users connect MetaMask in their Profile or Gallery. The backend issues a one-time nonce (`GET /api/web3/nonce`), MetaMask signs it, and `POST /api/web3/wallet/link` verifies the signature with `ethers.verifyMessage` before saving `walletAddress`.
2. **Smart Contract Mode (`contracts/ArtEXMarketplace.sol`):** When `WEB3_CONTRACT_ADDRESS` is configured, clicking **«🦊 Купить»** on any artwork calls `purchaseArtwork(artworkId, artistWallet)` on-chain. The Solidity contract automatically sends **95% to the artist**, **5% platform fee to `platformOwner`**, prevents double-buying, and emits `ArtworkPurchased`.
3. **Direct Sepolia Fallback Mode:** If `WEB3_CONTRACT_ADDRESS` is left empty, ArtEX automatically falls back to direct Sepolia ETH transfers to the artist's wallet and verifies `txHash` directly against Sepolia JSON-RPC.
4. **Backend On-Chain Verification & Anti-Replay:** After MetaMask confirms the block, `POST /api/web3/artworks/:id/verify-purchase` queries Sepolia RPC (`eth_getTransactionReceipt`), validates the event/recipient/amount, rejects reused `txHash` values (`409`), records the buyer as on-chain owner, and links the card directly to **Sepolia Etherscan**.

---

## Deploy `ArtEXMarketplace.sol` to Sepolia in 2 Minutes (Remix IDE)

You do **not** need to expose any private keys to the repository or backend.

1. **Install MetaMask** in your browser (`https://metamask.io`) and switch to **Sepolia Test Network** (enable *Show test networks* in MetaMask settings).
2. **Get free test Sepolia ETH** from any faucet (e.g., Google Cloud Web3 Faucet, Alchemy Sepolia Faucet, or QuickNode Faucet) — `0.05 Sepolia ETH` is more than enough for dozens of demos.
3. Open **[Remix IDE](https://remix.ethereum.org/)**:
   - Create a new file `ArtEXMarketplace.sol` and paste the contents of `contracts/ArtEXMarketplace.sol`.
   - Open the **Solidity Compiler** tab, choose compiler `0.8.20+`, and click **Compile ArtEXMarketplace.sol**.
   - Open the **Deploy & Run Transactions** tab:
     - Set **Environment** to `Injected Provider - MetaMask` (confirm Sepolia `11155111` is selected).
     - Click **Deploy** and confirm in MetaMask.
   - Copy the deployed contract address (`0x...`) from **Deployed Contracts**.
4. **Plug the contract address into ArtEX:**
   - Locally: add `WEB3_CONTRACT_ADDRESS=0xYourContractAddress` to `.env` and restart `npm start`.
   - On Render: open your Render Web Service → **Environment** → add `WEB3_CONTRACT_ADDRESS=0xYourContractAddress` → **Save Changes** (auto-redeploys).
5. **Verify on Etherscan (optional):** Your deployed contract and every artwork purchase will appear publicly at `https://sepolia.etherscan.io/address/0xYourContractAddress`.
