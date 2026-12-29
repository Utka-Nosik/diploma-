const express = require('express');
const router = express.Router();
const store = require('../data/store');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { getWeb3Config, computePriceEth } = require('../config/web3');
const { verifyArtworkAuthenticity } = require('../services/aiVerification');

function isSafeImageUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  const trimmed = url.trim();
  if (/^https?:\/\/.+/i.test(trimmed) || trimmed.startsWith('/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 4_500_000) {
    return true;
  }
  return false;
}

function canAccessOriginal(art, viewer) {
  if (!viewer) return false;
  if (viewer.role === 'moderator') return true;
  if (viewer.id === art.artistId) return true;
  if (art.blockchain && art.blockchain.isSold && art.blockchain.ownerId === viewer.id) return true;
  return false;
}

function formatArtwork(art, viewer, artistWalletMap = {}) {
  const likedBy = Array.isArray(art.likedBy) ? art.likedBy : [];
  const { likedBy: _hidden, originalImageUrl, ...rest } = art;
  const cfg = getWeb3Config();
  const bc = rest.blockchain || {};
  const priceEth = computePriceEth(rest);
  const explorerTxUrl = bc.txHash ? `${cfg.explorerUrl}/tx/${bc.txHash}` : null;
  const unlocked = canAccessOriginal(art, viewer);

  return {
    ...rest,
    artistWallet: artistWalletMap[rest.artistId] || null,
    liked: Boolean(viewer && likedBy.includes(viewer.id)),
    hasOriginalUnlocked: unlocked,
    originalImageUrl: unlocked ? (originalImageUrl || rest.imageUrl) : null,
    aiVerification: rest.aiVerification || {
      engine: 'ArtEX AI Guard v1',
      aiAuthenticityScore: 95,
      isAiSuspected: false,
      verdict: 'authentic_human',
      summary: 'ИИ-проверка пройдена: оригинальная работа художника.'
    },
    blockchain: {
      priceEth,
      isSold: Boolean(bc.isSold),
      paymentMethod: bc.paymentMethod || (bc.txHash ? 'web3_sepolia' : null),
      ownerId: bc.ownerId || null,
      ownerUsername: bc.ownerUsername || null,
      ownerWallet: bc.ownerWallet || null,
      txHash: bc.txHash || null,
      chainId: bc.chainId || cfg.chainId,
      contractAddress: bc.contractAddress || null,
      purchasedAt: bc.purchasedAt || null,
      explorerTxUrl
    }
  };
}

async function buildArtistWalletMap() {
  const users = await store.getUsers();
  const map = {};
  for (const u of users) {
    if (u.walletAddress) map[u.id] = u.walletAddress;
  }
  return map;
}

/**
 * GET /api/artworks
 */
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { artistId, category, tag, search } = req.query;
    const list = await store.getArtworks({ artistId, category, tag, search });
    const walletMap = await buildArtistWalletMap();
    res.json(list.map(a => formatArtwork(a, req.user, walletMap)));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/artworks/:id
 */
router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }
    const artist = await store.getUserById(artwork.artistId);
    const walletMap = artist && artist.walletAddress ? { [artist.id]: artist.walletAddress } : {};
    res.json(formatArtwork(artwork, req.user, walletMap));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/artworks/:id/original
 * Returns the clean unwatermarked original file ONLY to the buyer who owns it,
 * the artist who created it, or an ArtEX moderator.
 */
