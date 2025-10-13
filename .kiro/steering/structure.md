# Project Structure

## Root Level Organization
```
├── client/           # Vue.js frontend application
├── server/           # Bun WebSocket server
├── item-images/      # REST API for AI-generated item images
├── scripts/          # Deployment and setup scripts
├── docs/             # Project documentation
├── docker/           # Docker configuration and data
├── launch.ts         # Development launcher script
└── docker-compose.yml # Container orchestration
```

## Client Structure (`client/`)
Vue.js application following standard Vite project structure:

```
client/
├── src/
│   ├── components/       # Vue components for game UI
│   ├── composables/      # Reusable composition functions
│   ├── stores/           # Pinia state management
│   ├── systems/          # Game logic systems
│   ├── utils/            # Utility functions
│   ├── views/            # Route-level components
│   ├── assets/           # Static assets (images, CSS)
│   └── router/           # Vue Router configuration
├── public/               # Static public assets
├── iac/                  # Infrastructure as Code for deployment
└── package.json          # Dependencies and scripts
```

### Key Client Patterns
- **Components**: Vue components for all UI elements (Banner, GameGrid, HUD, etc.)
- **Systems**: Independent game logic modules that communicate via events
  - `physics-system.ts` - Movement and collision detection
  - `socket-system.ts` - WebSocket communication
  - `inventory-system.ts` - Item management
  - `game-object-system.ts` - Game object lifecycle
- **Stores**: Pinia stores for reactive state management
- **Assets**: Game images organized by type (kiro-ghost/, tutorial/, etc.)

## Server Structure (`server/`)
Bun WebSocket server with message-based architecture:

```
server/
├── handlers/             # WebSocket message handlers
├── state/                # Data persistence layer
├── utils/                # Server utilities
├── llm/                  # AI integration and prompts
├── mocks/                # Mock data for testing
├── iac/                  # Infrastructure as Code
├── __tests__/            # Test files
└── server.ts             # Main server entry point
```

### Key Server Patterns
- **Handlers**: One file per message type (signin.ts, pull-item.ts, etc.)
- **State**: Abstraction layer for DynamoDB operations
- **LLM**: AI model integration with word lists and prompts
- **Message-based**: All client-server communication via WebSocket messages

## Item Images Service (`item-images/`)
REST API for AI-generated item images:

```
item-images/
├── handlers/             # HTTP request handlers
├── lib/                  # Core image generation logic
├── state/                # Redis and vector database integration
├── scripts/              # Utility scripts
├── iac/                  # Infrastructure as Code
└── server.ts             # HTTP server entry point
```

## Documentation (`docs/`)
Comprehensive project documentation:

- `architecture.md` - System architecture overview
- `local-setup.md` - Development environment setup
- `CHALLENGE.md` - Sample tasks and bugs for practice
- `ROADMAP.md` - Future feature ideas
- `server-messages.md` - WebSocket API documentation
- `client-events.md` - Client-side event documentation

## Infrastructure (`iac/` folders)
Each service contains Infrastructure as Code:

- **CloudFormation YAML**: AWS resource definitions
- **Deploy scripts**: Automated deployment helpers
- **Environment configs**: Service-specific settings

## Development Files
- `launch.ts` - Unified development server launcher
- `docker-compose.yml` - Local development environment
- `scripts/` - Setup and deployment automation
- `.kiro/` - Kiro IDE configuration and steering rules

## Naming Conventions
- **Files**: kebab-case for all files (`game-object-system.ts`)
- **Components**: PascalCase Vue components (`GameGrid.vue`)
- **Directories**: lowercase with hyphens (`item-images/`)
- **Assets**: descriptive names organized by category

## Key Architectural Patterns
- **Monorepo**: Multiple services in single repository
- **Event-driven**: Systems communicate via events, not direct calls
- **Message-based**: Client-server communication via structured WebSocket messages
- **Component-based**: Vue components for all UI elements
- **System separation**: Game logic separated into independent, focused systems
