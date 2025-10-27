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

**Solution:**
```typescript
// ❌ Wrong - creating client without provider
const client = createCofhesdkClient(config);
await client.connect(); // This might fail

// ✅ Correct - using client from provider
const { client } = useCofheContext();
if (client) {
  // Client is already connected via provider
}
```

#### Error: `Type 'string' is not assignable to type 'bigint'`
```typescript
Argument of type 'string' is not assignable to parameter of type 'bigint'
```

**Cause:** The new SDK expects `BigInt` for numeric values.

**Solution:**
```typescript
// ❌ Old cofhejs
Encryptable.uint32("123")

// ✅ New @cofhe/sdk
Encryptable.uint32(BigInt(123))
// or
Encryptable.uint32(BigInt("123"))
```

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

#### Error: `Failed to create permit`
```
Error: Failed to create permit: [specific error message]
```

**Causes:**
- Wallet not connected
- Wrong issuer address
- Network issues

**Solutions:**
```typescript
// 1. Check wallet connection
const { address, isConnected } = useAccount();

if (!isConnected || !address) {
  throw new Error('Wallet not connected');
}

// 2. Use correct address format
const permitResult = await client.permits.createSelf({
  issuer: address, // Use the connected wallet address
  name: `Permit ${Date.now()}`,
});

// 3. Handle permit creation errors
if (!permitResult.success) {
  console.error('Permit creation failed:', permitResult.error);
  // Maybe try to use existing permit or show user error
}
```

#### Error: `Unsupported chain`
```
Error: Chain 1 is not supported
```

**Cause:** Trying to use CoFHE on unsupported networks.

**Solution:**
```typescript
// 1. Update wagmi config to only include supported chains
import { sepolia, arbitrumSepolia, hardhat } from 'wagmi/chains';

export const wagmiConfig = createConfig({
  chains: [sepolia, arbitrumSepolia, hardhat], // Only supported chains
});

// 2. Update CoFHE provider config
import { sepolia, arbSepolia, hardhat } from '@cofhe/sdk/chains';

const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia, hardhat],
});

// 3. Add chain validation
const { chainId } = useAccount();
const supportedChainIds = [11155111, 421614, 31337]; // Sepolia, Arb Sepolia, Hardhat

if (!supportedChainIds.includes(chainId)) {
  return <div>Please switch to a supported network</div>;
}
```

### 4. Performance Issues

#### Issue: Slow encryption operations
**Symptoms:**
- Encryption takes a long time
- UI freezes during encryption
- Poor user experience

**Solutions:**
```typescript
// 1. Ensure Web Workers are enabled
const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia],
  useWorkers: true, // Enable Web Workers
});

// 2. Check if workers are available
import { areWorkersAvailable } from '@cofhe/sdk/web';

if (areWorkersAvailable()) {
  console.log('Web Workers available - encryption will be faster');
} else {
  console.log('Web Workers not available - encryption will be slower');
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
- Slow decryption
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

#### Issue: Hot reload breaks client connection
**Symptoms:**
- Client becomes undefined after code changes
- Need to refresh page to reconnect

**Solution:**
```typescript
// Add proper cleanup in provider
useEffect(() => {
  return () => {
    // Cleanup on unmount
    if (client) {
      // Add any cleanup logic if available in SDK
    }
  };
}, [client]);

// Add error boundary
function ErrorBoundary({ children }) {
  const [hasError, setHasError] = useState(false);
  
  if (hasError) {
    return (
      <div>
        <h2>Something went wrong.</h2>
        <button onClick={() => setHasError(false)}>
          Try again
        </button>
      </div>
    );
  }
  
  return children;
}

// Wrap your app
<ErrorBoundary>
  <CofheProvider>
    <App />
  </CofheProvider>
</ErrorBoundary>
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
