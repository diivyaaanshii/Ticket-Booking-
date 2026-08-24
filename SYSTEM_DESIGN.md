# 🏛️ System Design & Architecture Document
## StagePass — High-Concurrency Real-Time Ticket Booking Engine

---

## 1. Executive Summary & Problem Statement

High-demand ticket booking systems (such as those handling stadium concerts, world cup matches, or blockbuster movie releases) face extreme traffic spikes known as **flash sales**. During these events:
1. Tens of thousands of concurrent users attempt to select and book the same small set of premium seats within milliseconds.
2. Users abandon checkout flows halfway through, requiring temporary holds that automatically expire without manual intervention.
3. Sold-out tiers must efficiently transition to a priority waitlist, and whenever seats are freed, they must be offered to the next waitlisted user with a strict reservation window before escalating.
4. Tickets must be counterfeit-resistant, tamper-proof, and quickly verifiable at physical entry gates with duplicate check-in prevention.

StagePass solves these challenges through a hybrid architecture combining **Optimistic Concurrency Control (OCC)**, **Mutex-based Transactional Queues**, **Time-To-Live (TTL) Seat Locks**, **Background Sweepers**, and **Cryptographic QR Token Signing**.

---

## 2. High-Level System Architecture

```
                               ┌──────────────────────────────────────────────┐
                               │           Client Layer (React 18 SPA)        │
                               │  - Interactive Curved SVG Seating Engine    │
                               │  - Optimistic Seat Selection & Timer        │
                               │  - QR Scanner (WebRTC Camera / Manual)       │
                               │  - Role Portals (Customer/Organiser/Admin)   │
                               └──────────────────────┬───────────────────────┘
                                                      │ HTTP / REST / SSE
                                                      ▼
                               ┌──────────────────────────────────────────────┐
                               │        API Gateway & Controller Layer        │
                               │               (Node.js / Express)            │
                               │  - Request Validation & Auth Headers         │
                               │  - Rate Limiting & Error Normalization       │
                               └──────────────────────┬───────────────────────┘
                                                      │
                       ┌──────────────────────────────┴──────────────────────────────┐
                       ▼                                                             ▼
        ┌─────────────────────────────┐                               ┌─────────────────────────────┐
        │     Concurrency Engine      │                               │    Background Sweeper Engine│
        │  - Distributed / Local Mutex│                               │  - Hold TTL Expiry Sweeper  │
        │  - Lock Key: `evt_${id}`    │                               │  - Waitlist Window Sweeper  │
        │  - Double-Booking Guard     │                               │  - Frequency: 1000ms Loop   │
        └──────────────┬──────────────┘                               └──────────────┬──────────────┘
                       │                                                             │
                       ▼                                                             ▼
        ┌───────────────────────────────────────────────────────────────────────────────────────────┐
        │                        Relational Persistence Engine (PostgreSQL + Prisma)                │
        │  - Tables: users, venues, events, seats, bookings, waitlist_entries, email_templates...  │
        │  - Row-level Versioning (`version` column for Optimistic Concurrency Control)            │
        │  - Multi-Column Indexes: [event_id, status], [held_expires_at], [offer_expires_at]       │
        └───────────────────────────────────────────────────────────────────────────────────────────┘
                       │                                                             │
                       ▼                                                             ▼
        ┌─────────────────────────────┐                               ┌─────────────────────────────┐
        │   Security & QR Engine      │                               │ Notification & Mail Engine  │
        │  - HMAC-based SHA Signatures│                               │  - Dynamic Template Parser  │
        │  - Anti-Replay Token Guard  │                               │  - In-App Notification Hub │
        │  - One-Time Gate Check-In   │                               │  - SMTP Transactional Relays│
        └─────────────────────────────┘                               └─────────────────────────────┘
```

---

## 3. Database Schema & Data Models

