# Wallet Peep 🤖

A real-time blockchain wallet monitoring service that tracks balance transfers on Polkadot parachains and sends instant Telegram notifications.

Never miss a transaction again!, check it out on Telegram [@wallet_peep_bot](https://t.me/wallet_peep_bot)

## 🌟 Features

- **Real-time Monitoring**: Watch wallet addresses for incoming and outgoing transfers
- **Telegram Integration**: Instant notifications via Telegram bot
- **Multi-endpoint Support**: Automatic failover across multiple RPC endpoints
- **Persistent Storage**: User subscriptions stored in Turso SQLite database
- **Polkadot Ecosystem**: Built specifically for Polkadot parachains (currently Paseo AssetHub)
- **Type-safe**: Full TypeScript implementation with PAPI descriptors

## 🏗️ Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Telegram Bot  │◄──►│  Wallet Peep     │◄──►│ Paseo AssetHub  │
│                 │    │  Service         │    │ (via PAPI)      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │   Turso DB       │
                       │ (Subscriptions)  │
                       └──────────────────┘
```

## 🔧 PAPI Integration Deep Dive

### What is PAPI?

PAPI (Polkadot API) is the next-generation TypeScript library for interacting with Polkadot and its parachains. It provides:

- **Type Safety**: Auto-generated TypeScript types from chain metadata
- **Performance**: Optimized for speed and efficiency
- **Developer Experience**: Intuitive API design with excellent IntelliSense support
- **Multi-provider Support**: WebSocket, Smoldot light client, and more

### How Wallet Peep Uses PAPI

#### 1. Chain Connection Setup
```typescript
// Multiple RPC endpoints for redundancy
const WS_ENDPOINTS = [
    "wss://sys.ibp.network/asset-hub-paseo",
    "wss://asset-hub-paseo.dotters.network",
    "wss://rpc.ibp.network/asset-hub-paseo",
    "wss://asset-hub-paseo-rpc.dwellir.com",
];

// Create client with WebSocket provider
const client = createClient(getWsProvider(WS_ENDPOINTS));
```

#### 2. Type-safe API Generation
```typescript
import { passetHub } from "@polkadot-api/descriptors";

// Get fully typed API for Paseo AssetHub
const api = client.getTypedApi(passetHub);
```

The `passetHub` descriptor is auto-generated from the chain's metadata, providing:
- Type-safe query methods
- Event subscription interfaces  
- Transaction building helpers
- Runtime call definitions

#### 3. Event Monitoring
```typescript
// Subscribe to balance transfer events with full type safety
api.event.Balances.Transfer.watch((_) => true).subscribe(event => {
    const { from, to, amount } = event.payload; // All typed!
    const { number: blockNumber, hash: blockHash } = event.meta.block;
    
    // Process the transfer event...
});
```

#### 4. PAPI Configuration

The `.papi/polkadot-api.json` file configures the chain connection:

```json
{
  "version": 0,
  "descriptorPath": ".papi/descriptors",
  "entries": {
    "passetHub": {
      "wsUrl": "wss://testnet-passet-hub.polkadot.io",
      "metadata": ".papi/metadata/passetHub.scale",
      "genesis": "0xfd974cf9eaf028f5e44b9fdd1949ab039c6cf9cc54449b0b60d71b042e79aeb6",
      "codeHash": "0x3e088e61b3cb51e74c67cb3634a699109bf3ded14fbd35ed731968d0aa82a441"
    }
  }
}
```

This configuration:
- **wsUrl**: Primary WebSocket endpoint for the chain
- **metadata**: Cached chain metadata for type generation
- **genesis**: Chain genesis hash for verification
- **codeHash**: Runtime code hash for compatibility checking

#### 5. Descriptor Generation

The postinstall script automatically generates type descriptors:
```bash
npx papi add passetHub -w wss://testnet-passet-hub.polkadot.io
```

This command:
1. Connects to the specified WebSocket endpoint
2. Fetches the latest chain metadata
3. Generates TypeScript descriptors in `.papi/descriptors/`
4. Creates type-safe interfaces for all chain operations

### PAPI Benefits in This Project

1. **Type Safety**: Compile-time guarantees that prevent runtime errors
2. **Auto-completion**: Full IntelliSense support for all chain operations
3. **Performance**: Efficient event filtering and subscription management
4. **Reliability**: Built-in connection management and error handling
5. **Future-proof**: Automatic updates when chain runtime upgrades

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ or Bun
- pnpm package manager
- Telegram Bot Token
- Turso Database (SQLite)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd wallet-peep
```

2. **Install dependencies**
```bash
pnpm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
TURSO_DATABASE_URL=libsql://your-database-name.turso.io
TURSO_AUTH_TOKEN=your_turso_auth_token_here
TELEGRAM_TOKEN=your_telegram_bot_token_here
```

4. **Initialize the database**
```bash
# Apply the schema to your Turso database
turso db shell your-database-name < schema.sql
```

5. **Build and run**
```bash
# Development
pnpm run dev

# Production
pnpm run build
pnpm start

# With Bun (faster)
bun run bun:run
```

## 🤖 Telegram Bot Commands

### User Commands

- `/start` - Welcome message and bot introduction
- `/chains` - List supported blockchain networks
- `/add <address>` - Subscribe to wallet address notifications
- `/alerts` - View your active subscriptions  
- `/remove <address>` - Unsubscribe from wallet address
- `/linkwallet` - Link your Telegram to a wallet (coming soon)

### Example Usage

```
/add 14GpcdHcBMZ8eZyTomDSfPaMQwM1j5i3Bdxw9e6nU4bFR9Fp
✅ Added address 14Gpc...R9Fp for Paseo AssetHub!⚡

🔔 Chain Alert: Paseo AssetHub! ⛓️

🚨 Event: Balance.Transfer 

💸 From: 14GpcdHcBMZ8eZyTomDSfPaMQwM1j5i3Bdxw9e6nU4bFR9Fp

🎯 To: 15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5

💰 Amount: 1000000000000 (PAS)

🗳️ Block: #1234567
```

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
    telegram_id BIGINT PRIMARY KEY,
    wallet_address TEXT
);
```

### Subscriptions Table  
```sql
CREATE TABLE subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    telegram_id BIGINT NOT NULL,
    parachain TEXT NOT NULL,
    wallet_address TEXT NOT NULL,
    UNIQUE(telegram_id, parachain, wallet_address),
    FOREIGN KEY (telegram_id) REFERENCES users(telegram_id) ON DELETE CASCADE
);
```

## 🔧 Configuration

### Supported Networks

Currently monitoring:
- **Paseo AssetHub** (Testnet)

### RPC Endpoints

The service uses multiple endpoints for reliability:
- `wss://sys.ibp.network/asset-hub-paseo` (IBP)
- `wss://asset-hub-paseo.dotters.network` (Dotters)  
- `wss://rpc.ibp.network/asset-hub-paseo` (IBP RPC)
- `wss://asset-hub-paseo-rpc.dwellir.com` (Dwellir)

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `TURSO_DATABASE_URL` | Turso SQLite database URL | ✅ |
| `TURSO_AUTH_TOKEN` | Turso authentication token | ✅ |
| `TELEGRAM_TOKEN` | Telegram bot API token | ✅ |

