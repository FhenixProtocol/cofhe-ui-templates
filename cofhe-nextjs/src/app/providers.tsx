'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WagmiProvider } from 'wagmi'
import { wagmiConfig } from './wagmi.config'
import { ReactNode } from 'react'
import { CofheProvider } from './providers/CofheProvider'

const queryClient = new QueryClient()

export function Providers({ children }: { children: ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <CofheProvider>
          {children}
        </CofheProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
} 