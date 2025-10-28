# Troubleshooting Guide: cofhejs → @cofhe/sdk Migration

This guide covers common issues encountered during migration and their solutions.

## 🚨 Common Errors & Solutions

### 1. Module Resolution Errors

#### Error: `Cannot find module '@cofhe/sdk'`
```
Module not found: Can't resolve '@cofhe/sdk'
```

**Causes:**
- Package not installed
- Wrong package name
- Node modules cache issues

**Solutions:**
```bash
# Clean install
rm -rf node_modules package-lock.json
npm install @cofhe/sdk

# Or with pnpm
rm -rf node_modules pnpm-lock.yaml
pnpm install @cofhe/sdk

# Verify installation
ls node_modules/@cofhe/sdk
```

#### Error: `Cannot find module '@cofhe/sdk/web'`
```
Module not found: Can't resolve '@cofhe/sdk/web'
```

**Solution:**
Check the package exports in `node_modules/@cofhe/sdk/package.json`:
```json
{
  "exports": {
    "./web": {
      "import": "./dist/web.js",
      "types": "./dist/web.d.ts"
    }
  }
}
```

If missing, you may have an incomplete package. Reinstall:
```bash
npm install @cofhe/sdk@latest
```

### 2. TypeScript Errors

#### Error: `Property 'connect' does not exist on type 'CofhesdkClient'`
```typescript
Property 'connect' does not exist on type 'CofhesdkClient'
```

**Cause:** Using the wrong client instance or import.

**Solutions:**

**For React Applications:**
```typescript
// ✅ Recommended - using client from provider
const { client } = useCofheContext();
if (client) {
  // Client is already connected via provider
}
```

**For Node.js/Scripts:**
```typescript
// ✅ Also correct - direct client creation
const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia],
});
const client = createCofhesdkClient(config);
const result = await client.connect(publicClient, walletClient);

if (result.success) {
  // Client is connected and ready to use
}
```

**Note:** Both approaches are valid! Use the provider pattern for React apps, and direct client creation for Node.js scripts or non-React environments.

#### Error: `Property 'getHash' does not exist on type 'Permit'`
```typescript
Property 'getHash' does not exist on type 'Permit'
```

**Cause:** Permit API has changed.

**Solution:**
```typescript
// ❌ Old way
const hash = permit.getHash();

// ✅ New way
const hash = client.permits.getHash(permit);
```

### 3. Runtime Errors

#### Error: `CoFHE client not initialized`
```
Error: CoFHE client not initialized
```

**Causes:**
- Using hooks outside of `CofheProvider`
- Provider not properly set up
- Wallet not connected

**Solutions:**
```typescript
// 1. Ensure CofheProvider wraps your app
function App() {
  return (
    <WagmiProvider>
      <CofheProvider>  {/* ← Make sure this is here */}
        <MyComponent />
      </CofheProvider>
    </WagmiProvider>
  );
}

// 2. Check initialization state
function MyComponent() {
  const { client, isInitialized, error } = useCofheContext();
  
  if (error) {
    return <div>Error: {error}</div>;
  }
  
  if (!isInitialized) {
    return <div>Initializing...</div>;
  }
  
  // Now safe to use client
}

// 3. Add null checks
const handleEncrypt = async () => {
  if (!client) {
    console.error('Client not available');
    return;
  }
  
  const result = await client.encryptInputs([item]).encrypt();
};
```

#### Error: `Active permit not found for chainId <X> and account <Y>`
```
CofhesdkError: Active permit not found for chainId <11155111> and account <0x123...>
Code: PERMIT_NOT_FOUND
Hint: Ensure a permit exists for this account on this chain.
```

**Causes:**
- **Key Difference**: cofhejs `getPermit()` auto-creates permits, but cofhesdk requires manual creation
- No permit exists for the current account and chain
- Trying to decrypt without creating a permit first

