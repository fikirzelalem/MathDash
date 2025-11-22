# Math Dash

## Overview

Math Dash is a fast-paced, gamified math puzzle game designed to help players sharpen their mental math skills while competing against the clock. The application combines educational value with engaging gameplay mechanics, featuring progressive difficulty levels, real-time scoring, streak tracking, and time-based challenges. Players solve randomly generated math problems under time pressure, with the difficulty increasing as they progress, creating a motivating environment for practicing arithmetic skills.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, using Vite as the build tool and development server.

**UI Component System**: Built with shadcn/ui components (Radix UI primitives) following a "New York" style variant. The component library provides accessible, customizable UI elements with consistent styling through Tailwind CSS and CSS variables.

**Design Philosophy**: 
- Clarity-first approach inspired by gamified learning platforms like Duolingo and Kahoot
- Typography system using Poppins (primary) and Space Mono (monospace for scores/timers) from Google Fonts
- Responsive layout with Tailwind's utility-first CSS
- Full viewport game screen with centered content (max-width container)
- Instant visual feedback for user interactions

**State Management**: 
- React Query (@tanstack/react-query) for server state management and API caching
- Local React state (useState, useRef) for game state, UI interactions, and timer management
- Custom hooks for reusable logic (use-mobile, use-toast)

**Routing**: Wouter for lightweight client-side routing

**Form Handling**: React Hook Form with Zod resolvers for type-safe form validation

### Backend Architecture

**Server Framework**: Express.js running on Node.js with TypeScript

**API Design**: RESTful API with JSON request/response format
- POST `/api/game/start` - Initialize new game session with selected difficulty
- POST `/api/game/answer` - Submit answer and receive validation results

**Game Logic**:
- Problem generation with configurable difficulty (easy/medium/hard)
- Answer validation with floating-point tolerance
- Score calculation with base points and streak bonuses
- Session-based game state tracking
- Timer management (60s easy, 45s medium, 30s hard)

**Development vs Production**:
- Development: Vite middleware integration with HMR support
- Production: Static file serving from pre-built dist directory
- Separate entry points (index-dev.ts vs index-prod.ts)

### Data Storage Solutions

**Current Implementation**: In-memory storage using Map data structures
- `sessions`: Map<string, GameSession> - Active game sessions
- `currentProblems`: Map<string, MathProblem> - Current problem per session

**Database Configuration**: 
- Drizzle ORM configured for PostgreSQL (via @neondatabase/serverless)
- Schema defined in `shared/schema.ts` using Zod for validation
- Migration system set up but using in-memory storage for current implementation
- Database URL expected via environment variable

**Data Models**:
- GameSession: Tracks difficulty, timing, score, streaks, answer counts
- MathProblem: Contains operands, operation type, correct answer, difficulty
- Session IDs generated using crypto.randomUUID()

### Authentication and Authorization

**Current State**: No authentication system implemented. The application is designed as a single-player game without user accounts or persistent user data.

**Session Management**: Game sessions are identified by UUID but not tied to authenticated users. Sessions exist only in memory for the duration of gameplay.

### External Dependencies

**UI Components & Styling**:
- Radix UI primitives (@radix-ui/react-*) for accessible component foundations
- Tailwind CSS with custom configuration for design system
- class-variance-authority and clsx for conditional styling
- lucide-react for icon components

**Development Tools**:
- TypeScript for type safety across frontend and backend
- Vite with custom plugins (@replit/vite-plugin-*) for development experience
- ESBuild for production bundling
- Drizzle Kit for database migrations

**Database**:
- Neon serverless PostgreSQL (@neondatabase/serverless)
- Drizzle ORM for type-safe database queries
- connect-pg-simple for potential session storage

**Data Management**:
- React Query for API state management and caching
- Zod for runtime schema validation and type inference
- drizzle-zod for integrating Drizzle with Zod schemas

**Utilities**:
- date-fns for date formatting and manipulation
- nanoid for generating unique identifiers
- embla-carousel-react for potential carousel components

**Third-Party Services**: None currently integrated. The application runs entirely as a self-contained web service.