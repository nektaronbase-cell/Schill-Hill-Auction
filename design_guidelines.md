# KOTS (King of the Schill) Design Guidelines

## Design Approach

**Reference-Based Strategy**: Drawing inspiration from Twitch (live streaming), Farcaster/crypto platforms (bidding/web3 energy), and StockX (competitive marketplace dynamics). This platform demands high-energy, competitive aesthetics that create urgency and excitement around the live auction experience.

**Core Principle**: Create a visually electric, sports-broadcast-meets-auction-house experience that makes bidding and watching feel like a live competitive event.

---

## Typography System

**Primary Font**: Inter or Manrope (Google Fonts) - clean, modern sans-serif for UI elements
**Display Font**: Space Grotesk or Clash Display - bold, attention-grabbing for headers and bid amounts

**Hierarchy**:
- Live stream title/Current King name: 2xl to 4xl, bold (700-800 weight)
- Bid amounts/Timer: 3xl to 5xl, extra bold (800-900 weight) - numbers demand prominence
- CTA buttons: lg to xl, semibold (600 weight)
- Secondary info/Queue: sm to base, medium (500 weight)
- Body text: base, regular (400 weight)

---

## Layout System

**Spacing Primitives**: Tailwind units of 2, 4, 6, and 8 for consistent rhythm
- Micro spacing (gaps, padding): 2-4
- Component spacing: 4-6
- Section spacing: 6-8

**Grid Strategy**: Asymmetric split-screen layout prioritizing the live feed while maintaining bidding accessibility

---

## Component Architecture

### Main Application Layout (Logged In View)

**Primary Grid** (Desktop):
- Left Column (60-65% width): Live video player + Current King info
- Right Column (35-40% width): Bidding interface, timer, queue

**Live Feed Section**:
- Full-width video player (16:9 aspect ratio)
- Overlay UI: Current King name, countdown timer (fixed top-right corner)
- King's promotion content display below video (text, images, links)
- Minimum height: 60vh on desktop, adapts to content

**Bidding Interface** (Right sidebar/Below video on mobile):
- Prominent timer display with progress ring visualization
- Current highest bid amount (large, bold typography)
- Bid input field with preset increment buttons (+$5, +$10, +$25, +$50)
- Primary CTA: "Claim the Throne" button (large, prominent)
- Secondary action: "Lock Future Slot" button
- Real-time bid activity feed showing recent bids

**Queue/Schedule Panel**:
- Upcoming time blocks displayed as cards
- Each card shows: Time slot, owner name/avatar, duration, locked status
- Scrollable list with 4-6 visible items

**Leaderboard Section** (Collapsible or tabbed):
- Top Kings ranking by total airtime/spending
- Stats display: Time held, amount spent, content promoted
- Avatar + username + metrics in compact cards

### Landing Page

**Hero Section** (Full viewport height):
- Dynamic video background showing platform in action (silent autoplay loop)
- Centered overlay with glassmorphism effect
- Headline: "Become the King of the Schill" (4xl-6xl, bold)
- Subheadline: Platform pitch (lg-xl)
- Dual CTAs: "Start Bidding" (primary), "Watch Live" (secondary with blurred background)
- Live stats ticker: Current bid, Kings crowned today, total airtime sold

**Images**: Hero uses video background or animated screenshot mockup. Feature sections use product screenshots and iconography.

**How It Works** (3-column grid on desktop):
- Step cards with numbered badges
- Icon + Title + Description format
- Visual flow indicators connecting steps

**Pricing/Time Blocks** (2-column comparison):
- Base bidding vs. Locked time blocks
- Feature comparison table
- Pricing tiers for bulk time purchases

**Live Preview Section**:
- Embed actual live feed or recent highlight
- Surrounding context: Recent Kings, bid amounts, trending content

**Social Proof**:
- Featured Kings showcase (masonry grid or carousel)
- Testimonial cards with avatar + quote
- Platform statistics (total bids, airtime sold, active users)

**Footer**:
- Newsletter signup for bid alerts
- Quick links: How to Bid, Rules, Support
- Social media links
- Trust indicators: Payment security, terms

---

## Component Specifications

### Buttons
- Primary: Large (px-8 py-4), rounded-lg, bold text
- Secondary: Medium (px-6 py-3), rounded-lg, semibold
- Bid increment: Small (px-4 py-2), rounded-md, grid layout

### Cards
- Rounded-xl corners
- Subtle border treatment
- Padding: p-6 for content cards
- Shadow elevation for hierarchy

### Timer Display
- Circular progress indicator
- Large numeric countdown (3xl-4xl)
- Color-coded urgency states (via Replit Button variants)

### Video Player
- Aspect ratio 16:9 maintained
- Custom controls overlay
- Full-screen capability
- Rounded corners: rounded-xl

### Input Fields
- Consistent height: h-12 to h-14
- Rounded-lg corners
- Clear focus states
- Inline validation feedback

---

## Icons

**Library**: Heroicons (via CDN)
- Crown icon: King status, leaderboard
- Clock: Timer, scheduling
- Currency: Bid amounts, payments
- Video: Live streaming indicators
- Users: Queue, leaderboard
- Lock: Secured time slots

---

## Responsive Behavior

**Desktop (lg+)**: Split-screen with live feed left, bidding right
**Tablet (md)**: Stacked layout, video full-width, bidding below
**Mobile**: Single column, video top (40-50vh), bidding interface immediately below, queue/leaderboard in tabs

---

## Animation Strategy

**Minimal, High-Impact Only**:
- Timer countdown pulse at <10 seconds remaining
- Bid submission success micro-interaction
- New bid notification slide-in
- Crown icon celebratory bounce on King change
- Smooth transitions between queue items

**No** parallax, scroll animations, or decorative motion—focus on functional feedback.

---

This platform thrives on competitive energy and real-time action. Every design decision should amplify urgency, excitement, and the thrill of claiming the throne.