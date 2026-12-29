/**
 * ArtEX Content Protection, Digital Authorship Certificate & Anti-Plagiarism Service
 *
 * Implements:
 * 1. Cryptographic Digital Certificate of Authorship & Ownership (SHA-256 + HMAC-SHA256 seal) —
 *    gives artists & buyers full verifiable provenance without MetaMask/crypto friction.
 * 2. Perceptual Hash (64-bit dHash) & SHA-256 Anti-Plagiarism Duplicate Blocker —
 *    catches exact re-uploads AND cropped/re-compressed screenshots (Hamming distance <= 8).
 * 3. Forensic Buyer Trace Watermark Generator —
 *    issues a unique traceable buyer tag embedded into downloaded originals to deter leaks.
 */

const crypto = require('crypto');

const CERT_HMAC_SECRET = process.env.CERT_SECRET || process.env.JWT_SECRET || 'artex-certificate-seal-v2-kz';

/**
 * Compute real SHA-256 hash of an image (decodes base64 bytes for data URLs, or hashes URL string).
 */
function computeImageSha256(imageUrl) {
  const str = String(imageUrl || '').trim();
  if (str.startsWith('data:image/')) {
    const commaIdx = str.indexOf(',');
    if (commaIdx !== -1) {
      const buf = Buffer.from(str.slice(commaIdx + 1), 'base64');
      return crypto.createHash('sha256').update(buf).digest('hex');
    }
  }
  return crypto.createHash('sha256').update(str, 'utf8').digest('hex');
}

/**
 * Normalize a 16-character hex 64-bit perceptual hash (dHash).
 * If none supplied (e.g., URL-only upload), derives a deterministic 16-hex hash from the source string.
 */
function normalizePerceptualHash(pHash, fallbackSource = '') {
  if (typeof pHash === 'string' && /^[0-9a-fA-F]{16}$/.test(pHash.trim())) {
    return pHash.trim().toLowerCase();
  }
  return crypto.createHash('sha256').update(`phash:${fallbackSource}`).digest('hex').slice(0, 16);
}

/**
 * Compute Hamming distance between two 16-char hex 64-bit perceptual hashes (0..64).
 */
function hammingDistanceHex64(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== 16 || hexB.length !== 16) return 64;
  try {
    let xor = BigInt(`0x${hexA}`) ^ BigInt(`0x${hexB}`);
    let dist = 0;
    while (xor > 0n) {
      dist += Number(xor & 1n);
      xor >>= 1n;
    }
    return dist;
  } catch {
    return 64;
  }
}

/**
 * Anti-Plagiarism Duplicate Check:
 * Compares candidate SHA-256 and 64-bit dHash against existing artworks.
 * Returns { isDuplicate, similarityPercent, matchedArtwork, matchType }.
 */
function checkPlagiarismDuplicate({ originalSha256, perceptualHash, existingArtworks = [], maxHamming = 8 }) {
  for (const art of existingArtworks) {
    const existingSha = art.protection && art.protection.originalSha256;
    const existingPHash = art.protection && art.protection.perceptualHash;

    if (originalSha256 && existingSha && originalSha256 === existingSha) {
      return {
        isDuplicate: true,
        similarityPercent: 100,
        matchType: 'exact_sha256',
        matchedArtwork: art
      };
    }

    if (perceptualHash && existingPHash) {
      const dist = hammingDistanceHex64(perceptualHash, existingPHash);
      if (dist <= maxHamming) {
        const similarityPercent = Math.round(((64 - dist) / 64) * 100);
        return {
          isDuplicate: true,
          similarityPercent,
          matchType: 'perceptual_dhash',
          hammingDistance: dist,
          matchedArtwork: art
        };
      }
    }
  }

  return { isDuplicate: false, similarityPercent: 0, matchedArtwork: null };
}

/**
 * Sign certificate fields with platform HMAC-SHA256 seal.
 */
function signCertificate({ certificateId, originalSha256, authorId, ownerId, issuedAt }) {
  const payload = `${certificateId}|${originalSha256}|${authorId}|${ownerId || ''}|${issuedAt}`;
  return crypto.createHmac('sha256', CERT_HMAC_SECRET).update(payload).digest('hex');
}

/**
 * Issue a new ArtEX Digital Certificate of Authorship upon upload.
 */
function issueAuthorshipCertificate({
  artworkId,
  title,
  authorId,
  authorName,
  originalImageUrl,
  perceptualHash,
  antiAiCloakApplied = false
}) {
  const issuedAt = new Date().toISOString();
  const originalSha256 = computeImageSha256(originalImageUrl);
  const cleanPHash = normalizePerceptualHash(perceptualHash, originalSha256);
  const shortCode = originalSha256.slice(0, 8).toUpperCase();
  const year = new Date().getFullYear();
  const certificateId = `CERT-ARTEX-${year}-${shortCode}`;

  const seal = signCertificate({
    certificateId,
    originalSha256,
    authorId,
    ownerId: authorId,
    issuedAt
  });

  return {
    certificateId,
    originalSha256,
    perceptualHash: cleanPHash,
    antiAiCloakApplied: Boolean(antiAiCloakApplied),
    issuedAt,
    authorId,
    authorName,
    ownerId: authorId,
    ownerName: authorName,
    platformSeal: seal,
    provenance: [
      {
        event: 'registered',
        actorName: authorName,
        timestamp: issuedAt,
        note: `Авторство «${title || artworkId}» зафиксировано в реестре ArtEX (SHA-256).`
      }
    ]
  };
}

/**
 * Transfer ownership inside an existing Digital Certificate upon purchase or completed commission.
 */
function transferCertificateOwnership(existingProtection, { buyerId, buyerName, priceKzt, reason }) {
  const now = new Date().toISOString();
  const base = existingProtection || {};
  const certificateId = base.certificateId || `CERT-ARTEX-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const originalSha256 = base.originalSha256 || computeImageSha256(certificateId);
  const issuedAt = base.issuedAt || now;
  const authorId = base.authorId || '';
  const authorName = base.authorName || '';

  const seal = signCertificate({
    certificateId,
    originalSha256,
    authorId,
    ownerId: buyerId,
    issuedAt
  });

  const provenance = Array.isArray(base.provenance) ? [...base.provenance] : [];
  provenance.push({
    event: 'ownership_transferred',
    actorName: buyerName,
    timestamp: now,
    note: reason || `Право владения оригиналом передано @${buyerName}${priceKzt ? ` (${Number(priceKzt).toLocaleString()} ₸)` : ''}.`
  });

  return {
    ...base,
    certificateId,
    originalSha256,
    issuedAt,
    ownerId: buyerId,
    ownerName: buyerName,
    transferredAt: now,
    platformSeal: seal,
    provenance
  };
}

/**
 * Generate a unique invisible Forensic Buyer Trace Watermark token when an original is downloaded.
 */
function buildForensicBuyerTag({ assetId, certificateId, buyerId, buyerUsername }) {
  const downloadedAt = new Date().toISOString();
  const digest = crypto
    .createHmac('sha256', CERT_HMAC_SECRET)
    .update(`${assetId}|${buyerId}|${downloadedAt}`)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();

  return {
    traceCode: `ARTEX-TRACE-${digest}`,
    assetId,
    certificateId: certificateId || null,
    buyerId,
    buyerUsername,
    downloadedAt
  };
}

module.exports = {
  computeImageSha256,
  normalizePerceptualHash,
  hammingDistanceHex64,
  checkPlagiarismDuplicate,
  issueAuthorshipCertificate,
  transferCertificateOwnership,
  buildForensicBuyerTag
};
