# Cofhe Templates

## Deployed Counter Contract
- Sepolia: `0x0D719dd073f4B3e36D0D263F4bb76F9B7E46D0c2`
- Arbitrum Sepolia: `0x83d6d706b9A597EF43c487e5E50c25b0Aa131b8a`

## Available Templates

- [x] Next.js
- [x] React (Vite)
- [ ] Nuxt.js

## About @cofhe/sdk

[@cofhe/sdk](https://cofhe-docs.fhenix.zone/docs/devdocs/cofhesdk) is the next-generation TypeScript library that enables seamless interaction with FHE-enabled smart contracts via the CoFHE service. CoFHE is a privacy-preserving computation service for EVM-compatible networks, currently supporting Ethereum Sepolia and Arbitrum Sepolia. The library provides a modern client-based architecture with built-in React integration, Web Workers support, and automatic permit management.

- **Encrypt input data** with real-time progress tracking and Web Workers
- **Automatic permit management** with smart reuse and minimal wallet interactions  
- **Decrypt contract outputs** with streamlined API and error handling
- **Built-in React integration** with providers, hooks, and components

### Migration from cofhejs

If you're migrating from the legacy `cofhejs` library, see our comprehensive guides:
- **[Migration Guide](./MIGRATION_GUIDE.md)** - Step-by-step migration instructions
- **[API Reference](./API_REFERENCE.md)** - Complete API mapping between libraries
- **[Troubleshooting](./TROUBLESHOOTING.md)** - Common issues and solutions

For more details, see the [@cofhe/sdk documentation](https://cofhe-docs.fhenix.zone/docs/devdocs/cofhesdk).

![CoFHE Counter Demo](cofhe-demo.png)

*Example: CoFHE Counter Demo dApp using @cofhe/sdk for encrypted smart contract interactions.*
