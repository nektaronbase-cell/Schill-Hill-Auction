# KOTS (King of the Schill) - Platform Overview

## Overview

KOTS (King of the Schill) is a live auction platform where users bid for time slots to control a live video feed and promote their content. It's designed as a competitive, real-time experience combining elements of live streaming, auction mechanics, and promotional opportunities.

**Core Concept**: Users place bids to become the "King" and gain control of a live feed for a specified duration. The highest bidder claims the throne, displays their promotional content, and maintains their position until their time expires or they're outbid.

**Key Features**:
- Real-time bidding system with live queue management
- Time slot allocation based on bid amounts
- Live video player with king status overlay
- Content promotion system for active kings
- Leaderboard tracking total spending and airtime
- WebSocket-based live updates for all arena activities

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework**: React with TypeScript, utilizing Vite as the build tool

**Routing**: Wouter for client-side routing with two main pages:
- Landing page (`/`) - Marketing and entry point
- Arena page (`/arena`) - Main application interface

**UI Component Strategy**: 
- Shadcn/ui components (Radix UI primitives) for consistent, accessible interface elements
- Custom component library focused on auction/streaming UX (BidInput, CountdownTimer, VideoPlayer, QueueDisplay, etc.)
- TailwindCSS for styling with custom design tokens defined in CSS variables
- Theme system supporting light/dark modes via ThemeProvider

**State Management**:
- TanStack Query (React Query) for server state management and caching
- Local component state for UI interactions
- WebSocket connection for real-time bidding updates

**Design System**:
- Typography: Inter/Manrope for UI, Space Grotesk for display elements
- Color system: HSL-based with CSS custom properties for theme flexibility
- Spacing primitives: Tailwind units (2, 4, 6, 8) for consistent rhythm
- Inspired by Twitch (streaming), Farcaster/crypto platforms (bidding energy), and StockX (competitive marketplace)

**Layout Pattern**:
- Desktop: Asymmetric split-screen (60-65% video player, 35-40% bidding sidebar)
- Mobile: Stacked layout with video player on top, bidding interface below

### Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js

**Server Structure**:
- Monolithic Express server handling both API routes and static file serving
- HTTP server wrapped with WebSocket server for real-time communication
- Development mode uses Vite middleware for HMR
- Production mode serves pre-built static assets

**API Design**:
- RESTful endpoints for primary CRUD operations
- WebSocket connections for real-time arena updates (timer ticks, new bids, state changes)
- Storage abstraction layer (`IStorage` interface) for database operations

**WebSocket Architecture**:
- Broadcast-based messaging to all connected clients
- Event types: `timer_tick`, `new_bid`, `arena_update`, `slot_complete`
- Arena state management with server-side timer for time slot countdowns
- Automatic queue progression when time slots complete

**Real-time Arena Logic**:
- Server maintains active time slot state with countdown timer
- Interval-based timer broadcasts remaining time to all clients
- Automatic slot completion and queue progression
- Bid validation ensures amounts exceed current highest bid

### Data Storage

**ORM**: Drizzle ORM with PostgreSQL dialect

**Database Schema**:
- `users`: User profiles with username, display name, avatar, total airtime, and spending stats
- `bids`: Individual bid records linked to users with amount, timestamp, and status
- `timeSlots`: Allocated time slots with user ownership, duration, bid amount, position in queue, and lock status
- `kingContent`: Promotional content associated with time slots (images, links, text)

**Schema Design Principles**:
- UUID primary keys generated via `gen_random_uuid()`
- Foreign key relationships between users and their bids/time slots
- Status fields for tracking bid and time slot lifecycle
- Position field for queue ordering
- Lock mechanism to prevent slot modifications during active periods

**Database Connection**:
- Connection pooling via `pg` library
- Environment-based DATABASE_URL configuration
- Schema migrations managed through Drizzle Kit

### External Dependencies

**UI Components & Styling**:
- Radix UI primitives for accessible component foundation
- TailwindCSS with PostCSS for utility-first styling
- Class Variance Authority (CVA) for component variant management
- Lucide React for icon system

**Data Fetching & Real-time**:
- TanStack React Query for server state synchronization
- WebSocket (ws library) for bidirectional real-time communication
- Custom `useArenaSocket` hook for WebSocket lifecycle management

**Form Handling**:
- React Hook Form for form state management
- Zod for schema validation
- @hookform/resolvers for integrating Zod with React Hook Form
- drizzle-zod for generating Zod schemas from database schema

**Development Tools**:
- Vite for development server and build process
- tsx for TypeScript execution in development
- esbuild for production server bundling
- Replit-specific plugins for development environment integration

**Build Strategy**:
- Client: Vite builds React app to `dist/public`
- Server: esbuild bundles server code to single `dist/index.cjs` file
- Allowlist approach for bundling specific dependencies to reduce cold start times
- Separate build processes orchestrated through custom build script

**Database Tooling**:
- Drizzle Kit for schema management and migrations
- PostgreSQL as primary database (required for deployment)
- connect-pg-simple for session management (referenced but may not be fully implemented)

**Session Management**:
- express-session referenced in dependencies (authentication may be planned but not fully implemented in current codebase)