**Solutions:**
```typescript
// 1. Always check for existing permits first
const activePermitResult = await client.permits.getActivePermit();

if (activePermitResult.success && activePermitResult.data) {
  // Use existing permit
  const permit = activePermitResult.data;
} else {
  // Create new permit if none exists
  const { address } = useAccount();
  
  if (!address) {
    throw new Error('Wallet not connected');
  }
  
  const permitResult = await client.permits.createSelf({
    issuer: address,
    name: `Decrypt Permit ${Date.now()}`,
  });
  
  if (!permitResult.success) {
    throw new Error(`Failed to create permit: ${permitResult.error.message}`);
  }
  
  const permit = permitResult.data;
}

// 2. Use permit for decryption
const decryptResult = await client.decryptHandle(ctHash, fheType)
  .setPermit(permit)
  .decrypt();
```

#### Error: `Config does not support chain <X>`
```
CofhesdkError: Config does not support chain <1>
Code: UNSUPPORTED_CHAIN
Hint: Ensure config passed to client has been created with this chain in the config.supportedChains array.
Context: { chainId: 1, supportedChainIds: [11155111, 421614, 31337] }
```

**Cause:** Trying to use CoFHE operations on a chain that wasn't included in the `supportedChains` configuration.

**Solutions:**
```typescript
// 1. Add the chain to your config
import { sepolia, arbSepolia, hardhat } from '@cofhe/sdk/chains';

const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia, hardhat], // Include all chains you need
});

// 2. Update wagmi config to match
import { sepolia, arbitrumSepolia, hardhat } from 'wagmi/chains';

export const wagmiConfig = createConfig({
  chains: [sepolia, arbitrumSepolia, hardhat], // Match the cofhesdk config
});

// 3. Add UI validation to prevent unsupported chain usage
const { chainId } = useAccount();
const supportedChainIds = [11155111, 421614, 31337]; // Sepolia, Arb Sepolia, Hardhat

if (!supportedChainIds.includes(chainId)) {
  return <div>Please switch to a supported network (Sepolia, Arbitrum Sepolia, or Hardhat)</div>;
}
```

### 4. Performance Issues

#### Issue: UI freezes during encryption operations
**Symptoms:**
- UI becomes unresponsive during encryption
- Browser appears frozen or locked up
- User cannot interact with the app while encrypting
- Same encryption speed, but blocks the main thread

**Solutions:**
```typescript
// 1. Ensure Web Workers are enabled to prevent UI blocking
const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia],
  useWorkers: true, // Moves encryption to background thread
});

// 2. Check if workers are available
import { areWorkersAvailable } from '@cofhe/sdk/web';

if (areWorkersAvailable()) {
  console.log('Web Workers available - UI will stay responsive');
} else {
  console.log('Web Workers not available - UI may freeze during encryption');
}

// 3. Add progress feedback
const { onEncryptInput, encryptionProgress, encryptionProgressLabel } = useEncryptInput();

// Show progress to user
if (isEncryptingInput) {
  return (
    <div>
      <div>Progress: {encryptionProgress}%</div>
      <div>{encryptionProgressLabel}</div>
    </div>
  );
}
```

#### Issue: Too many permit creation requests
**Symptoms:**
- Multiple wallet popups
- User frustration

**Solution:**
```typescript
// Always check for active permits first
const onDecryptHandle = useCallback(async (ctHash: bigint, type: FheTypeValue) => {
  // 1. Check for existing active permit
  const activePermitResult = await client.permits.getActivePermit();
  
  let permit;
  if (activePermitResult.success && activePermitResult.data) {
    // Reuse existing permit - no wallet popup!
    permit = activePermitResult.data;
    console.log('Reusing existing permit');
  } else {
    // Only create new permit if needed
    const permitResult = await client.permits.createSelf({
      issuer: address,
      name: `Decrypt Permit ${Date.now()}`,
    });
    permit = permitResult.data;
    console.log('Created new permit');
  }
  
  // Use permit for decryption
  const result = await client.decryptHandle(ctHash, fheType).setPermit(permit).decrypt();
  return result.data;
}, [client, address]);
```

