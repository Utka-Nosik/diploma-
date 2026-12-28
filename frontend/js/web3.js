/**
 * ArtEX Web3 / MetaMask Client (Ethereum Sepolia Testnet)
 * Requires /vendor/ethers.umd.min.js, /js/api.js, and /js/auth.js
 */
const ArtEXWeb3 = {
  _config: null,

  hasMetaMask() {
    return Boolean(typeof window !== 'undefined' && window.ethereum);
  },

  shortAddress(addr) {
    if (!addr || typeof addr !== 'string' || addr.length < 10) return addr || '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  },

  async getConfig() {
    if (!this._config) {
      this._config = await ArtEX_API.web3.getConfig();
    }
    return this._config;
  },

  async ensureNetwork(cfg) {
    if (!this.hasMetaMask()) {
      throw new Error('MetaMask не обнаружен. Установите расширение MetaMask в браузере (metamask.io).');
    }

    const currentChainHex = await window.ethereum.request({ method: 'eth_chainId' });
    if (String(currentChainHex).toLowerCase() === cfg.chainIdHex.toLowerCase()) {
      return;
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: cfg.chainIdHex }]
      });
    } catch (switchErr) {
      // 4902 = Chain not yet added to MetaMask
      if (switchErr && switchErr.code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: cfg.chainIdHex,
            chainName: cfg.chainName,
            nativeCurrency: cfg.nativeCurrency,
            rpcUrls: [cfg.rpcUrl],
            blockExplorerUrls: [cfg.explorerUrl]
          }]
        });
      } else {
        throw new Error(`Переключите сеть в MetaMask на ${cfg.chainName} (Chain ID ${cfg.chainId}).`);
      }
    }
  },

  async getSigner() {
    if (!this.hasMetaMask()) {
      throw new Error('MetaMask не установлен. Установите расширение MetaMask (https://metamask.io).');
    }
    if (!window.ethers) {
      throw new Error('Библиотека ethers.js не загрузилась.');
    }
    const cfg = await this.getConfig();
    await this.ensureNetwork(cfg);

    const provider = new window.ethers.BrowserProvider(window.ethereum);
    await provider.send('eth_requestAccounts', []);
    const signer = await provider.getSigner();
    return { provider, signer, cfg };
  },

  /**
   * Connect MetaMask, prove ownership via personal_sign challenge, and save walletAddress to backend.
   */
  async connectAndLinkWallet() {
    if (!ArtEX_Auth.isAuthenticated()) {
      ArtEX_Auth.redirectToLogin();
      return null;
    }

    const { signer } = await this.getSigner();
    const address = await signer.getAddress();

    const { message } = await ArtEX_API.web3.getNonce();
    const signature = await signer.signMessage(message);

    const res = await ArtEX_API.web3.linkWallet(address, signature);
    if (res.user) {
      ArtEX_Auth.setCurrentUser(res.user);
    }
    return res;
  },

  async unlinkWallet() {
    const res = await ArtEX_API.web3.unlinkWallet();
    if (res.user) {
      ArtEX_Auth.setCurrentUser(res.user);
    }
    return res;
  },

  /**
   * Buy an artwork on Ethereum Sepolia (via ArtEXMarketplace.sol if deployed, or direct ETH transfer fallback)
   * and verify the confirmed transaction on the ArtEX backend.
   */
  async purchaseArtwork(artwork, onStatus = () => {}) {
    if (!ArtEX_Auth.isAuthenticated()) {
      ArtEX_Auth.redirectToLogin();
      return null;
    }
    if (!artwork || !artwork.artistWallet) {
      throw new Error('У художника пока не привязан Web3-кошелёк для получения оплаты.');
    }

    onStatus('Подключение к MetaMask и проверка сети Ethereum Sepolia...');
    const { signer, cfg } = await this.getSigner();
    const buyerAddress = await signer.getAddress();

    // If user hasn't linked a wallet yet, check conflict isn't broken; if linked, ensure matching account
    const currentUser = ArtEX_Auth.getCurrentUser();
    if (currentUser && currentUser.walletAddress &&
        currentUser.walletAddress.toLowerCase() !== buyerAddress.toLowerCase()) {
      throw new Error(
        `В MetaMask выбран кошелёк ${this.shortAddress(buyerAddress)}, а к профилю привязан ${this.shortAddress(currentUser.walletAddress)}. Переключите аккаунт в MetaMask.`
      );
    }

    const priceEth = (artwork.blockchain && artwork.blockchain.priceEth) || '0.001';
    const valueWei = window.ethers.parseEther(String(priceEth));

    let tx;
    if (cfg.contractAddress) {
      onStatus(`Подтвердите вызов смарт-контракта ArtEXMarketplace (${priceEth} Sepolia ETH) в MetaMask...`);
      const contract = new window.ethers.Contract(cfg.contractAddress, cfg.abi, signer);
      tx = await contract.purchaseArtwork(artwork.id, artwork.artistWallet, { value: valueWei });
    } else {
      onStatus(`Подтвердите перевод ${priceEth} Sepolia ETH художнику в MetaMask...`);
      tx = await signer.sendTransaction({
        to: artwork.artistWallet,
        value: valueWei
      });
    }

    onStatus(`Транзакция отправлена (${this.shortAddress(tx.hash)}). Ожидаем подтверждение блока Sepolia...`);
    const receipt = await tx.wait(1);
    if (!receipt || receipt.status !== 1) {
      throw new Error('Транзакция отклонена в блокчейне (status = 0).');
    }

    onStatus('Проверяем транзакцию в блокчейне на сервере ArtEX...');
    const verified = await ArtEX_API.web3.verifyPurchase(artwork.id, tx.hash);
    onStatus('Покупка подтверждена в блокчейне!');
    return verified;
  }
};

window.ArtEX_Web3 = ArtEXWeb3;
