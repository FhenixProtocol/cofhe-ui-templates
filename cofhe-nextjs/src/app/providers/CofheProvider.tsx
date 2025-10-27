"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { createCofhesdkClient, createCofhesdkConfig } from '@cofhe/sdk/web';
import { usePublicClient, useWalletClient } from 'wagmi';
import { sepolia, arbSepolia, hardhat } from '@cofhe/sdk/chains';
import type { CofhesdkClient } from '@cofhe/sdk';

interface CofheContextType {
  client: CofhesdkClient | null;
  isInitialized: boolean;
  isInitializing: boolean;
  error: string | null;
}

const CofheContext = createContext<CofheContextType | null>(null);

export const useCofheContext = () => {
  const context = useContext(CofheContext);
  if (!context) {
    throw new Error('useCofheContext must be used within CofheProvider');
  }
  return context;
};

interface CofheProviderProps {
  children: React.ReactNode;
}

export const CofheProvider: React.FC<CofheProviderProps> = ({ children }) => {
  const [client, setClient] = useState<CofhesdkClient | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const publicClient = usePublicClient();
  const { data: walletClient } = useWalletClient();

  useEffect(() => {
    const initialize = async () => {
      if (isInitialized || isInitializing || !publicClient || !walletClient) return;
      
      setIsInitializing(true);
      setError(null);

      try {
        // Create CoFHE SDK configuration
        const inputConfig = {
          supportedChains: [sepolia, arbSepolia, hardhat],
        };
    
        const config = createCofhesdkConfig(inputConfig);

        // Create CoFHE SDK client
        const cofheClient = createCofhesdkClient(config);
        
        // Connect the client
        const connectResult = await cofheClient.connect(publicClient, walletClient);
        
        if (!connectResult.success) {
          throw connectResult.error;
        }

        console.log('CoFHE SDK initialized successfully');
        setClient(cofheClient);
        setIsInitialized(true);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        console.error('Failed to initialize CoFHE SDK:', errorMessage);
        setError(errorMessage);
      } finally {
        setIsInitializing(false);
      }
    };

    initialize();
  }, [publicClient, walletClient, isInitialized, isInitializing]);

  // Reset when wallet changes
  useEffect(() => {
    if (walletClient?.account.address) {
      setIsInitialized(false);
      setClient(null);
      setError(null);
    }
  }, [walletClient?.account.address]);

  const value: CofheContextType = {
    client,
    isInitialized,
    isInitializing,
    error,
  };

  return (
    <CofheContext.Provider value={value}>
      {children}
    </CofheContext.Provider>
  );
};
