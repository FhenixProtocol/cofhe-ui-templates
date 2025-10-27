"use client";

import { useState, useCallback } from 'react';
import { useCofheContext } from '../providers/CofheProvider';
import { FheTypes } from '@cofhe/sdk';
import { useAccount } from 'wagmi';

export type FheTypeValue = 'bool' | 'uint8' | 'uint16' | 'uint32' | 'uint64' | 'uint128' | 'address';

export interface UseDecryptHandleReturn {
  onDecryptHandle: (ctHash: bigint, type: FheTypeValue) => Promise<any>;
  isDecrypting: boolean;
  decryptError: Error | null;
}

export function useDecryptHandle(): UseDecryptHandleReturn {
  const { client } = useCofheContext();
  const { address } = useAccount();
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [decryptError, setDecryptError] = useState<Error | null>(null);

  const onDecryptHandle = useCallback(async (ctHash: bigint, type: FheTypeValue) => {
    if (!client) {
      throw new Error('CoFHE client not initialized');
    }

    if (!address) {
      throw new Error('Wallet not connected');
    }

    setIsDecrypting(true);
    setDecryptError(null);

    try {
      // First, check if we already have an active permit
      console.log('Checking for existing active permit...');
      let permit;
      
      const activePermitResult = await client.permits.getActivePermit();
      
      if (activePermitResult.success && activePermitResult.data) {
        // Use existing active permit
        permit = activePermitResult.data;
        console.log('Using existing active permit');
      } else {
        // Create a new self permit if none exists
        console.log('No active permit found, creating new self permit...');
        const permitResult = await client.permits.createSelf({
          issuer: address,
          name: `Decrypt Permit ${Date.now()}`,
        });

        if (!permitResult.success) {
          throw new Error(`Failed to create permit: ${permitResult.error.message}`);
        }

        permit = permitResult.data;
        console.log('New permit created successfully');
      }

      // Map type string to FheTypes enum
      let fheType: FheTypes;
      switch (type) {
        case 'bool':
          fheType = FheTypes.Bool;
          break;
        case 'uint8':
          fheType = FheTypes.Uint8;
          break;
        case 'uint16':
          fheType = FheTypes.Uint16;
          break;
        case 'uint32':
          fheType = FheTypes.Uint32;
          break;
        case 'uint64':
          fheType = FheTypes.Uint64;
          break;
        case 'uint128':
          fheType = FheTypes.Uint128;
          break;
        case 'address':
          fheType = FheTypes.Uint160;
          break;
        default:
          fheType = FheTypes.Uint32;
      }

      // Perform decryption using the new SDK with the created permit
      console.log('Decrypting with permit...');
      const decryptResult = await client.decryptHandle(ctHash, fheType).setPermit(permit).decrypt();
      
      if (!decryptResult.success) {
        throw decryptResult.error;
      }

      console.log('Decryption successful:', decryptResult.data);
      setIsDecrypting(false);
      return decryptResult.data;
    } catch (err) {
      setIsDecrypting(false);
      const error = err instanceof Error ? err : new Error('Decryption failed');
      setDecryptError(error);
      throw error;
    }
  }, [client, address]);

  return {
    onDecryptHandle,
    isDecrypting,
    decryptError,
  };
}
