import { sepolia, arbitrumSepolia, hardhat } from 'wagmi/chains'
import { createConfig, http } from 'wagmi'
import { injected } from 'wagmi/connectors'

export const wagmiConfig = createConfig({
  chains: [sepolia, arbitrumSepolia, hardhat],
  connectors: [
    injected(),
  ],
  transports: {
    [sepolia.id]: http(),
    [arbitrumSepolia.id]: http(),
    [hardhat.id]: http(),
  },
}) 