### 5. Development Environment Issues

#### Issue: Hardhat network not working
**Symptoms:**
- Encryption/decryption fails on localhost
- "Network not supported" errors

**Solutions:**
```typescript
// 1. Add hardhat to supported chains
import { hardhat } from '@cofhe/sdk/chains';

const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia, hardhat], // Include hardhat
});

// 2. Add hardhat to wagmi config
import { hardhat } from 'wagmi/chains';

export const wagmiConfig = createConfig({
  chains: [sepolia, arbitrumSepolia, hardhat],
  transports: {
    [hardhat.id]: http(), // Add hardhat transport
  },
});

// 3. Add hardhat contract address
export const CONTRACT_ADDRESS = {
  "11155111": "0x...", // Sepolia
  "421614": "0x...",   // Arbitrum Sepolia
  "31337": "0x...",    // Hardhat - deploy your contract locally
};
```

## 🔍 Debugging Tips

### 1. Enable Debug Logging
```typescript
// Add debug logging to your hooks
const onEncryptInput = useCallback(async (type: FheTypeValue, value: string) => {
  console.log('🔐 Starting encryption:', { type, value });
  
  try {
    const result = await client.encryptInputs([encryptableItem])
      .setStepCallback((step, context) => {
        console.log('📊 Encryption step:', step, context);
      })
      .encrypt();
      
    console.log('✅ Encryption success:', result);
    return result.data[0];
  } catch (error) {
    console.error('❌ Encryption failed:', error);
    throw error;
  }
}, [client]);
```

### 2. Check Client State
```typescript
// Add a debug component to check client state
function DebugPanel() {
  const { client, isInitialized, isInitializing, error } = useCofheContext();
  const { chainId } = useAccount();
  
  return (
    <div style={{ position: 'fixed', top: 0, right: 0, background: 'white', padding: '10px' }}>
      <h3>CoFHE Debug</h3>
      <div>Chain ID: {chainId}</div>
      <div>Client: {client ? '✅' : '❌'}</div>
      <div>Initialized: {isInitialized ? '✅' : '❌'}</div>
      <div>Initializing: {isInitializing ? '⏳' : '✅'}</div>
      <div>Error: {error || 'None'}</div>
    </div>
  );
}
```

### 3. Validate Configuration
```typescript
// Add config validation
const validateConfig = () => {
  const { chainId } = useAccount();
  const supportedChains = [11155111, 421614, 31337];
  
  console.log('Current chain:', chainId);
  console.log('Supported chains:', supportedChains);
  console.log('Chain supported:', supportedChains.includes(chainId));
  
  // Check contract address
  const contractAddress = CONTRACT_ADDRESS[chainId?.toString()];
  console.log('Contract address:', contractAddress);
  
  if (!contractAddress) {
    console.warn('⚠️ No contract address for current chain');
  }
};
```

## 📞 Getting Help

If you're still experiencing issues:

1. **Check the console** for detailed error messages
2. **Verify your setup** against the working examples
3. **Test on supported networks** (Sepolia, Arbitrum Sepolia)
4. **Check package versions** - ensure you're using compatible versions
5. **Review the migration guide** for missed steps

### Useful Commands for Debugging

```bash
# Check package installation
npm ls @cofhe/sdk

# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install

# Check TypeScript compilation
npx tsc --noEmit

# Check for unused imports
npx eslint . --fix
```

### Common Package Version Conflicts

Make sure these versions are compatible:
```json
{
  "dependencies": {
    "@cofhe/sdk": "^0.1.0",
    "wagmi": "^2.15.0",
    "viem": "^2.30.0",
    "react": "^18.0.0 || ^19.0.0"
  }
}
```

Remember: Most migration issues are due to incomplete setup or missing steps. Double-check that you've followed all steps in the migration guide!
