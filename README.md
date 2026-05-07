# Stepwise React Weaver

A multi-step sample shipping workflow app built for managing grain/barley sample logistics between farms, elevators, and labs in Lithuania.

## Overview

The app guides users through a 6-step wizard to register, label, and ship agricultural samples to their destinations.

**Shipping scenarios supported:**
- Farm → Viking Malt (VM)
- Farm → Biliūnai Elevator
- Elevator → Viking Malt (VM)
- Elevator → Biliūnai Elevator
- Elevator → Office
- Office → Viking Malt (VM)
- Manual mode (when no contract exists in the DB)

## Tech Stack

- **React 18** + **TypeScript**
- **Vite** (build tool)
- **Tailwind CSS** + **shadcn/ui** (Radix UI primitives)
- **React Router v6**
- **TanStack Query v5**
- **React Hook Form** + **Zod**
- **Vitest** + **Playwright** (testing)

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Run unit tests
npm test

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── steps/        # Step1–Step6 wizard components
│   ├── modals/       # Auth token, courier, email modals
│   └── ui/           # shadcn/ui base components
├── context/          # App-wide state (AppContext)
├── hooks/            # Custom React hooks
├── pages/            # Route-level pages
├── services/         # API calls
├── types/            # TypeScript type definitions
└── utils/            # Helper functions
```

## Workflow Steps

1. **Scenario Selection** — choose shipping route and enter API auth token
2. **Data Entry** — select supplier/elevator and annex, set sample details
3. **Stickers** — generate and print sample labels
4. **Shipment** — fill courier pickup/delivery details
5. **Email** — send notification emails to relevant parties
6. **Success** — confirmation and summary
