# Migration Guide: cofhejs → @cofhe/sdk

This guide provides a comprehensive walkthrough for migrating from `cofhejs` to the new `@cofhe/sdk`. The migration brings significant improvements in performance, user experience, and developer ergonomics.

## 📋 Table of Contents

- [Overview](#overview)
- [Benefits of Migration](#benefits-of-migration)
- [Prerequisites](#prerequisites)
- [Breaking Changes Summary](#breaking-changes-summary)
- [Step-by-Step Migration](#step-by-step-migration)
- [Code Examples](#code-examples)
- [Troubleshooting](#troubleshooting)

## 🎯 Overview

The migration from `cofhejs` to `@cofhe/sdk` represents a fundamental architectural shift from a singleton-based approach to a modern client-based pattern. This change provides better state management, improved TypeScript support, and enhanced performance through Web Workers.

### Key Changes:
- **Architecture**: Singleton → Client-based pattern
- **State Management**: Manual Zustand store → Built-in React context
- **Initialization**: `cofhejs.initializeWithViem()` → `createCofhesdkClient()` + `client.connect()`
- **Encryption**: Global functions → Client methods with progress tracking
- **Decryption**: `cofhejs.unseal()` → `client.decryptHandle().decrypt()`
- **Permits**: Auto-creation with `getPermit()` → Manual creation with `createSelf()`

## 🚀 Benefits of Migration

### Performance Improvements
- **Web Workers**: Encryption operations run in background threads
- **Optimized Permits**: Smart permit reuse reduces wallet interactions
- **Better Caching**: Improved key and permit caching strategies

### Developer Experience
- **Better TypeScript**: Improved type safety and IntelliSense
- **Cleaner API**: More intuitive method chaining and error handling
- **Built-in Progress**: Real-time encryption/decryption progress tracking
- **React Integration**: Purpose-built React hooks and providers

### User Experience
- **Faster Operations**: Background processing doesn't block UI
- **Better Feedback**: Built-in loading states and progress indicators
- **Fewer Wallet Prompts**: Smart permit management reduces interruptions

## 📋 Prerequisites

- **Node.js**: 18+ 
- **React**: 18+
- **TypeScript**: 5+
- **Wagmi**: 2+
- **Viem**: 2+

## ⚠️ Breaking Changes Summary

| Feature | cofhejs | @cofhe/sdk |
|---------|---------|------------|
| **Package** | `cofhejs` | `@cofhe/sdk` |
| **Initialization** | `cofhejs.initializeWithViem()` | `createCofhesdkClient()` + `client.connect()` |
| **Encryption** | `cofhejs.encrypt([items], callback)` | `client.encryptInputs([items]).encrypt()` |
| **Decryption** | `cofhejs.unseal(value, type, address, hash)` | `client.decryptHandle(value, type).decrypt()` |
| **State** | Manual Zustand store | Built-in React context |
| **Permits** | `getPermit()` auto-creates permits | Manual permit creation with `createSelf()` |
| **Progress** | Manual callback handling | Built-in progress tracking |
| **Chains** | Environment enum | Chain objects from SDK |

## 🔧 Step-by-Step Migration

### Step 1: Update Dependencies

**Remove old dependency:**
```bash
npm uninstall cofhejs
```

**Add new dependency:**
```bash
npm install @cofhe/sdk
```

**Update package.json:**
```json
{
  "dependencies": {
    "@cofhe/sdk": "^0.1.1"
  }
}
```

### Step 2: Setup for React Applications (WIP)

For React applications, use the built-in provider from the SDK:

**Add the provider to your app:**
```tsx
// providers.tsx
import { CofheProvider } from '@cofhe/sdk/react'; // Will be available in the SDK
import { sepolia, arbSepolia, hardhat } from '@cofhe/sdk/chains';

const cofheConfig = {
  supportedChains: [sepolia, arbSepolia, hardhat],
  useWorkers: true, // Enable Web Workers for better UX
};

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <CofheProvider config={cofheConfig}>
          {children}
        </CofheProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
```

**Note:** This step is **only for React applications**. For Node.js scripts or non-React environments, skip to Step 3.

### Step 3: Choose Your Integration Path

#### For React Applications

**Update `hooks/useCofhe.ts` to use the SDK provider:**
```tsx
"use client";

import { useMemo } from "react";
import { Encryptable, FheTypes } from "@cofhe/sdk";
import { Chain } from "viem";
import { hardhat } from "viem/chains";
import { useAccount } from "wagmi";
import { wagmiConfig } from "../wagmi.config";
import { useCofheContext } from "@cofhe/sdk/react"; // Use the SDK's provider

export const targetNetworksNoHardhat = wagmiConfig.chains.filter(
  (network: Chain) => network.id !== hardhat.id,
);

export const useIsConnectedChainSupported = () => {
  const { chainId } = useAccount();
  return useMemo(() => targetNetworksNoHardhat.some((network: Chain) => network.id === chainId), [chainId]);
};

export function useCofhe() {
  const { client, isInitialized, isInitializing, error } = useCofheContext();
  const isChainSupported = useIsConnectedChainSupported();

  return {
    isInitialized: isInitialized && isChainSupported,
    isInitializing,
    error,
    client,
    FheTypes,
    Encryptable,
  };
}

export { FheTypes } from "@cofhe/sdk";
```

#### For Node.js Applications

**Direct client usage without React provider:**
```tsx
import { createCofhesdkClient, createCofhesdkConfig } from '@cofhe/sdk/node';
import { sepolia, arbSepolia } from '@cofhe/sdk/chains';
import { createPublicClient, createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

// Create viem clients
const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(),
});

const account = privateKeyToAccount('0x...');
const walletClient = createWalletClient({
  chain: sepolia,
  transport: http(),
  account,
});

// Create and connect cofhesdk client
const config = createCofhesdkConfig({
  supportedChains: [sepolia, arbSepolia],
});

const client = createCofhesdkClient(config);
const connectResult = await client.connect(publicClient, walletClient);

if (connectResult.success) {
  // Use the client directly for encryption/decryption
  const encryptResult = await client.encryptInputs([
    Encryptable.uint32("123")
  ]).encrypt();
  
  console.log('Encrypted:', encryptResult.data);
}
```

### Step 4: Update Encryption Logic

#### For React Applications

**Option A: Use SDK hooks (when available):**
```tsx
import { useEncryptInput, useDecryptHandle } from '@cofhe/sdk/react';

function MyComponent() {
  const { onEncryptInput, isEncryptingInput } = useEncryptInput();
  const { onDecryptHandle, isDecrypting } = useDecryptHandle();
  
  // Use the hooks directly - no custom implementation needed
}
```

**Option B: Create custom hooks (current workaround):**

**Create `hooks/useEncryptInput.ts`:**
```tsx
"use client";

import { useState, useCallback } from 'react';
import { useCofheContext } from '@cofhe/sdk/react'; // Or from your custom provider
import { Encryptable } from '@cofhe/sdk';
import type { EncryptableItem } from '@cofhe/sdk';

export type FheTypeValue = 'bool' | 'uint8' | 'uint16' | 'uint32' | 'uint64' | 'uint128' | 'address';

export function useEncryptInput() {
  const { client } = useCofheContext();
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [encryptionProgress, setEncryptionProgress] = useState(0);
  const [encryptionProgressLabel, setEncryptionProgressLabel] = useState('');

  const onEncryptInput = useCallback(async (type: FheTypeValue, value: string) => {
    if (!client) {
      throw new Error('CoFHE client not initialized');
    }

    setIsEncrypting(true);

    try {
      // Convert value based on type
      // Note: cofhesdk accepts both string and bigint for numeric types
      let convertedValue: string | bigint | boolean;
      
      if (type === 'bool') {
        convertedValue = value.toLowerCase() === 'true' || value === '1';
      } else if (type === 'address') {
        convertedValue = value as string;
      } else {
        // You can use either string or BigInt - both work!
        convertedValue = value; // String works fine
        // Or: convertedValue = BigInt(parseInt(value, 10)); // BigInt also works
      }

      // Create encryptable item
      let encryptableItem: EncryptableItem;
      
      switch (type) {
        case 'bool':
          encryptableItem = Encryptable.bool(convertedValue as boolean);
          break;
        case 'uint32':
          encryptableItem = Encryptable.uint32(convertedValue as string | bigint);
          break;
        // Add other types as needed
        default:
          encryptableItem = Encryptable.uint32(convertedValue as string | bigint);
      }

      // Perform encryption with progress tracking
      const encryptionBuilder = client.encryptInputs([encryptableItem]).setStepCallback((step) => {
        // Update progress based on step
        setEncryptionProgressLabel(`Step: ${step}`);
      });
      
      const result = await encryptionBuilder.encrypt();
      
      if (!result.success) {
        throw result.error;
      }

      setIsEncrypting(false);
      return result.data[0];
    } catch (err) {
      setIsEncrypting(false);
      throw err;
    }
  }, [client]);

  return {
    onEncryptInput,
    isEncryptingInput: isEncrypting,
    encryptionProgress,
    encryptionProgressLabel,
  };
}
```

### Step 5: Create Custom Decryption Hook

**Create `hooks/useDecryptHandle.ts`:**
```tsx
"use client";

import { useState, useCallback } from 'react';
import { useCofheContext } from '../providers/CofheProvider';
import { FheTypes } from '@cofhe/sdk';
import { useAccount } from 'wagmi';

export type FheTypeValue = 'bool' | 'uint8' | 'uint16' | 'uint32' | 'uint64' | 'uint128' | 'address';

export function useDecryptHandle() {
  const { client } = useCofheContext();
  const { address } = useAccount();
  const [isDecrypting, setIsDecrypting] = useState(false);

  const onDecryptHandle = useCallback(async (ctHash: bigint, type: FheTypeValue) => {
    if (!client) {
      throw new Error('CoFHE client not initialized');
    }

    if (!address) {
      throw new Error('Wallet not connected');
    }

    setIsDecrypting(true);

    try {
      // Check for existing active permit first
      let permit;
      const activePermitResult = await client.permits.getActivePermit();
      
      if (activePermitResult.success && activePermitResult.data) {
        permit = activePermitResult.data;
      } else {
        // Create new permit if none exists
        const permitResult = await client.permits.createSelf({
          issuer: address,
          name: `Decrypt Permit ${Date.now()}`,
        });

        if (!permitResult.success) {
          throw new Error(`Failed to create permit: ${permitResult.error.message}`);
        }

        permit = permitResult.data;
      }

      // Map type to FheTypes enum
      const fheType = type === 'uint32' ? FheTypes.Uint32 : FheTypes.Uint32; // Add other mappings

      // Perform decryption
      const decryptResult = await client.decryptHandle(ctHash, fheType).setPermit(permit).decrypt();
      
      if (!decryptResult.success) {
        throw decryptResult.error;
      }

      setIsDecrypting(false);
      return decryptResult.data;
    } catch (err) {
      setIsDecrypting(false);
      throw err;
    }
  }, [client, address]);

  return {
    onDecryptHandle,
    isDecrypting,
  };
}
```

### Step 6: Update Contract Interactions (WIP)

**Update your contract interaction components:**
```tsx
// Before (cofhejs)
import { cofhejs, Encryptable, FheTypes } from "cofhejs/web";

const handleReset = async () => {
  const encryptedValue = await cofhejs.encrypt([Encryptable.uint32("88")], callback);
  // ... rest of logic
};

const handleDecrypt = async () => {
  const permit = await cofhejs.getPermit();
  const result = await cofhejs.unseal(encryptedCount, FheTypes.Uint32, address, permit.data?.getHash());
  // ... rest of logic
};

// After (@cofhe/sdk)
import { FheTypes } from "@cofhe/sdk";
import { useEncryptInput } from '../hooks/useEncryptInput';
import { useDecryptHandle } from '../hooks/useDecryptHandle';

const { onEncryptInput } = useEncryptInput();
const { onDecryptHandle } = useDecryptHandle();

const handleReset = async () => {
  const encryptedValue = await onEncryptInput('uint32', '88');
  // ... rest of logic
};

const handleDecrypt = async () => {
  const result = await onDecryptHandle(encryptedCount as bigint, 'uint32');
  // ... rest of logic
};
```

## 📝 Code Examples

### Encryption Comparison

**Before (cofhejs):**
```tsx
const encryptValue = async (value: string) => {
  const [encryptedResult] = await cofhejs.encrypt(
    [Encryptable.uint32(value)], 
    (step) => console.log('Step:', step)
  );
  return encryptedResult;
};
```

**After (@cofhe/sdk):**

**React Applications:**
```tsx
const { onEncryptInput } = useEncryptInput();

const encryptValue = async (value: string) => {
  const encryptedResult = await onEncryptInput('uint32', value);
  return encryptedResult;
};
```

**Node.js Applications:**
```tsx
const encryptValue = async (value: string, client: CofhesdkClient) => {
  const result = await client.encryptInputs([Encryptable.uint32(value)])
    .setStepCallback((step) => console.log('Step:', step))
    .encrypt();
    
  if (result.success) {
    return result.data[0];
  } else {
    throw result.error;
  }
};
```

### Decryption Comparison

**Before (cofhejs):**
```tsx
const decryptValue = async (ctHash: bigint) => {
  // cofhejs.getPermit() automatically creates a permit if none exists
  const permit = await cofhejs.getPermit();
  const result = await cofhejs.unseal(
    ctHash, 
    FheTypes.Uint32, 
    address, 
    permit.data?.getHash()
  );
  return result.data;
};
```

**After (@cofhe/sdk):**

**React Applications:**
```tsx
const { onDecryptHandle } = useDecryptHandle();

const decryptValue = async (ctHash: bigint) => {
  // The hook handles permit creation/reuse internally
  const result = await onDecryptHandle(ctHash, 'uint32');
  return result;
};
```

**Node.js Applications:**
```tsx
const decryptValue = async (ctHash: bigint, client: CofhesdkClient, address: string) => {
  // Check for existing permit first
  let permit;
  const activePermit = await client.permits.getActivePermit();
  
  if (activePermit.success && activePermit.data) {
    permit = activePermit.data;
  } else {
    // Must manually create permit - no auto-creation
    const permitResult = await client.permits.createSelf({
      issuer: address,
      name: "Decrypt Permit",
    });
    
    if (!permitResult.success) {
      throw permitResult.error;
    }
    
    permit = permitResult.data;
  }
  
  const result = await client.decryptHandle(ctHash, FheTypes.Uint32)
    .setPermit(permit)
    .decrypt();
    
  if (result.success) {
    return result.data;
  } else {
    throw result.error;
  }
};
```

## 🔧 Troubleshooting

### Common Issues

#### 1. "Cannot find module '@cofhe/sdk'"
**Solution:** Ensure you've installed the correct package:
```bash
npm install @cofhe/sdk
```

#### 2. "Property 'connect' does not exist"
**Solution:** Make sure you're using the client from the provider:
```tsx
const { client } = useCofheContext();
// Not: const client = createCofhesdkClient();
```

#### 3. TypeScript errors with FheTypes
**Solution:** Import from the correct location:
```tsx
import { FheTypes } from '@cofhe/sdk';
// Not: import { FheTypes } from '@cofhe/sdk/web';
```

#### 4. Permit creation failures
**Solution:** Ensure wallet is connected and check for existing permits:
```tsx
const activePermit = await client.permits.getActivePermit();
if (!activePermit.success) {
  // Create new permit
}
```

### Performance Tips

1. **Reuse permits** - Check for active permits before creating new ones
2. **Use Web Workers** - Enable in config for better performance
3. **Batch operations** - Group multiple encryptions when possible
4. **Cache clients** - Don't recreate clients unnecessarily


## ✅ Migration Checklist

- [ ] Update package.json dependencies
- [ ] Create CofheProvider component
- [ ] Add provider to app root
- [ ] Migrate useCofhe hook
- [ ] Create useEncryptInput hook
- [ ] Create useDecryptHandle hook
- [ ] Update contract interaction components
- [ ] Fix chain configurations
- [ ] Remove old cofhejs imports
- [ ] Test encryption functionality
- [ ] Test decryption functionality
- [ ] Test permit management
- [ ] Verify error handling
- [ ] Test on all supported chains
- [ ] Update documentation

## 🎉 Conclusion

The migration to `@cofhe/sdk` provides significant improvements in performance, developer experience, and user experience. While it requires some refactoring, the new architecture is more maintainable and provides better TypeScript support.

The client-based pattern with React context provides cleaner state management, and the built-in progress tracking and permit management make the developer experience much smoother.

For questions or issues during migration, refer to the [troubleshooting section](#troubleshooting) or check the [cofhesdk documentation](https://cofhe-docs.fhenix.zone).
