# Technology Stack

## Runtime & Build System
- **Bun**: Primary JavaScript runtime and package manager for all components
- **TypeScript**: Used throughout the project for type safety
- **Docker/Podman**: Containerized development environment with docker-compose

## Frontend (Client)
- **Vue.js 3**: Frontend framework using Composition API
- **Pinia**: State management store
- **Vue Router**: Client-side routing
- **Vite**: Build tool and development server
- **Vitest**: Testing framework
- **ESLint + Prettier**: Code formatting and linting

## Backend (Server)
- **Bun WebSocket Server**: Real-time communication
- **AWS SDK**: Integration with AWS services
- **WebSocket (ws)**: Real-time bidirectional communication
- **Sharp**: Image processing
- **Redis**: Caching and session management

## AI & AWS Services
- **AWS Bedrock**: AI model integration
  - Amazon Nova Pro/Canvas for image generation
  - Anthropic Claude Sonnet 3.7/4 for text generation
  - Amazon Titan Text Embeddings v2 for vector embeddings
- **Amazon Cognito**: User authentication and authorization
- **DynamoDB**: NoSQL database for game state and inventory
- **S3 + CloudFront**: Static asset storage and CDN
- **MemoryDB**: Vector database for image matching

## Development Commands

### Root Level
```bash
# Start both client and server in development mode
bun dev

# Install dependencies across all components
bun install
```

### Client (Vue.js)
```bash
cd client
bun install          # Install dependencies
bun run dev          # Start development server
bun run build        # Build for production
bun run preview      # Preview production build
bun run test:unit    # Run unit tests
bun run lint         # Lint and fix code
bun run format       # Format code with Prettier
```

### Server (WebSocket)
```bash
cd server
bun install                    # Install dependencies
bun --watch server.ts          # Start with hot reload
bun run test                   # Run tests
bun run bootstrap-dynamodb     # Setup local DynamoDB tables
```

### Item Images Service
```bash
cd item-images
bun install          # Install dependencies
bun run dev          # Start with hot reload
bun run start        # Start production server
```

### Docker Development
```bash
# Build and start all services
podman compose build && podman compose up --watch --remove-orphans --timeout 0 --force-recreate

# Bootstrap DynamoDB tables (first time setup)
podman exec server mkdir -p /app/server/iac
podman cp scripts/bootstrap-local-dynamodb.js server:/app/
podman cp server/iac/dynamodb.yml server:/app/server/iac/
podman exec server bun run /app/bootstrap-local-dynamodb.js

# Deploy Cognito resources (required before first run)
./scripts/deploy-cognito.sh game-auth
```

## Code Style Conventions
- Use TypeScript throughout
- Vue Composition API pattern
- System-based architecture for game logic
- Event-driven communication between systems
- Reactive state management with Pinia
- WebSocket message-based server communication