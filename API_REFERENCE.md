# API Reference: cofhejs → @cofhe/sdk Migration

This document provides a comprehensive mapping of cofhejs APIs to their @cofhe/sdk equivalents.

## 📦 Package & Imports

| cofhejs | @cofhe/sdk |
|---------|------------|
| `import { cofhejs } from "cofhejs/web"` | `import { createCofhesdkClient } from "@cofhe/sdk/web"` |
| `import { Encryptable } from "cofhejs/web"` | `import { Encryptable } from "@cofhe/sdk"` |
| `import { FheTypes } from "cofhejs/web"` | `import { FheTypes } from "@cofhe/sdk"` |
| `import { Environment } from "cofhejs/web"` | `import { sepolia, arbSepolia } from "@cofhe/sdk/chains"` |

## 🔧 Initialization

### cofhejs (Old)
```tsx
const result = await cofhejs.initializeWithViem({
  viemClient: publicClient,
  viemWalletClient: walletClient,
  environment: "TESTNET",
  generatePermit: true,
});
```

### @cofhe/sdk (New)
```tsx
const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia],
});
const client = createCofhesdkClient(config);
const result = await client.connect(publicClient, walletClient);
```

## 🔐 Encryption

### cofhejs (Old)
```tsx
const encryptedValues = await cofhejs.encrypt(
  [Encryptable.uint32("123")], 
  (step) => console.log(step)
);
```

### @cofhe/sdk (New)
```tsx
const result = await client.encryptInputs([Encryptable.uint32(BigInt(123))])
  .setStepCallback((step) => console.log(step))
  .encrypt();

if (result.success) {
  const encryptedValues = result.data;
}
```

## 🔓 Decryption

### cofhejs (Old)
```tsx
// cofhejs.getPermit() automatically creates a permit if none exists
const permit = await cofhejs.getPermit();
const result = await cofhejs.unseal(
  encryptedValue, 
  FheTypes.Uint32, 
  address, 
  permit.data?.getHash()
);
```

### @cofhe/sdk (New)
```tsx
// Must manually check for permits and create if needed
const activePermit = await client.permits.getActivePermit();
let permit;

if (activePermit.success && activePermit.data) {
  permit = activePermit.data;
} else {
  // No auto-creation - must explicitly create permit
  const permitResult = await client.permits.createSelf({
    issuer: address,
    name: "Decrypt Permit",
  });
  permit = permitResult.data;
}

const result = await client.decryptHandle(encryptedValue, FheTypes.Uint32)
  .setPermit(permit)
  .decrypt();

if (result.success) {
  const decryptedValue = result.data;
}
```

## 📊 State Management

### cofhejs (Old)
```tsx
// Manual Zustand store
const useCofheStore = create((set) => ({
  isInitialized: false,
  setIsInitialized: (value) => set({ isInitialized: value }),
}));

// Manual subscription
useEffect(() => {
  const unsubscribe = cofhejs.store.subscribe(state => {
    setInitialized(state.providerInitialized);
  });
  return unsubscribe;
}, []);
```

### @cofhe/sdk (New)
```tsx
// Built-in React context
const { client, isInitialized, isInitializing, error } = useCofheContext();

// No manual subscriptions needed
```

## 🎣 Hooks Comparison

### cofhejs (Old)
```tsx
export function useCofhe(config) {
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const initialize = async () => {
      const result = await cofhejs.initializeWithViem({...});
      // Manual state management
    };
    initialize();
  }, []);

  return {
    isInitialized: globalIsInitialized,
    isInitializing,
    error,
    ...cofhejs, // Expose global functions
  };
}
```

### @cofhe/sdk (New)
```tsx
export function useCofhe() {
  const { client, isInitialized, isInitializing, error } = useCofheContext();
  
  return {
    isInitialized,
    isInitializing,
    error,
    client, // Expose client instance
    FheTypes,
    Encryptable,
  };
}
```

## 🔑 Permit Management

### cofhejs (Old)
```tsx
// Manual permit retrieval
const permit = await cofhejs.getPermit();

// Manual permit store access
const allPermits = cofhejs.getAllPermits();
const activeHash = permitStore.store.getState().activePermitHash;
```

### @cofhe/sdk (New)
```tsx
// Automatic permit management
const activePermit = await client.permits.getActivePermit();
const allPermits = await client.permits.getPermits();
const activeHash = await client.permits.getActivePermitHash();

// Create permits when needed
const newPermit = await client.permits.createSelf({
  issuer: address,
  name: "My Permit",
});
```

## 🌐 Chain Configuration

### cofhejs (Old)
```tsx
const ChainEnvironments = {
  [mainnet.id]: "MAINNET",
  [sepolia.id]: "TESTNET",
  [arbitrumSepolia.id]: "TESTNET",
};

const environment = ChainEnvironments[chainId] ?? "TESTNET";
```

### @cofhe/sdk (New)
```tsx
import { sepolia, arbSepolia, hardhat } from '@cofhe/sdk/chains';

const supportedChains = [sepolia, arbSepolia, hardhat];
const config = createCofhesdkConfig({ supportedChains });
```

