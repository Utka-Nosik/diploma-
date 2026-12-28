const crypto = require('node:crypto');
const express = require('express');
const { ethers } = require('ethers');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken } = require('../middleware/auth');
const { getWeb3Config, computePriceEth, ARTEX_MARKETPLACE_ABI } = require('../config/web3');

const TX_HASH_RE = /^0x[a-fA-F0-9]{64}$/;
const NONCE_TTL_MS = 10 * 60 * 1000;

// In-memory nonce store: userId -> { nonce, message, expiresAt }
const pendingNonces = new Map();

/**
 * Default on-chain transaction fetcher using Ethereum Sepolia JSON-RPC.
 * Exposed via router._setTxFetcher for deterministic offline unit tests.
 */
let txFetcher = async (txHash, cfg) => {
  const provider = new ethers.JsonRpcProvider(cfg.rpcUrl, cfg.chainId);
  const [tx, receipt] = await Promise.all([
    provider.getTransaction(txHash),
    provider.getTransactionReceipt(txHash)
  ]);
  return { tx, receipt };
};

router._setTxFetcher = (fn) => {
  txFetcher = fn;
};

/**
 * GET /api/web3/config
 * Public Web3 network & smart-contract metadata for frontend MetaMask integration.
 */
router.get('/config', (req, res) => {
  res.json(getWeb3Config());
});

/**
 * GET /api/web3/nonce
 * Issues a one-time challenge message for MetaMask personal_sign wallet ownership proof.
 */
router.get('/nonce', authenticateToken, (req, res) => {
  const nonce = crypto.randomBytes(16).toString('hex');
  const message = [
    'ArtEX Wallet Verification',
    `User: ${req.user.username} (${req.user.id})`,
    `Nonce: ${nonce}`
  ].join('\n');

  pendingNonces.set(req.user.id, {
    nonce,
    message,
    expiresAt: Date.now() + NONCE_TTL_MS
  });

  res.json({ nonce, message });
});

/**
 * POST /api/web3/wallet/link
 * Verifies MetaMask signature via ethers.verifyMessage and links walletAddress to authenticated user.
 * Body: { address, signature }
 */