The system is normalized around relational PostgreSQL tables governed by Prisma models:

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    USERS ||--o{ WAITLIST_ENTRIES : joins
    USERS ||--o{ APP_NOTIFICATIONS : receives
    VENUES ||--o{ EVENTS : hosts
    EVENTS ||--o{ SEATS : contains
    EVENTS ||--o{ BOOKINGS : has
    EVENTS ||--o{ WAITLIST_ENTRIES : queues
    BOOKINGS ||--o{ SEATS : reserves

    USERS {
        string id PK
        string name
        string email UK
        string role
        string phone
        string avatar
        datetime created_at
    }

    VENUES {
        string id PK
        string name
        string city
        string state
        string address
        string type
        int total_capacity
        json layout
    }

    EVENTS {
        string id PK
        string title
        string type
        string venue_id FK
        string date
        string time
        int hold_ttl_seconds
        int total_seats
        int available_seats_count
        int held_seats_count
        int booked_seats_count
        json category_pricing
        json waitlist_counts
    }

    SEATS {
        string id PK
        string event_id PK, FK
        string row
        int col
        string label
        string category_code
        float price
        string status "available | held | booked | offered"
        string held_by FK
        bigint held_expires_at
        string booked_by FK
        string booking_ref FK
        string offered_to FK
        bigint offer_expires_at
        int version "Optimistic Concurrency Lock Version"
    }

    BOOKINGS {
        string id PK
        string booking_ref UK
        string event_id FK
        string customer_id FK
        json seats
        float total_amount
        string status "confirmed | cancelled | attended"
        string qr_code_data_url
        string verification_token
        bigint checked_in_at
        string gate_scanned_by
    }

    WAITLIST_ENTRIES {
        string id PK
        string event_id FK
        string category_code
        string customer_id FK
        int position
        string status "waiting | offered | claimed | expired | cancelled"
        string offered_seat_id
        bigint offer_expires_at
        string claim_token UK
    }
```

---

## 4. Concurrency Control & Double-Booking Prevention

### 4.1 The Two-Phase Concurrency Strategy

When hundreds of requests hit `/api/seats/hold` at the exact same millisecond, the application guarantees consistency using a two-tier protection mechanism:

1. **Transactional Mutex Lock per Event (`withSeatLocks`)**:
   - Each event maintains an in-memory execution queue.
   - All seat status mutations for `eventId` execute sequentially, preventing interleaving reads and writes at the Node process layer.

2. **Optimistic Concurrency Check (`version` column)**:
   - Every seat has an integer `version` field starting at `1`.
   - To hold a seat, the SQL query validates that `status = 'available'` AND `version = expected_version`.
   - Upon successful update, `version` is incremented to `version + 1`.
   - If another transaction modified the seat in between, the query returns 0 rows updated, triggering an immediate transaction rollback and graceful `409 Conflict` error to the client.

```
Request A (Seat H-12, v=1) ──┐
                             ├─► [Event Mutex Queue] ──► Query: UPDATE seats SET status='held', version=2 
Request B (Seat H-12, v=1) ──┘                           WHERE id='H-12' AND status='available' AND version=1
                                                          ├─► Request A: 1 row affected (SUCCESS: Held for 10 min)
                                                          └─► Request B: 0 rows affected (FAILED: 409 Seat already held)
```

---

## 5. Seat & Waitlist State Machines

### 5.1 Seat State Machine

```
               ┌───────────────┐
               │   AVAILABLE   │◄─────────────────────────────┐
               └───────┬───────┘                              │
                       │ Hold Request (User initiates)        │ Hold Expired
                       ▼                                      │ (TTL Sweeper)
               ┌───────────────┐                              │
               │     HELD      ├──────────────────────────────┘
               └───────┬───────┘
                       │ Payment Confirmed
                       ▼
               ┌───────────────┐
               │    BOOKED     │
               └───────┬───────┘
                       │ Booking Cancelled by Customer / Admin
                       ▼
         ┌───────────────────────────┐
         │ Are there waitlist users? │
         └───────┬───────────┬───────┘
            Yes  │           │  No
                 ▼           ▼
        ┌─────────────┐  ┌─────────────┐
        │   OFFERED   │  │  AVAILABLE  │
        └──────┬──────┘  └─────────────┘
  Claimed within│     │ Offer Expired (5m)
  5m Window     │     ▼
        ┌───────┴─────┐  (Offer next in queue,
        │   BOOKED    │   or revert to AVAILABLE)
        └─────────────┘
```

### 5.2 Waitlist Allocation Algorithm

When a seat in category `C` transitions from `booked` or `held` to released:
1. The background sweeper queries `waitlist_entries` for `event_id` and `category_code = C` where `status = 'waiting'`, sorted by `position ASC`.
2. If an entry exists for Customer $U$:
   - The seat transitions to `status = 'offered'`, `offered_to = U.id`, `offer_expires_at = NOW() + 300_000ms`.
   - A unique cryptographic `claim_token` is generated.
   - The waitlist entry transitions to `status = 'offered'`.
   - An instant **Waitlist Offer Notification & Email** is dispatched with direct 1-click claim URL.
3. If the user clicks "Claim Seat" before `offer_expires_at`, they can proceed straight to checkout.
4. If `offer_expires_at` passes, the sweeper marks that waitlist entry as `expired` and automatically re-offers the seat to the next person in line.

---

## 6. Digital QR Verification & Gate Security

```
[Booking Confirmed] 
       │
       ▼
Generate Signature:
  sig = HMAC_SHA256(bookingRef + eventId + customerId + SECRET_SALT)
       │
       ▼
Embed into QR Payload:
  { ref: "BK-98421", event: "evt_1", customer: "usr_123", sig: "SIG-X98A-..." }
       │
       ▼
[Gate Staff Scans QR] ──► POST /api/bookings/verify-qr
                               │
                               ├─► 1. Verify cryptographic signature integrity
                               ├─► 2. Verify booking exists and status is 'confirmed'
                               ├─► 3. Check if already scanned (`checked_in_at != null`)
                               │        ├─► If scanned: Return 400 "ALREADY SCANNED at 19:42 by Gate 3"
                               │        └─► If valid: Set `checked_in_at = NOW()`, return 200 "VALID ENTRY"
```

---

## 7. Dynamic Email Template Subsystem

The application decouples email layout from server code by utilizing a template engine supporting customizable variables:

| Variable | Sample Value | Description |
|---|---|---|
| `{{customer_name}}` | Divyanshi Sharma | Full name of the attendee |
| `{{event_title}}` | Karan Aujla: "It Was All A Dream" | Event name |
| `{{venue_name}}` | D.Y. Patil Stadium | Venue location |
| `{{event_date}}` | 2026-08-25 | Date of the show |
| `{{event_time}}` | 07:00 PM | Start time |
| `{{seat_labels}}` | VIP-A1, VIP-A2 | Comma-separated list of seat numbers |
| `{{total_amount}}` | ₹9,440.00 | Total transaction cost including GST |
| `{{booking_ref}}` | STAGE-984021 | Unique alphanumeric reference |
| `{{claim_url}}` | `https://stagepass.io/claim?token=...` | Waitlist offer direct claim link |

---

## 8. Scalability & Production Readiness

To scale the system beyond a single node for multi-million concurrent ticket drop events:

1. **Distributed Lock Manager**: Replace the in-process event mutex with **Redis Redlock** (`SET seat_lock:{eventId}:{seatId} {userId} NX PX 600000`).
2. **Read-Replicas & Caching**: Cache static seating layouts and venue SVG geometries on Cloudflare CDN / Redis. Direct seat-availability reads through read-replicas.
3. **SSE / WebSocket Push**: Stream real-time seat status updates (`available` -> `held` -> `booked`) to connected clients using a Pub/Sub layer to minimize polling overhead.
4. **Database Connection Pooling**: Utilize **PgBouncer** or Prisma Accelerate to handle up to 10,000+ simultaneous connections during ticket drops.