## 🏃‍♂️ Development

### Project Structure

```
wallet-peep/
├── src/
│   ├── main.ts          # Main application entry point
│   ├── index.ts         # PAPI connection examples
│   └── commands.ts      # Telegram command handlers (unused)
├── .papi/
│   ├── polkadot-api.json    # PAPI configuration
│   ├── descriptors/         # Generated type descriptors
│   └── metadata/           # Cached chain metadata
├── schema.sql           # Database schema
├── package.json         # Dependencies and scripts
└── tsconfig.json       # TypeScript configuration
```

### Available Scripts

```bash
# Development with auto-rebuild
pnpm run dev

# Production build
pnpm run build

# Start production server  
pnpm start

# Run with Bun (faster startup)
bun run bun:run

# Run tests (not implemented)
pnpm test
```

### Adding New Chains

1. **Add chain to PAPI configuration**
```bash
npx papi add <chainName> -w <websocket-url>
```

2. **Import the new descriptor**
```typescript
import { chainName } from "@polkadot-api/descriptors";
```

3. **Create typed API instance**
```typescript
const chainApi = client.getTypedApi(chainName);
```

4. **Subscribe to events**
```typescript
chainApi.event.Balances.Transfer.watch((_) => true).subscribe(handler);
```

## 🔍 Monitoring & Logging

The service provides detailed logging for:

- **Connection Status**: WebSocket connection health
- **Event Processing**: Transfer event details and matching
- **User Actions**: Bot command usage and subscription changes
- **Error Handling**: Connection failures and recovery attempts

### Log Examples

```bash
✅ -> Connected to TursoDB cloud! ✅
✅ Connected to Paseo AssetHub 
🌫️ Listening for transfer events...

🌫️[Transfer Event]: 
From:14GpcdHcBMZ8eZyTomDSfPaMQwM1j5i3Bdxw9e6nU4bFR9Fp 
To:15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5 
Amount:1000000000000 
BlockNo:#1234567

🟩[Matched Transfer Event]✅😀: 
From:14GpcdHcBMZ8eZyTomDSfPaMQwM1j5i3Bdxw9e6nU4bFR9Fp 
To:15oF4uVJwmo4TdGW7VfQxNLavjCXviqxT9S1MgbjMNHr6Sp5 
Amount:1000000000000 
BlockNo:#1234567
```

## 🚀 Deployment

### Production Deployment

1. **Environment Setup**
```bash
# Set production environment variables
export NODE_ENV=production
export TURSO_DATABASE_URL=your_production_db_url
export TURSO_AUTH_TOKEN=your_production_token  
export TELEGRAM_TOKEN=your_bot_token
```

2. **Build Application**
```bash
pnpm run build
```

3. **Start Service**
```bash
pnpm start
```

### Docker Deployment (Optional)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist/ ./dist/
EXPOSE 3000
CMD ["node", "dist/src/main.js"]
```

### Health Check Endpoint

The service exposes a health check endpoint:
```
GET http://localhost:3000/
Response: "🟩 -> Wallet Peep Bot Service Is Running. 🚀"
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Polkadot-API (PAPI)](https://papi.how/) - Next-generation Polkadot API
- [Telegraf](https://telegraf.js.org/) - Modern Telegram Bot API framework
- [Turso](https://turso.tech/) - Edge SQLite database platform
- [Polkadot](https://polkadot.network/) - Multichain blockchain platform

## 🐛 Troubleshooting

### Common Issues

**PAPI Connection Errors**
```bash
# Regenerate descriptors if metadata is outdated
npx papi add passetHub -w wss://testnet-passet-hub.polkadot.io
```

**Database Connection Issues**
```bash
# Verify Turso credentials
turso auth login
turso db list
```

**Telegram Bot Not Responding**
```bash
# Check bot token validity
curl https://api.telegram.org/bot<YOUR_TOKEN>/getMe
```

### Performance Optimization

- Use Bun runtime for faster startup: `bun run bun:run`
- Enable connection pooling for high-traffic scenarios
- Consider implementing event batching for multiple subscriptions
- Monitor memory usage with large subscription sets

---

**Stay connected to the blockchain, one notification at a time! 🌫️⚡**