## 🎯 Error Handling

### cofhejs (Old)
```tsx
try {
  const result = await cofhejs.encrypt([item]);
  if (result.success) {
    // Handle success
  } else {
    // Handle error
    console.error(result.error.message);
  }
} catch (error) {
  // Handle exception
}
```

### @cofhe/sdk (New)
```tsx
const result = await client.encryptInputs([item]).encrypt();

if (result.success) {
  // Handle success
  const data = result.data;
} else {
  // Handle error - same Result pattern
  console.error(result.error.message);
}
```

## 📈 Progress Tracking

### cofhejs (Old)
```tsx
const callback = (step) => {
  console.log('Encryption step:', step);
  // Manual progress state management
  setProgress(getProgressForStep(step));
};

await cofhejs.encrypt([item], callback);
```

### @cofhe/sdk (New)
```tsx
const result = await client.encryptInputs([item])
  .setStepCallback((step, context) => {
    console.log('Encryption step:', step);
    
    // Built-in progress information
    if (context?.isEnd && step === 'prove') {
      console.log('Worker used:', context.usedWorker);
      console.log('Duration:', context.duration);
    }
  })
  .encrypt();
```

## 🔄 Type Mappings

### FheTypes
| cofhejs | @cofhe/sdk |
|---------|------------|
| `FheTypes.Bool` | `FheTypes.Bool` |
| `FheTypes.Uint8` | `FheTypes.Uint8` |
| `FheTypes.Uint16` | `FheTypes.Uint16` |
| `FheTypes.Uint32` | `FheTypes.Uint32` |
| `FheTypes.Uint64` | `FheTypes.Uint64` |
| `FheTypes.Uint128` | `FheTypes.Uint128` |
| `FheTypes.Address` | `FheTypes.Uint160` |

### Encryptable Values
| cofhejs | @cofhe/sdk |
|---------|------------|
| `Encryptable.uint32("123")` | `Encryptable.uint32("123")` |
| `Encryptable.bool(true)` | `Encryptable.bool(true)` |
| `Encryptable.address("0x...")` | `Encryptable.address("0x...")` |

**Note:** @cofhe/sdk accepts both `string | bigint` for numeric types:
```typescript
// All of these work in @cofhe/sdk:
Encryptable.uint32("123")      // String
Encryptable.uint32(BigInt(123)) // BigInt  
Encryptable.uint32(123n)       // BigInt literal
```

## 🛠️ Utility Functions

### cofhejs (Old)
```tsx
// Global utility access
const hash = cofhejs.getHash(permit);
const serialized = cofhejs.serialize(permit);
```

### @cofhe/sdk (New)
```tsx
// Client-based utility access
const hash = client.permits.getHash(permit);
const serialized = client.permits.serialize(permit);
```

## 🎨 React Patterns

### Provider Setup

**cofhejs (Old):**
```tsx
// Manual provider with Zustand
function App() {
  return (
    <WagmiProvider>
      <QueryClientProvider>
        {/* No CoFHE provider needed */}
        <MyApp />
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

**@cofhe/sdk (New):**
```tsx
// Built-in React provider
function App() {
  return (
    <WagmiProvider>
      <QueryClientProvider>
        <CofheProvider>
          <MyApp />
        </CofheProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

### Hook Usage

**cofhejs (Old):**
```tsx
function MyComponent() {
  const { isInitialized, encrypt } = useCofhe();
  
  const handleEncrypt = async () => {
    const result = await encrypt([Encryptable.uint32("123")]);
  };
}
```

**@cofhe/sdk (New):**
```tsx
function MyComponent() {
  const { isInitialized, client } = useCofhe();
  const { onEncryptInput } = useEncryptInput();
  
  const handleEncrypt = async () => {
    const result = await onEncryptInput('uint32', '123');
  };
}
```

## 📋 Migration Checklist

Use this checklist to ensure complete migration:

### Dependencies
- [ ] Remove `cofhejs` package
- [ ] Add `@cofhe/sdk` package
- [ ] Update import statements

### Architecture
- [ ] Create `CofheProvider` component
- [ ] Add provider to app root
- [ ] Replace singleton usage with context

### Hooks
- [ ] Update `useCofhe` hook implementation
- [ ] Create `useEncryptInput` hook
- [ ] Create `useDecryptHandle` hook
- [ ] Remove manual state management

### Components
- [ ] Update encryption calls
- [ ] Update decryption calls
- [ ] Update permit handling
- [ ] Update error handling

### Configuration
- [ ] Update chain configurations
- [ ] Remove Environment enum usage
- [ ] Update wagmi config

### Testing
- [ ] Test encryption functionality
- [ ] Test decryption functionality
- [ ] Test permit creation/reuse
- [ ] Test error scenarios
- [ ] Test on all supported chains

This reference should help you map any cofhejs usage to the equivalent @cofhe/sdk implementation.