router.get('/:id/original', authenticateToken, async (req, res, next) => {
  try {
    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }
    if (!canAccessOriginal(artwork, req.user)) {
      return res.status(403).json({
        error: 'Чистый оригинал без водяного знака доступен только после покупки работы.'
      });
    }
    res.json({
      id: artwork.id,
      title: artwork.title,
      artistName: artwork.artistName,
      originalImageUrl: artwork.originalImageUrl || artwork.imageUrl
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks
 * Upload new artwork to authenticated user's portfolio.
 * Runs ArtEX AI Guard to block AI-generated images and stores watermarked preview + locked original.
 */
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      tags,
      imageUrl,
      originalImageUrl,
      rawMetadata,
      fileName,
      styleFingerprint,
      price,
      priceEth
    } = req.body || {};

    const cleanTitle = typeof title === 'string' ? title.trim() : '';

    if (!cleanTitle || cleanTitle.length > 140) {
      return res.status(400).json({ error: 'Укажите название работы (до 140 символов)' });
    }

    if (!isSafeImageUrl(imageUrl)) {
      return res.status(400).json({ error: 'Загрузите изображение с устройства или укажите корректную ссылку (http:// или https://)' });
    }

    const cleanOriginalUrl = originalImageUrl && isSafeImageUrl(originalImageUrl)
      ? originalImageUrl.trim()
      : imageUrl.trim();

    const numericPrice = price !== undefined && price !== '' ? Number(price) : 0;
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || numericPrice > 50000000) {
      return res.status(400).json({ error: 'Цена должна быть неотрицательным числом' });
    }

    let customPriceEth = null;
    if (priceEth !== undefined && priceEth !== '' && priceEth !== null) {
      const parsedEth = Number(priceEth);
      if (!Number.isFinite(parsedEth) || parsedEth <= 0 || parsedEth > 100) {
        return res.status(400).json({ error: 'Цена в ETH должна быть положительным числом до 100 ETH' });
      }
      customPriceEth = String(Number(parsedEth.toFixed(6)));
    }

    // Run ArtEX AI Guard authenticity scan
    const aiCheck = await verifyArtworkAuthenticity({
      imageUrl: cleanOriginalUrl,
      rawMetadata,
      fileName,
      title: cleanTitle,
      description: typeof description === 'string' ? description.trim() : '',
      styleFingerprint,
      artistId: req.user.id
    });

    if (aiCheck.isAiSuspected) {
      return res.status(422).json({
        error: aiCheck.summary,
        aiVerification: aiCheck
      });
    }

    const parsedTags = Array.isArray(tags)
      ? tags.map(t => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 10)
      : (typeof tags === 'string'
        ? tags.split(',').map(t => t.trim().toLowerCase()).filter(Boolean).slice(0, 10)
        : []);

    const { styleFingerprint: normalizedFp, ...aiReport } = aiCheck;

    const newArtwork = await store.createArtwork({
      artistId: req.user.id,
      artistName: req.user.username,
      title: cleanTitle,
      description: typeof description === 'string' ? description.trim().slice(0, 1000) : '',
      category: typeof category === 'string' && category.trim() ? category.trim().slice(0, 60) : 'Digital Illustration',
      tags: parsedTags,
      imageUrl: imageUrl.trim(),
      originalImageUrl: cleanOriginalUrl,
      styleFingerprint: normalizedFp,
      aiVerification: aiReport,
      price: Math.round(numericPrice),
      currency: 'KZT',
      blockchain: {
        priceEth: customPriceEth,
        isSold: false
      }
    });

    const walletMap = req.user.walletAddress ? { [req.user.id]: req.user.walletAddress } : {};
    res.status(201).json(formatArtwork(newArtwork, req.user, walletMap));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/artworks/:id
 */
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }

    if (artwork.artistId !== req.user.id && req.user.role !== 'moderator') {
      return res.status(403).json({ error: 'Вы можете удалять только свои работы' });
    }

    if (artwork.blockchain && artwork.blockchain.isSold) {
      return res.status(409).json({ error: 'Нельзя удалить работу, которая уже куплена коллекционером' });
    }

    await store.deleteArtwork(artwork.id);
    res.json({ message: 'Работа удалена', id: artwork.id });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks/:id/buy
 * Instant 1-click artwork purchase using built-in ArtEX KZT balance.
 * Unlocks clean original for the buyer and pays 95% to artist.
 */
router.post('/:id/buy', authenticateToken, async (req, res, next) => {
  try {
    const artwork = await store.getArtworkById(req.params.id);
    if (!artwork) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }
    if (artwork.artistId === req.user.id) {
      return res.status(400).json({ error: 'Нельзя купить собственную работу' });
    }
    if (artwork.blockchain && artwork.blockchain.isSold) {
      return res.status(409).json({ error: 'Эта работа уже продана' });
    }

    const priceKzt = Math.max(0, Math.round(Number(artwork.price) || 0));
    const buyerUpdate = await store.adjustUserBalance(req.user.id, -priceKzt);
    if (!buyerUpdate) {
      return res.status(404).json({ error: 'Аккаунт покупателя не найден' });
    }
    if (buyerUpdate.insufficient) {
      return res.status(400).json({
        error: `Недостаточно средств на балансе (${buyerUpdate.balanceKzt.toLocaleString()} ₸ из ${priceKzt.toLocaleString()} ₸). Пополните тестовый баланс в профиле.`
      });
    }

    const artistPayout = Math.round(priceKzt * 0.95);
    await store.adjustUserBalance(artwork.artistId, artistPayout);

    const record = {
      priceEth: computePriceEth(artwork),
      isSold: true,
      paymentMethod: 'balance_kzt',
      ownerId: req.user.id,
      ownerUsername: req.user.username,
      ownerWallet: req.user.walletAddress || null,
      txHash: null,
      chainId: null,
      contractAddress: null,
      purchasedAt: new Date().toISOString()
    };

    const updatedArtwork = await store.recordArtworkPurchase(artwork.id, record);
    const artist = await store.getUserById(artwork.artistId);
    const walletMap = artist && artist.walletAddress ? { [artist.id]: artist.walletAddress } : {};

    res.json({
      message: `Покупка оформлена! Чистый оригинал «${artwork.title}» разблокирован в вашем профиле.`,
      paidKzt: priceKzt,
      artistPayoutKzt: artistPayout,
      buyerBalanceKzt: buyerUpdate.balanceKzt,
      artwork: formatArtwork(updatedArtwork, req.user, walletMap)
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/artworks/:id/like
 */
router.post('/:id/like', authenticateToken, async (req, res, next) => {
  try {
    const result = await store.toggleLikeArtwork(req.params.id, req.user.id);
    if (!result) {
      return res.status(404).json({ error: 'Работа не найдена' });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
