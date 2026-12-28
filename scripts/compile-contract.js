const fs = require('node:fs');
const path = require('node:path');
const solc = require('solc');

const CONTRACT_PATH = path.join(__dirname, '..', 'contracts', 'ArtEXMarketplace.sol');
const ARTIFACT_PATH = path.join(__dirname, '..', 'contracts', 'ArtEXMarketplace.artifact.json');

function compile() {
  const source = fs.readFileSync(CONTRACT_PATH, 'utf8');
  const input = {
    language: 'Solidity',
    sources: {
      'ArtEXMarketplace.sol': { content: source }
    },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode.object']
        }
      }
    }
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));

  if (output.errors) {
    const fatal = output.errors.filter(e => e.severity === 'error');
    for (const err of output.errors) {
      console.log(`[solc ${err.severity}] ${err.formattedMessage}`);
    }
    if (fatal.length > 0) {
      process.exit(1);
    }
  }

  const compiled = output.contracts['ArtEXMarketplace.sol'].ArtEXMarketplace;
  const artifact = {
    contractName: 'ArtEXMarketplace',
    solcVersion: solc.version(),
    compiledAt: new Date().toISOString(),
    abi: compiled.abi,
    bytecode: '0x' + compiled.evm.bytecode.object
  };

  fs.writeFileSync(ARTIFACT_PATH, JSON.stringify(artifact, null, 2), 'utf8');
  console.log(`✅ Compiled ArtEXMarketplace.sol (solc ${artifact.solcVersion})`);
  console.log(`📦 Bytecode size: ${compiled.evm.bytecode.object.length / 2} bytes`);
  console.log(`💾 Saved artifact: ${ARTIFACT_PATH}`);
  return artifact;
}

if (require.main === module) {
  compile();
}

module.exports = { compile };
