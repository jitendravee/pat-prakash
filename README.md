# Satlok Ashram — Path Prakash Seva Platform

A devotional Path Prakash Seva slot-tracking, arrival check-in, and hierarchical analytics platform inspired by `jagatgururampalji.org` and `satlokashram.org`.

## Features
- **Public Devotional Landing Page (`/`)**: Bilingual English / Hindi toggle (`EN | हिंदी`), live synchronized Path Prakash event overview, and Satlok Ashram directory across states.
- **4-Tier Role Hierarchy & Cascading Password Management**:
  1. `SUPER_ADMIN`: Full access across all states, ashrams, events, analytics, and user roles.
  2. `STATE_ADMIN`: Manages ashrams, ashram admins, and operators within their assigned state; state-wide analytics and exports.
  3. `ASHRAM_ADMIN`: Manages operators within their assigned ashram; ashram analytics, CSV export, and printable slot roster.
  4. `OPERATOR`: Fast slot registration, phone-based returning-devotee auto-fill, arrival/completion check-ins for their ashram.
- **Synchronized 30-Minute Sequential Slots & Repeat Seva Recognition**:
  - Centrally started Path Prakash events across all ashrams with deterministic 30-minute slots.
  - Phone-number lookup automatically detects returning devotees and highlights `2nd Seva`, `3rd Seva`, etc. with a distinct Royal Purple + Gold badge.

## Tech Stack
- **Frontend & API**: Next.js 15 (App Router, TypeScript), Tailwind CSS v4, Recharts, Lucide Icons
- **Database & ORM**: Prisma 6 + SQLite (`prisma/dev.db`) — switchable to PostgreSQL / Supabase / Neon by updating `provider = "postgresql"` in `prisma/schema.prisma` and `DATABASE_URL` in `.env`
- **Auth**: `bcryptjs` password hashing + `jose` HS256 HTTP-only JWT sessions with instant DB revocation check

## Quick Start
```bash
npm install
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (Staff Portal at `/login`).

## Demo Accounts (Password: `Seva@123`)
- **Super Admin**: `superadmin`
- **State Admins**: `mh_admin` (Maharashtra), `hr_admin` (Haryana), `rj_admin` (Rajasthan)
- **Ashram Admins**: `pune_admin`, `dhawalpuri_admin`, `mumbai_admin`, `dhanana_admin`, `barwala_admin`, `sojat_admin`
- **Operators**: `pune_op1`, `pune_op2`, `pune_op3`, `mumbai_op1`, `dhawalpuri_op1`, `dhanana_op1`, `barwala_op1`, `sojat_op1`

## Customizing Official Logos & Banners
To replace the generated devotional illustrations with official banners or trust logos from `jagatgururampalji.org` or `satlokashram.org`, place your `.png` / `.webp` files in `public/images/`:
- `public/images/hero-satlok-ashram.png` — Hero banner background
- `public/images/path-prakash-granth.png` — Path Prakash section artwork
- Optional custom logo: add `public/images/logo.png` and render it inside `src/components/BrandEmblem.tsx`.
