// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title ArtEXMarketplace
 * @notice On-chain artwork purchase & ownership registry for ArtEX (Ethereum Sepolia).
 *         Splits payment automatically (95% to artist, 5% platform fee) and records
 *         verifiable ownership on-chain with reentrancy protection.
 */
contract ArtEXMarketplace {
    address payable public immutable platformOwner;
    uint256 public constant PLATFORM_FEE_BPS = 500; // 5.00%
    uint256 public constant BPS_DENOMINATOR = 10000;

    bool private locked;

    struct PurchaseRecord {
        string artworkId;
        address artist;
        address buyer;
        uint256 priceWei;
        uint256 platformFeeWei;
        uint256 purchasedAt;
        bool sold;
    }

    // keccak256(bytes(artworkId)) => PurchaseRecord
    mapping(bytes32 => PurchaseRecord) private purchases;

    event ArtworkPurchased(
        bytes32 indexed artworkHash,
        string artworkId,
        address indexed artist,
        address indexed buyer,
        uint256 priceWei,
        uint256 platformFeeWei,
        uint256 timestamp
    );

    modifier nonReentrant() {
        require(!locked, "ReentrancyGuard: reentrant call");
        locked = true;
        _;
        locked = false;
    }

    constructor() {
        platformOwner = payable(msg.sender);
    }

    /**
     * @notice Purchase an ArtEX artwork on-chain in a single transaction.
     * @param artworkId Unique ArtEX artwork ID (e.g., "art_001")
     * @param artist Payable wallet address of the artwork's creator
     */
    function purchaseArtwork(
        string calldata artworkId,
        address payable artist
    ) external payable nonReentrant {
        require(bytes(artworkId).length > 0, "Invalid artworkId");
        require(artist != address(0), "Invalid artist address");
        require(artist != msg.sender, "Artist cannot buy own artwork");
        require(msg.value > 0, "Payment must be greater than zero");

        bytes32 artworkHash = keccak256(bytes(artworkId));
        require(!purchases[artworkHash].sold, "Artwork already sold on-chain");

        uint256 feeWei = (msg.value * PLATFORM_FEE_BPS) / BPS_DENOMINATOR;
        uint256 artistPayoutWei = msg.value - feeWei;

        purchases[artworkHash] = PurchaseRecord({
            artworkId: artworkId,
            artist: artist,
            buyer: msg.sender,
            priceWei: msg.value,
            platformFeeWei: feeWei,
            purchasedAt: block.timestamp,
            sold: true
        });

        (bool sentArtist, ) = artist.call{value: artistPayoutWei}("");
        require(sentArtist, "Artist payout failed");

        if (feeWei > 0 && platformOwner != address(0)) {
            (bool sentFee, ) = platformOwner.call{value: feeWei}("");
            require(sentFee, "Platform fee transfer failed");
        }

        emit ArtworkPurchased(
            artworkHash,
            artworkId,
            artist,
            msg.sender,
            msg.value,
            feeWei,
            block.timestamp
        );
    }

    /**
     * @notice Read on-chain purchase & ownership record for an artworkId.
     */
    function getPurchase(string calldata artworkId)
        external
        view
        returns (
            address artist,
            address buyer,
            uint256 priceWei,
            uint256 platformFeeWei,
            uint256 purchasedAt,
            bool sold
        )
    {
        PurchaseRecord storage rec = purchases[keccak256(bytes(artworkId))];
        return (
            rec.artist,
            rec.buyer,
            rec.priceWei,
            rec.platformFeeWei,
            rec.purchasedAt,
            rec.sold
        );
    }

    /**
     * @notice Quick helper returning true if artworkId has already been purchased.
     */
    function isArtworkSold(string calldata artworkId) external view returns (bool) {
        return purchases[keccak256(bytes(artworkId))].sold;
    }
}
