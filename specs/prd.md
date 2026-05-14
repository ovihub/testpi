# Product Requirements Document

## Problem
Casual users and developers often need a lightweight demo game to fill boredom gaps or showcase stack skills.

## Proposed Solution
Create a minimal tic-tac-toe style web app using Next.js App Router with:
- Simple grid-based game (3x3 or 4x4)
- Local two-player mode
- Optional random-move AI
- Persistence of the last 5 games

## Acceptance Criteria
- The app runs without crashes
- Move validation works correctly
- Completed games are logged/persisted
- Testers can finish a match in under 2 minutes
- Built with Next.js App Router
- Uses ultra-simple schema (Game, Moves entities)
- No external authentication or APIs required
- Responsive design for quick deployment

## Technical Notes
- Stack: Next.js App Router (mandatory)
- Data: Drizzle ORM with minimal schema
- Styling: Tailwind CSS + shadcn/ui + Base UI primitives
- State: Primarily server components with minimal client state where needed
- Authentication: None required (out of scope)
- Deployment: Designed for quick deployment
- Persistence: Last 5 games stored locally (could use database or localStorage)

## Out of Scope
- Online matchmaking
- Advanced AI (beyond random moves)
- User accounts/authentication
- Leaderboards
- Monetization features
- Heavy UI polish beyond basic responsiveness
- Complex game variants
- Spectator modes or replay functionality