router.post('/wallet/link', authenticateToken, async (req, res, next) => {
  try {
    const { address, signature } = req.body || {};

    if (typeof address !== 'string' || !ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Укажите корректный Ethereum-адрес (0x...)' });
    }
    if (typeof signature !== 'string' || !signature.startsWith('0x')) {
      return res.status(400).json({ error: 'Отсутствует криптографическая подпись MetaMask' });
    }

    const challenge = pendingNonces.get(req.user.id);
    if (!challenge || challenge.expiresAt < Date.now()) {
      pendingNonces.delete(req.user.id);
      return res.status(400).json({ error: 'Срок действия nonce истёк. Запросите подпись заново.' });
    }

    let recovered;
    try {
      recovered = ethers.verifyMessage(challenge.message, signature);
    } catch {
      return res.status(400).json({ error: 'Некорректная подпись MetaMask' });
    }

    const checksummed = ethers.getAddress(address);
    if (recovered.toLowerCase() !== checksummed.toLowerCase()) {
      return res.status(401).json({ error: 'Подпись не соответствует указанному кошельку' });
    }

    // Ensure wallet is not already linked to another user
    const existingOwner = await store.getUserByWallet(checksummed);
    if (existingOwner && existingOwner.id !== req.user.id) {
      return res.status(409).json({ error: 'Этот кошелёк уже привязан к другому аккаунту ArtEX' });
    }

    pendingNonces.delete(req.user.id);
    const updatedUser = await store.updateUser(req.user.id, { walletAddress: checksummed });

    res.json({
      message: 'Кошелёк MetaMask успешно привязан',
      walletAddress: checksummed,
      user: updatedUser
    });
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/web3/wallet/link
 * Unlink MetaMask wallet from authenticated user.
 */
router.delete('/wallet/link', authenticateToken, async (req, res, next) => {
  try {
    const updatedUser = await store.updateUser(req.user.id, { walletAddress: null });
    res.json({ message: 'Кошелёк отвязан', user: updatedUser });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/web3/artworks/:id/verify-purchase
 * Verifies a confirmed Sepolia transaction (smart contract ArtworkPurchased event or direct transfer),
 * prevents replay attacks, and records on-chain artwork ownership.
 * Body: { txHash }
 */
router.post('/artworks/:id/verify-purchase', authenticateToken, async (req, res, next) => {
  try {
    const { txHash } = req.body || {};
    if (typeof txHash !== 'string' || !TX_HASH_RE.test(txHash.trim())) {
      return res.status(400).json({ error: 'Некорректный формат txHash (ожидается 0x + 64 hex-символа)' });
    }
    const cleanTxHash = txHash.trim().toLowerCase();

    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }

    if (artwork.artistId === req.user.id) {
      return res.status(400).json({ error: 'Нельзя купить собственную работу' });
    }

    if (artwork.blockchain && artwork.blockchain.isSold) {
      return res.status(409).json({ error: 'Эта работа уже продана в блокчейне' });
    }

    // Anti-replay: reject reusing a txHash from another artwork purchase
    const existingTxArtwork = await store.getArtworkByTxHash(cleanTxHash);
    if (existingTxArtwork) {
      return res.status(409).json({ error: 'Эта транзакция уже использована для другой покупки' });
    }

    const artist = await store.getUserById(artwork.artistId);
    if (!artist || !artist.walletAddress || !ethers.isAddress(artist.walletAddress)) {
      return res.status(400).json({ error: 'У художника не привязан Web3-кошелёк для приёма оплаты' });
    }

    const cfg = getWeb3Config();
    const expectedPriceEth = computePriceEth(artwork);
    const expectedWei = ethers.parseEther(expectedPriceEth);
    // Allow tiny 1% rounding tolerance
    const minAcceptedWei = (expectedWei * 99n) / 100n;

    let fetched;
    try {
      fetched = await txFetcher(cleanTxHash, cfg);
    } catch (rpcErr) {
      return res.status(502).json({
        error: 'Не удалось проверить транзакцию в сети Sepolia RPC. Повторите попытку через пару секунд.',
        details: rpcErr.message
      });
    }

    const { tx, receipt } = fetched || {};
    if (!tx || !receipt) {
      return res.status(400).json({ error: 'Транзакция ещё не подтверждена или не найдена в сети Sepolia' });
    }

    if (Number(receipt.status) !== 1) {
      return res.status(400).json({ error: 'Транзакция завершилась с ошибкой (reverted) в блокчейне' });
    }

    const artistAddrLower = ethers.getAddress(artist.walletAddress).toLowerCase();
    const buyerLinkedLower = req.user.walletAddress ? ethers.getAddress(req.user.walletAddress).toLowerCase() : null;

    let verifiedBuyerWallet = null;
    let verifiedPriceWei = 0n;
    let usedContractAddress = null;

    if (cfg.contractAddress) {
      const contractLower = ethers.getAddress(cfg.contractAddress).toLowerCase();
      if (!tx.to || tx.to.toLowerCase() !== contractLower) {
        return res.status(400).json({ error: 'Транзакция отправлена не в смарт-контракт ArtEXMarketplace' });
      }

      const iface = new ethers.Interface(ARTEX_MARKETPLACE_ABI);
      let matchedEvent = null;
      for (const log of receipt.logs || []) {
        if (log.address && log.address.toLowerCase() !== contractLower) continue;
        try {
          const parsed = iface.parseLog({ topics: log.topics, data: log.data });
          if (parsed && parsed.name === 'ArtworkPurchased') {
            matchedEvent = parsed;
            break;
          }
        } catch {
          // ignore unrelated logs
        }
      }

      if (!matchedEvent) {
        return res.status(400).json({ error: 'В транзакции не найдено событие ArtworkPurchased смарт-контракта' });
      }

      const evArtworkId = String(matchedEvent.args.artworkId);
      const evArtist = String(matchedEvent.args.artist).toLowerCase();
      const evBuyer = String(matchedEvent.args.buyer).toLowerCase();
      const evPriceWei = BigInt(matchedEvent.args.priceWei);

      if (evArtworkId !== artwork.id) {
        return res.status(400).json({ error: 'Транзакция относится к другому artworkId' });
      }
      if (evArtist !== artistAddrLower) {
        return res.status(400).json({ error: 'Адрес получателя в контракте не совпадает с кошельком художника' });
      }
      if (buyerLinkedLower && evBuyer !== buyerLinkedLower) {
        return res.status(403).json({ error: 'Кошелёк покупателя в транзакции не совпадает с вашим привязанным кошельком' });
      }
      if (evPriceWei < minAcceptedWei) {
        return res.status(400).json({ error: `Недостаточная сумма оплаты (ожидается минимум ${expectedPriceEth} ETH)` });
      }

      verifiedBuyerWallet = ethers.getAddress(evBuyer);
      verifiedPriceWei = evPriceWei;
      usedContractAddress = ethers.getAddress(cfg.contractAddress);
    } else {
      // Direct Sepolia ETH transfer mode (when smart contract address is not configured yet)
      if (!tx.to || tx.to.toLowerCase() !== artistAddrLower) {
        return res.status(400).json({ error: 'Получатель транзакции не совпадает с кошельком художника' });
      }
      const txFromLower = String(tx.from || '').toLowerCase();
      if (buyerLinkedLower && txFromLower !== buyerLinkedLower) {
        return res.status(403).json({ error: 'Отправитель транзакции не совпадает с вашим привязанным кошельком' });
      }
      const paidWei = BigInt(tx.value || 0);
      if (paidWei < minAcceptedWei) {
        return res.status(400).json({ error: `Недостаточная сумма перевода (ожидается минимум ${expectedPriceEth} ETH)` });
      }

      verifiedBuyerWallet = ethers.getAddress(txFromLower);
      verifiedPriceWei = paidWei;
    }

    const blockchainRecord = {
      priceEth: ethers.formatEther(verifiedPriceWei),
      isSold: true,
      ownerId: req.user.id,
      ownerUsername: req.user.username,
      ownerWallet: verifiedBuyerWallet,
      txHash: cleanTxHash,
      chainId: cfg.chainId,
      contractAddress: usedContractAddress,
      purchasedAt: new Date().toISOString()
    };

    const updatedArtwork = await store.recordArtworkPurchase(artwork.id, blockchainRecord);

    res.json({
      message: 'Покупка подтверждена в блокчейне Ethereum Sepolia!',
      explorerTxUrl: `${cfg.explorerUrl}/tx/${cleanTxHash}`,
      artwork: updatedArtwork
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
