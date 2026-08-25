# 🎟️ StagePass — High-Concurrency Ticket Booking System

A robust, full-stack real-time ticket booking platform designed for stadium concerts, IMAX cinema screenings, and high-demand live events.

StagePass provides interactive seat selection, concurrency-safe seat locking, dynamic TTL seat holds, automated waitlist allocation, QR-based ticket verification, transactional email notifications, and role-based access control.

---

## Live Demo

### 🌐 [**Open StagePass — Live Demo**](https://ticket-booking-bpip.onrender.com/)

> 💡 Explore the live StagePass ticket booking platform, including event discovery, interactive seat selection, booking workflows, and other platform features.

**Deployed with Render • PostgreSQL hosted on Neon • Prisma ORM**


---

## 🌟 Key Features

### 🏟️ Interactive Seating Maps

- Curved SVG-based interactive seat layouts
- Multiple seating tiers:
  - VIP
  - Premium
  - Standard
  - Accessible / wheelchair seats
- Pan and zoom support
- Real-time seat availability
- Multi-seat selection

### ⚡ High-Concurrency Booking Engine

- Prevents double booking during high-demand events
- Mutex-protected seat locking
- Optimistic concurrency control using seat versioning
- Atomic seat state transitions
- Conflict handling for simultaneous booking attempts

### ⏳ Dynamic Seat Holds

- Seats are temporarily held while customers complete checkout
- Configurable hold duration using environment variables
- Automatic release of abandoned holds
- Background sweeper for expired seat holds

### 📋 Priority Waitlist

- FIFO-based waitlist management
- Automatic seat allocation when seats become available
- Time-limited waitlist claim offers
- Automatic handling of expired offers

### 📱 Digital QR Tickets

- QR code generation after successful booking
- Cryptographic ticket signatures
- QR ticket verification
- Camera-based QR scanning
- Manual ticket verification
- Duplicate check-in prevention

### ✉️ Email & Notifications

- Transactional email support
- Dynamic HTML email templates
- Variable interpolation such as:
  - `{{customer_name}}`
  - `{{event_title}}`
  - `{{seat_labels}}`
  - `{{total_amount}}`
- In-app notification center
- Email inbox viewer

### 👥 Role-Based Access Control

The platform supports multiple personas:

- **Customer** — Browse events, select seats and purchase tickets
- **Organiser** — Create events and manage ticket sales
- **Gate Staff** — Verify tickets and manage check-ins
- **Admin** — Manage system configuration and monitor the platform

### 🧪 Concurrency Stress Simulator

Includes an interactive concurrency testing interface that can simulate multiple users attempting to reserve the same high-demand seats simultaneously.

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Motion |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma ORM v6.19 |
| Authentication | Role-based authentication |
| QR Tickets | `qrcode` + cryptographic signatures |
| Concurrency | Mutex locking + optimistic concurrency control |
| Email | SMTP |
| Package Manager | npm |
| Deployment | Vercel |

---

## 🏗️ System Architecture

```text
┌───────────────────────────────┐
│        React Frontend         │
│   Vite + TypeScript + UI      │
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│       Express Backend         │
│      REST API + Services      │
└───────────────┬───────────────┘
                │
        ┌───────┴────────┐
        ▼                ▼
┌───────────────┐  ┌───────────────┐
│   PostgreSQL  │  │ Prisma ORM    │
│   Database    │  │ v6.19         │
└───────────────┘  └───────────────┘

Additional Services:
• Seat Hold Manager
• Waitlist Manager
• QR Ticket Service
• Email Service
• Notification Service
• Concurrency Engine