**# 🎟️ StagePass — High-Concurrency Ticket Booking System**

A robust, full-stack real-time ticket booking platform designed for stadium concerts, IMAX cinema screenings, and high-demand live events. Built with **\*\*React 18\*\***, **\*\*TypeScript\*\***, **\*\*Express\*\***, and a relational **\*\*PostgreSQL + Prisma ORM\*\*** architecture, StagePass provides zero-race-condition seat selection, dynamic TTL seat-hold locks, automated waitlist reallocation, cryptographic QR gate check-ins, and customizable transactional email templates.

**---**

**## 🌟 Key Features**

\- **\*\*🏟️ Interactive Curved SVG Seating Maps\*\***: Visual interactive seat layout supporting multiple tiers (VIP, Premium, Standard, Accessible wheelchair slots) with dynamic pan, zoom, real-time availability statuses, and multi-seat selection.

\- **\*\*⚡ Zero-Race-Condition Concurrency Engine\*\***: Mutex-protected atomic seat locking and optimistic concurrency control (\`version\` check) to guarantee double-booking prevention during flash sales and traffic spikes.

\- **\*\*⏳ Dynamic TTL Seat Holds & Auto-Sweeper\*\***: Automatically locks seats for a configurable window (e.g. 10 minutes) while customers complete checkout. A lightweight background sweeper cleans up abandoned holds in real-time.

\- **\*\*📋 Priority Waitlist State Machine\*\***: If a category sells out, users can join a priority FIFO waitlist. When any held seat expires or a booking is cancelled, the system automatically reserves the seat and sends a time-limited claim token (5-minute window) to the next waitlisted customer.

\- **\*\*📱 Digital QR Ticket & Gate Scanner\*\***: Instant cryptographic QR code generation upon payment. Gate staff can scan tickets with live camera feeds or manual entry with duplicate check-in prevention.

\- **\*\*✉️ Transactional Email & In-App Notification System\*\***: Dynamic HTML email template editor with live variable interpolation (\`{{customer\_name}}\`, \`{{event\_title}}\`, \`{{seat\_labels}}\`, \`{{total\_amount}}\`, etc.) and a dedicated in-app notification center and email viewer.

\- **\*\*👥 Role-Based Personas (RBAC)\*\***: Switch seamlessly between **\*\*Customer\*\***, **\*\*Organiser\*\*** (event creation, analytics, attendee exports), **\*\*Gate Staff\*\*** (high-speed QR verification scanner), and **\*\*Admin\*\*** (system configuration, email templates, database controls).

\- **\*\*🧪 Concurrency Stress Simulator\*\***: Built-in interactive stress tester allowing administrators to simulate 50+ concurrent users attempting to lock and book the exact same high-demand seats simultaneously.

**---**

**## 🛠️ Tech Stack**

\| Layer | Technology |

\|---|---|

\| **\*\*Frontend\*\*** | React 18, Vite, TypeScript, Tailwind CSS, Lucide Icons, Motion |

\| **\*\*Backend API\*\*** | Node.js, Express, TypeScript (\`tsx\` / \`esbuild\`) |

\| **\*\*Database & ORM\*\*** | PostgreSQL, Prisma ORM (v6.19), resilient in-memory fallback for local/demo use |

\| **\*\*Security & Utilities\*\*** | Deterministic Cryptographic Signatures, \`qrcode\` library, optimistic concurrency locking |

**---**

**## 📋 Prerequisites**

\- **\*\*Node.js\*\***: v18.0.0 or later

\- **\*\*npm\*\***: v9.0.0 or later

\- **\*\*PostgreSQL Database\*\*** *\*(Optional)\**: A local PostgreSQL instance, Cloud SQL, Neon, Supabase, or RDS instance. If PostgreSQL is unavailable or its schema is incompatible, the server automatically uses an in-memory fallback so the demo can still run.

**---**

**## ⚙️ Environment Configuration**

1\. Copy the \`.env.example\` template into \`.env\`:

   \`\`\`bash

   cp .env.example .env

   \`\`\`

2\. Configure the required environment variables:

   \`\`\`env

   # PostgreSQL Connection URL

   DATABASE\_URL="postgresql://postgres\:postgres\@localhost:5432/ticket\_booking?schema=public"

   # Server Port & Mode

   PORT=3000


   APP\_URL="[http://localhost:3000](http://localhost:3000)"

   # Concurrency & Hold Durations (in seconds)

   SEAT\_HOLD\_TTL\_SECONDS=600

   WAITLIST\_OFFER\_TTL\_SECONDS=300

   # Security Salt for QR Code signatures
   QR\_SIGNING\_SECRET="TICKET\_SYSTEM\_SECURE\_SALT\_2026\_PRODUCTION\_KEY"

   \`\`\`

**---**

**## 🚀 Step-by-Step Setup & Migration Commands**

Follow these steps to initialize the database schema, run migrations, seed initial venues/events, and launch the server:

**### Step 1: Install Dependencies**

\`\`\`bash

npm install

\`\`\`

**### Step 2: Generate Prisma Client**

Generate the TypeScript client bindings from \`prisma/schema.prisma\`:

\`\`\`bash

npm run prisma\:generate

\`\`\`

**### Step 3: Run Database Migrations**

Apply the initial SQL migration to create all relational tables, constraints, foreign keys, and indexes:

\`\`\`bash

npm run prisma\:migrate

\`\`\`

**### Step 4: Seed Database**

Populate venues, sample concert & movie events, seat maps, default email templates, system settings, and test users:

\`\`\`bash

npm run prisma\:seed

\`\`\`

**### Step 5: Start the Development Server**

Launch the full-stack server with Vite middleware:

\`\`\`bash

npm run dev

\`\`\`

The application will be accessible at: **\*\*\`**[**http://localhost:3000**](http://localhost:3000)**\`\*\***

The server reads its port from `PORT` in `.env` and defaults to `3000`. PostgreSQL is recommended for persistent data, but the demo automatically seeds an in-memory fallback when PostgreSQL is unavailable or its schema is incompatible.

**---**

**## 📦 Production Build & Deployment**

To compile and bundle both the React frontend and Express backend for production:

\`\`\`bash

\# Build frontend to dist/ and bundle server to dist/server.cjs

npm run build

\# Start the compiled production server

npm start

\`\`\`

**---**

**## 📜 NPM Scripts Reference**

\| Command | Description |

\|---|---|

\| \`npm run dev\` | Starts Express backend and Vite frontend dev server using the configured `PORT` |

\| \`npm run build\` | Compiles the React SPA and bundles the backend server into \`dist/server.cjs\` |

\| \`npm start\` | Launches the compiled production server (\`node dist/server.cjs\`) |

\| \`npm run prisma\:generate\` | Generates the official Prisma Client for type-safe database queries |

\| \`npm run prisma\:migrate\` | Runs SQL migration scripts against the PostgreSQL database |

\| \`npm run prisma\:seed\` | Seeds the database with venues, events, seat layouts, and test users |

\| \`npm run lint\` | Runs TypeScript type checking across the entire codebase (\`tsc --noEmit\`) |

**---**

**## 🎭 Default Test Personas**

You can switch between personas directly in the UI header:

\| Role | Name | Email | Permissions |

\|---|---|---|---|

\| **\*\*Customer\*\*** | Divyanshi Sharma | \`1501divyanshi\@gmail.com\` | Browse events, hold & book seats, join waitlists, view tickets & QR codes |

\| **\*\*Organiser\*\*** | Live Nation India | \`organizer\@livenation.in\` | Create/edit events, view ticket sales analytics, export attendee rosters |

\| **\*\*Gate Staff\*\*** | Raj Malhotra | \`raj.malhotra\@stadiumsecurity.in\` | Scan & verify attendee QR codes, view live check-in counters |

\| **\*\*Admin\*\*** | System Administrator | \`admin\@stagepass.internal\` | Manage email templates, configure hold TTLs, trigger concurrency simulations |

**---**

**## 🔒 Concurrency & Double-Booking Protection**

1\. **\*\*Mutex Lock Serialization\*\***: Seat hold requests for the same event are queued through an in-memory transactional lock queue (\`withSeatLocks\`) to guarantee sequential execution under extreme concurrency.

2\. **\*\*Optimistic Concurrency Check\*\***: Every seat record contains a monotonic \`version\` integer. When a seat status transitions from \`available\` to \`held\` or \`booked\`, the database verifies that \`version = current\_version\` before incrementing.

3\. **\*\*Atomic State Transitions\*\***: If two users submit simultaneous hold requests for the exact same seat within the same millisecond, the first request succeeds while the second fails gracefully with an explicit conflict error and real-time UI notification.

**---**

**## 🔍 Troubleshooting**

\- **\*\*Database Connection Error (\`ECONNREFUSED\`)\*\***: Ensure your PostgreSQL service is running or check the \`DATABASE\_URL\` in \`.env\`.

\- **\*\*Prisma Client Missing\*\***: Run \`npm run prisma\:generate\` to regenerate the Prisma client artifacts.

\- **\*\*Port Conflict (Port 3000 in use)\*\***: Ensure no orphaned processes are listening on port 3000 (\`lsof -i :3000\` or \`kill $(lsof -t -i:3000)\`).

\- **\*\*Resetting Database\*\***: Run \`npm run prisma\:seed\` to repopulate all initial event listings, seat maps, and default email templates. my readme file