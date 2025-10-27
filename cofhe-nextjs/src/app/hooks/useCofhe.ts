"use client";

import { useMemo } from "react";
import { Encryptable, FheTypes } from "@cofhe/sdk";
import { Chain } from "viem";
import { hardhat } from "viem/chains";
import { useAccount } from "wagmi";
import { wagmiConfig } from "../wagmi.config";
import { useCofheContext } from "../providers/CofheProvider";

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
    // Expose the SDK functions directly through the client
    FheTypes,
    Encryptable,
  };
}

// Simplified hooks that use the client from context
export const useCofhejsInitialized = () => {
  const { isInitialized } = useCofheContext();
  return isInitialized;
};

export const useCofhejsAccount = () => {
  const { client } = useCofheContext();
  // TODO: Implement using new SDK's account API
  // The client API might be different - needs to be checked
  return null;
};

// Note: Permit-related hooks will need to be updated based on the new SDK's permit API
// For now, returning placeholder implementations
export const useCofhejsActivePermitHashes = () => {
  // TODO: Implement using new SDK's permit system
  return {};
};

export const useCofhejsActivePermitHash = () => {
  // TODO: Implement using new SDK's permit system
  return undefined;
};

export const useCofhejsActivePermit = () => {
  // TODO: Implement using new SDK's permit system
  return undefined;
};

export const useCofhejsAllPermits = () => {
  // TODO: Implement using new SDK's permit system
  return undefined;
};

// Export FheTypes directly for convenience
export { FheTypes } from "@cofhe/sdk";