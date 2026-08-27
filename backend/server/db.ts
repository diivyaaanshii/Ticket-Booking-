import {
  AppNotification,
  Booking,
  DateOption,
  EmailNotification,
  EventListing,
  Seat,
  SeatCategory,
  SeatCategoryCode,
  SystemConfig,
  User,
  Venue,
  WaitlistEntry
} from '../../frontend/src/types.js';
import { prisma } from './prisma.js';
import { generateTicketQRCode, generateVerificationSignature } from './qr.js';
import { renderEmail } from './templates.js';

// Configuration
export const systemConfig: SystemConfig = {
  defaultHoldTtlSeconds: 600, // 10 minutes (user-configurable)
  waitlistOfferWindowSeconds: 300, // 5 minutes
  enableSimulatedDelay: false,
  simulatedNetworkLatencyMs: 50,
  autoExpireIntervalMs: 1000
};

// Available Seat Categories
export const SEAT_CATEGORIES: Record<SeatCategoryCode, SeatCategory> = {
  VIP: {
    code: 'VIP',
    name: 'VIP Front / Box',
    color: '#eab308', // amber-500
    badgeColor: 'bg-amber-500/15 text-amber-600 border-amber-400/30',
    description: 'Prime central viewing angle, extra legroom & luxury leather seating',
    priceMultiplier: 1.6
  },
  PREMIUM: {
    code: 'PREMIUM',
    name: 'Premium Center',
    color: '#8b5cf6', // violet-500
    badgeColor: 'bg-violet-500/15 text-violet-600 border-violet-400/30',
    description: 'Optimal acoustic zone and elevated eye-level sightline',
    priceMultiplier: 1.25
  },
  STANDARD: {
    code: 'STANDARD',
    name: 'Standard Tier',
    color: '#0ea5e9', // sky-500
    badgeColor: 'bg-sky-500/15 text-sky-600 border-sky-400/30',
    description: 'Comfortable seating with great stage/screen visibility',
    priceMultiplier: 1.0
  },
  ACCESSIBLE: {
    code: 'ACCESSIBLE',
    name: 'Accessible & Companion',
    color: '#10b981', // emerald-500
    badgeColor: 'bg-emerald-500/15 text-emerald-600 border-emerald-400/30',
    description: 'Step-free ramp access with companion seating space',
    priceMultiplier: 1.0
  }
};

// Seed Users for Prisma
export const initialUsers: User[] = [
  {
    id: 'cust_1',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@example.com',
    role: 'customer',
    phone: '+91 98201 23456',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'cust_2',
    name: 'Pooja Patel',
    email: 'pooja.patel@example.com',
    role: 'customer',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'cust_3',
    name: 'Rohan Verma',
    email: 'rohan.verma@example.com',
    role: 'customer',
    phone: '+91 99100 88776',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'org_1',
    name: 'Ananya Deshmukh (Show Producer)',
    email: 'ananya@indialive-events.in',
    role: 'organiser',
    phone: '+91 98111 22334',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80'
  },
  {
    id: 'admin_1',
    name: 'System Administrator',
    email: 'admin@boxoffice.in',
    role: 'admin',
    phone: '+91 99999 00000',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
  }
];

// Seed Venues across Indian States
export const initialVenues: Venue[] = [
  {
    id: 'venue_pvr_mumbai',
    name: 'PVR INOX Superplex (IMAX Laser & LUXE)',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'Phoenix Palladium, Senapati Bapat Marg, Lower Parel, Mumbai - 400013',
    type: 'cinema',
    totalCapacity: 96,
    layout: {
      rows: 8,
      cols: 12,
      aisles: [3, 9],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'PREMIUM',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'STANDARD',
        G: 'STANDARD',
        H: 'STANDARD'
      }
    }
  },
  {
    id: 'venue_pvr_delhi',
    name: "PVR Director's Cut & IMAX 3D",
    city: 'New Delhi',
    state: 'Delhi NCR',
    address: 'Ambience Mall, Nelson Mandela Marg, Vasant Kunj, New Delhi - 110070',
    type: 'cinema',
    totalCapacity: 96,
    layout: {
      rows: 8,
      cols: 12,
      aisles: [3, 9],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'PREMIUM',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'STANDARD',
        G: 'STANDARD',
        H: 'STANDARD'
      }
    }
  },
  {
    id: 'venue_inox_bengaluru',
    name: 'INOX Megaplex & ScreenX',
    city: 'Bengaluru',
    state: 'Karnataka',
    address: 'Forum Shantiniketan Mall, Whitefield, Bengaluru - 560067',
    type: 'cinema',
    totalCapacity: 96,
    layout: {
      rows: 8,
      cols: 12,
      aisles: [3, 9],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'PREMIUM',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'STANDARD',
        G: 'STANDARD',
        H: 'STANDARD'
      }
    }
  },
  {
    id: 'venue_prasads_hyderabad',
    name: 'Prasads Multiplex & Large Screen',
    city: 'Hyderabad',
    state: 'Telangana',
    address: 'Necklace Road, Hussain Sagar, Hyderabad - 500063',
    type: 'cinema',
    totalCapacity: 96,
    layout: {
      rows: 8,
      cols: 12,
      aisles: [3, 9],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'PREMIUM',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'STANDARD',
        G: 'STANDARD',
        H: 'STANDARD'
      }
    }
  },
  {
    id: 'venue_jio_garden',
    name: 'Jio World Garden & Grand Arena',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'Bandra Kurla Complex (BKC), Bandra East, Mumbai - 400051',
    type: 'concert_hall',
    totalCapacity: 120,
    layout: {
      rows: 10,
      cols: 12,
      aisles: [4, 8],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'VIP',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'PREMIUM',
        G: 'STANDARD',
        H: 'STANDARD',
        I: 'STANDARD',
        J: 'ACCESSIBLE'
      }
    }
  },
  {
    id: 'venue_jln_stadium',
    name: 'Jawaharlal Nehru Stadium Arena',
    city: 'New Delhi',
    state: 'Delhi NCR',
    address: 'Pragati Vihar, Lodhi Road, New Delhi - 110003',
    type: 'stadium',
    totalCapacity: 120,
    layout: {
      rows: 10,
      cols: 12,
      aisles: [4, 8],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'VIP',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'PREMIUM',
        G: 'STANDARD',
        H: 'STANDARD',
        I: 'STANDARD',
        J: 'ACCESSIBLE'
      }
    }
  },
  {
    id: 'venue_ncpa_mumbai',
    name: 'NCPA Tata Theatre',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'NCPA Marg, Nariman Point, Mumbai - 400021',
    type: 'theater',
    totalCapacity: 60,
    layout: {
      rows: 6,
      cols: 10,
      aisles: [3, 7],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'PREMIUM',
        D: 'PREMIUM',
        E: 'STANDARD',
        F: 'STANDARD'
      }
    }
  },
  {
    id: 'venue_wankhede_mumbai',
    name: 'Wankhede Stadium Arena (VIP Pavilion & Stands)',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'D Road, Churchgate, Mumbai - 400020',
    type: 'stadium',
    totalCapacity: 120,
    layout: {
      rows: 10,
      cols: 12,
      aisles: [4, 8],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'VIP',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'PREMIUM',
        G: 'STANDARD',
        H: 'STANDARD',
        I: 'STANDARD',
        J: 'ACCESSIBLE'
      }
    }
  },
  {
    id: 'venue_chinnaswamy_bengaluru',
    name: 'M. Chinnaswamy Stadium (Grand Pavilion)',
    city: 'Bengaluru',
    state: 'Karnataka',
    address: 'MG Road, Shivaji Nagar, Bengaluru - 560001',
    type: 'stadium',
    totalCapacity: 120,
    layout: {
      rows: 10,
      cols: 12,
      aisles: [4, 8],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'VIP',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'PREMIUM',
        G: 'STANDARD',
        H: 'STANDARD',
        I: 'STANDARD',
        J: 'ACCESSIBLE'
      }
    }
  },
  {
    id: 'venue_online_arena',
    name: '🔴 BoxOffice Digital Arena (Global 4K Live Stream)',
    city: 'Online / Pan-India',
    state: 'Maharashtra',
    address: 'Live Streamed in Ultra HD with Dolby Atmos Audio',
    type: 'concert_hall',
    totalCapacity: 120,
    layout: {
      rows: 10,
      cols: 12,
      aisles: [4, 8],
      categoryMap: {
        A: 'VIP',
        B: 'VIP',
        C: 'VIP',
        D: 'PREMIUM',
        E: 'PREMIUM',
        F: 'PREMIUM',
        G: 'STANDARD',
        H: 'STANDARD',
        I: 'STANDARD',
        J: 'ACCESSIBLE'
      }
    }
  }
];

// Helper to generate seat matrix for a venue layout
export function generateInitialSeatsForEvent(
  venue: Venue,
  categoryPricing: Record<SeatCategoryCode, number>,
  soldOutRatio: number = 0.15
): Seat[] {
  const seats: Seat[] = [];
  const rows = venue.layout.rows;
  const cols = venue.layout.cols;
  const rowLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0, rows).split('');

  for (let r = 0; r < rows; r++) {
    const rowChar = rowLabels[r];
    const categoryCode = (venue.layout.categoryMap[rowChar] || 'STANDARD') as SeatCategoryCode;
    const price = categoryPricing[categoryCode] || 350;

    for (let c = 1; c <= cols; c++) {
      const seatId = `${rowChar}${c}`;
      const seat: Seat = {
        id: seatId,
        row: rowChar,
        col: c,
        label: seatId,
        categoryCode,
        price,
        status: 'available'
      };

      seats.push(seat);
    }
  }

  // Pre-seed some booked seats based on ratio
  if (soldOutRatio > 0) {
    const total = seats.length;
    const countToBook = Math.floor(total * soldOutRatio);
    for (let i = 0; i < countToBook; i++) {
      seats[i].status = 'booked';
      seats[i].bookedBy = i % 2 === 0 ? 'cust_2' : 'cust_3';
      seats[i].bookedByName = i % 2 === 0 ? 'Pooja Patel' : 'Rohan Verma';
      seats[i].bookingRef = `SEED-BK-${1000 + i}`;
    }
  }

  return seats;
}

// Proxied arrays / getters that keep synchronization with PostgreSQL Prisma DB
export let users: User[] = [...initialUsers];
export let venues: Venue[] = [...initialVenues];
export let events: EventListing[] = [];
export const eventSeats: Map<string, Seat[]> = new Map();
export let bookings: Booking[] = [];
export let waitlist: WaitlistEntry[] = [];
export let emailNotifications: EmailNotification[] = [];
export let systemNotifications: AppNotification[] = [];

// Date helper for generating next 3 days range dynamically
export function getFormattedDateOffset(daysOffset: number = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNext3DaysRange(): DateOption[] {
  const result: DateOption[] = [];
  const daysFull = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const daysMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthsMap = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (let i = 0; i < 3; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const dateStr = getFormattedDateOffset(i);
    const dayOfWeek = daysFull[d.getDay()];
    const dayName = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : daysMap[d.getDay()];
    const dayOfMonth = String(d.getDate());
    const monthName = monthsMap[d.getMonth()];
    const label = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `Day ${i + 1}`;
    const displayDate = `${dayOfWeek.slice(0, 3)}, ${monthName} ${dayOfMonth}`;
    result.push({
      date: dateStr,
      label,
      dayOfWeek,
      displayDate,
      dayOffset: i,
      dayName,
      dayOfMonth,
      monthName,
      offsetDays: i
    });
  }
  return result;
}

// Transactional executor with simulated latency support for concurrency protection
export async function withSeatLocks<T>(
  eventId: string,
  seatIds: string[],
  operation: (tx?: any) => Promise<T> | T
): Promise<T> {
  return await prisma.$transaction(
    async (tx) => {
      if (systemConfig.enableSimulatedDelay && systemConfig.simulatedNetworkLatencyMs > 0) {
        await new Promise((r) => setTimeout(r, systemConfig.simulatedNetworkLatencyMs));
      }
      return await operation(tx);
    },
    {
      timeout: 15000
    }
  );
}

// Initial Database Seeding into PostgreSQL via Prisma
export async function seedDatabase() {
  console.log('[PostgreSQL + Prisma] Seeding initial database tables...');

  // 1. Seed Users
  for (const u of initialUsers) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role, phone: u.phone, avatar: u.avatar },
      create: { id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone, avatar: u.avatar }
    });
  }
  users = (await prisma.user.findMany()) as any[];

  // 2. Seed Venues
  for (const v of initialVenues) {
    await prisma.venue.upsert({
      where: { id: v.id },
      update: {
        name: v.name,
        city: v.city,
        state: v.state,
        address: v.address,
        type: v.type,
        totalCapacity: v.totalCapacity,
        layout: v.layout as any
      },
      create: {
        id: v.id,
        name: v.name,
        city: v.city,
        state: v.state,
        address: v.address,
        type: v.type,
        totalCapacity: v.totalCapacity,
        layout: v.layout as any
      }
    });
  }
  venues = (await prisma.venue.findMany()) as any[];

  const today = getFormattedDateOffset(0);
  const tomorrow = getFormattedDateOffset(1);
  const day3 = getFormattedDateOffset(2);

  const seedEventList: EventListing[] = [
    // ==========================================
    // 1. CINEMAS & MOVIES (One showtime per movie)
    // ==========================================
    {
      id: 'evt_kalki_today_pvr_mumbai',
      title: 'Kalki 2898 AD (IMAX 3D Laser Experience)',
      type: 'movie',
      tagline: 'Prabhas, Amitabh Bachchan, Deepika Padukone & Kamal Haasan in Nag Ashwin’s Sci-Fi Epic',
      description: 'A modern avatar of Vishnu descends to Earth to protect the world from evil forces in a breathtaking dystopian universe.',
      bannerUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_pvr_mumbai',
      venueName: 'PVR INOX Superplex (IMAX Laser & LUXE)',
      city: 'Mumbai',
      state: 'Maharashtra',
      date: today,
      time: '19:30',
      durationMinutes: 181,
      rating: 'U/A',
      genre: ['Sci-Fi', 'Action Epic', 'IMAX 3D', 'Mythology'],
      categoryPricing: { VIP: 850, PREMIUM: 550, STANDARD: 350, ACCESSIBLE: 350 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 96,
      availableSeatsCount: 96,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_stree2_today_pvr_delhi',
      title: 'Stree 2: Sarkate Ka Aatank (Dolby Atmos 4K)',
      type: 'movie',
      tagline: 'Shraddha Kapoor & Rajkummar Rao in India’s Biggest Horror-Comedy Blockbuster',
      description: 'The town of Chanderi is haunted once again, this time by a headless entity named Sarkata. Vicky and his crew team up with Stree to save the town.',
      bannerUrl: 'https://images.unsplash.com/photo-1518676590629-3dcbd9c5a5c9?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_pvr_delhi',
      venueName: "PVR Director's Cut & IMAX 3D",
      city: 'New Delhi',
      state: 'Delhi NCR',
      date: today,
      time: '21:30',
      durationMinutes: 147,
      rating: 'U/A 16+',
      genre: ['Horror Comedy', 'Blockbuster', 'Dolby Atmos'],
      categoryPricing: { VIP: 750, PREMIUM: 480, STANDARD: 280, ACCESSIBLE: 280 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 96,
      availableSeatsCount: 96,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_devara_today_prasads_hyd',
      title: 'Devara: Part 1 (IMAX 4K Laser Sound)',
      type: 'movie',
      tagline: 'Jr NTR, Saif Ali Khan & Janhvi Kapoor in Koratala Siva’s High-Octane Sea Action Epic',
      description: 'An epic tale of courage, rebellion, and brotherhood set against coastal waters with heart-pounding music by Anirudh.',
      bannerUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_prasads_hyderabad',
      venueName: 'Prasads Multiplex & Large Screen',
      city: 'Hyderabad',
      state: 'Telangana',
      date: today,
      time: '18:15',
      durationMinutes: 178,
      rating: 'U/A',
      genre: ['Mass Action', 'Drama', 'IMAX', 'Telugu/Hindi'],
      categoryPricing: { VIP: 850, PREMIUM: 550, STANDARD: 320, ACCESSIBLE: 320 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 96,
      availableSeatsCount: 96,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_pushpa2_tomorrow_pvr_delhi',
      title: 'Pushpa 2: The Rule (Dolby Atmos Special)',
      type: 'movie',
      tagline: 'Allu Arjun & Rashmika Mandanna return in the most anticipated sequel of the decade',
      description: 'Pushpa Raj expands his red sandalwood syndicate while facing off against Bhanwar Singh Shekhawat in an explosive showdown.',
      bannerUrl: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_pvr_delhi',
      venueName: "PVR Director's Cut & IMAX 3D",
      city: 'New Delhi',
      state: 'Delhi NCR',
      date: tomorrow,
      time: '19:45',
      durationMinutes: 190,
      rating: 'U/A',
      genre: ['Action Thriller', 'Mass Masala', 'Dolby Atmos'],
      categoryPricing: { VIP: 920, PREMIUM: 600, STANDARD: 390, ACCESSIBLE: 390 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 96,
      availableSeatsCount: 96,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },

    // ==========================================
    // 2. LIVE CONCERTS & FESTIVALS (One showtime per artist/tour)
    // ==========================================
    {
      id: 'evt_sunidhi_today_jio_garden',
      title: 'Sunidhi Chauhan: "I Am Home" Grand Arena Tour 2026',
      type: 'concert',
      tagline: 'High-voltage powerhouse vocals, explosive live band & electrifying choreography',
      description: 'Experience India’s vocal queen Sunidhi Chauhan live performing her biggest chartbusters like Sheila Ki Jawani, Kamli, and Beedi.',
      bannerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_jio_garden',
      venueName: 'Jio World Garden & Grand Arena',
      city: 'Mumbai',
      state: 'Maharashtra',
      date: today,
      time: '19:00',
      durationMinutes: 165,
      rating: 'All Ages',
      genre: ['Bollywood Pop', 'Live Band', 'Grand Arena', 'EDM Fusion'],
      categoryPricing: { VIP: 4999, PREMIUM: 2999, STANDARD: 1299, ACCESSIBLE: 1299 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_karan_aujla',
      title: 'Karan Aujla: "It Was All A Dream" Stadium Tour',
      type: 'concert',
      tagline: 'Global Punjabi sensation live with pyrotechnics, brass orchestra & surprise guests',
      description: 'Karan Aujla live in concert performing his viral hits Tauba Tauba, Softly, Winning Speech and Antidote.',
      bannerUrl: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_jln_stadium',
      venueName: 'Jawaharlal Nehru Stadium Arena',
      city: 'New Delhi',
      state: 'Delhi NCR',
      date: today,
      time: '18:30',
      durationMinutes: 180,
      rating: 'All Ages',
      genre: ['Punjabi Pop', 'Hip-Hop', 'Stadium Tour', 'Pyrotechnics'],
      categoryPricing: { VIP: 6999, PREMIUM: 4299, STANDARD: 1999, ACCESSIBLE: 1999 },
      currency: 'INR',
      status: 'sold_out',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 0,
      heldSeatsCount: 0,
      bookedSeatsCount: 120,
      waitlistCounts: { VIP: 2, PREMIUM: 1, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_coldplay_today_jio_garden',
      title: 'Coldplay: "Music of the Spheres" World Tour 2026',
      type: 'concert',
      tagline: 'Chris Martin and the legendary rock band live with iconic LED wristbands & laser spectacles',
      description: 'A stadium spectacle featuring Yellow, Viva La Vida, Fix You, Hymn for the Weekend, and Sparks under the stars.',
      bannerUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_jio_garden',
      venueName: 'Jio World Garden & Grand Arena',
      city: 'Mumbai',
      state: 'Maharashtra',
      date: today,
      time: '20:00',
      durationMinutes: 150,
      rating: 'All Ages',
      genre: ['Rock / Pop', 'Stadium Tour', 'Laser Light Show'],
      categoryPricing: { VIP: 12500, PREMIUM: 7500, STANDARD: 3500, ACCESSIBLE: 3500 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_diljit_tomorrow_jln_delhi',
      title: 'Diljit Dosanjh: "Dil-Luminati" Arena Experience',
      type: 'concert',
      tagline: 'The GOAT of Punjabi music brings unmatched Punjabi energy, live bhangra & chart-toppers',
      description: 'Sing along to Lover, Born to Shine, G.O.A.T, and Hass Hass in an unmissable high-energy arena celebration.',
      bannerUrl: 'https://images.unsplash.com/photo-1429962714451-bb934ecdc4ec?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_jln_stadium',
      venueName: 'Jawaharlal Nehru Stadium Arena',
      city: 'New Delhi',
      state: 'Delhi NCR',
      date: tomorrow,
      time: '19:30',
      durationMinutes: 160,
      rating: 'All Ages',
      genre: ['Punjabi Pop', 'Folk Fusion', 'Bhangra', 'Stadium Live'],
      categoryPricing: { VIP: 8999, PREMIUM: 4999, STANDARD: 2499, ACCESSIBLE: 2499 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },

    // ==========================================
    // 3. STAND-UP COMEDY (One showtime per comedian/special)
    // ==========================================
    {
      id: 'evt_zakir_khan_today_ncpa',
      title: 'Zakir Khan: "Tathastu & Papa Yaar" Special',
      type: 'standup',
      tagline: 'The Sakht Launda returns with signature poetic storytelling, nostalgia and heart-warming humor',
      description: 'Zakir Khan weaves mesmerizing emotional tales of small-town dreams, relationships, family dynamics, and heartfelt poetry.',
      bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_ncpa_mumbai',
      venueName: 'NCPA Tata Theatre',
      city: 'Mumbai',
      state: 'Maharashtra',
      isStreamedOnline: false,
      date: today,
      time: '20:30',
      durationMinutes: 105,
      rating: '16+',
      genre: ['Standup Comedy', 'Hindi Storytelling', 'Shaayari', 'Family Humor'],
      categoryPricing: { VIP: 2499, PREMIUM: 1499, STANDARD: 799, ACCESSIBLE: 799 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 60,
      availableSeatsCount: 60,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_bassi_today_pvr_delhi',
      title: 'Anubhav Singh Bassi: "Kisi Ko Batana Mat" Tour',
      type: 'standup',
      tagline: 'Law school fails, court cases, and hilarious college nostalgia with Bassi',
      description: 'Anubhav Singh Bassi takes the stage with a brand-new set of unfiltered stories, candid confessions, and uproarious punchlines.',
      bannerUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_pvr_delhi',
      venueName: "PVR Director's Cut & IMAX 3D",
      city: 'New Delhi',
      state: 'Delhi NCR',
      date: today,
      time: '18:00',
      durationMinutes: 90,
      rating: '18+',
      genre: ['Standup Comedy', 'Observational Humor', 'College Nostalgia'],
      categoryPricing: { VIP: 1999, PREMIUM: 1299, STANDARD: 699, ACCESSIBLE: 699 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 96,
      availableSeatsCount: 96,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_samay_tomorrow_inox_bengaluru',
      title: 'Samay Raina: "Unfiltered Chess & Dark Punchlines"',
      type: 'standup',
      tagline: 'India’s biggest streaming comic live with raw, edgy humor and audience roasting',
      description: 'Samay Raina brings his legendary quick-witted crowd work and irreverent dark humor live to Bengaluru.',
      bannerUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_inox_bengaluru',
      venueName: 'INOX Megaplex & ScreenX',
      city: 'Bengaluru',
      state: 'Karnataka',
      date: tomorrow,
      time: '20:30',
      durationMinutes: 90,
      rating: '18+',
      genre: ['Dark Comedy', 'Crowd Work', 'Roast'],
      categoryPricing: { VIP: 2199, PREMIUM: 1399, STANDARD: 749, ACCESSIBLE: 749 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 96,
      availableSeatsCount: 96,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },

    // ==========================================
    // 4. SPORTS & STADIUM MATCHES (One showtime per match)
    // ==========================================
    {
      id: 'evt_ipl_mi_csk_today_wankhede',
      title: 'IPL 2026: Mumbai Indians vs Chennai Super Kings (El Clásico)',
      type: 'sports',
      tagline: 'The ultimate T20 rivalry under the floodlights at iconic Wankhede Stadium',
      description: 'Witness high-voltage cricket action as five-time champions battle in a marquee clash with VIP hospitality and stadium cheering.',
      bannerUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_wankhede_mumbai',
      venueName: 'Wankhede Stadium Arena (VIP Pavilion & Stands)',
      city: 'Mumbai',
      state: 'Maharashtra',
      date: today,
      time: '19:30',
      durationMinutes: 210,
      rating: 'All Ages',
      genre: ['Cricket', 'IPL T20', 'Stadium Match', 'El Clásico'],
      categoryPricing: { VIP: 8500, PREMIUM: 4500, STANDARD: 1800, ACCESSIBLE: 1800 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_ipl_rcb_kkr_tomorrow_chinnaswamy',
      title: 'IPL 2026: Royal Challengers Bengaluru vs Kolkata Knight Riders',
      type: 'sports',
      tagline: 'Six-hitting carnival at the electrifying Chinnaswamy Stadium with Virat Kohli & Rinku Singh',
      description: 'Experience the electric roar of 12th Man Army at Chinnaswamy in an intense run-fest thriller.',
      bannerUrl: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_chinnaswamy_bengaluru',
      venueName: 'M. Chinnaswamy Stadium (Grand Pavilion)',
      city: 'Bengaluru',
      state: 'Karnataka',
      date: tomorrow,
      time: '19:30',
      durationMinutes: 210,
      rating: 'All Ages',
      genre: ['Cricket', 'IPL T20', 'Chinnaswamy Roar'],
      categoryPricing: { VIP: 7999, PREMIUM: 3999, STANDARD: 1599, ACCESSIBLE: 1599 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_ind_aus_day3_jln_delhi',
      title: 'India vs Australia: T20 Super Series Finale',
      type: 'sports',
      tagline: 'Men in Blue take on the Aussies in a blockbuster winner-takes-all series decider',
      description: 'Catch the explosive action live with world-class fast bowling, boundary blitzes, and electric stadium atmosphere.',
      bannerUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_jln_stadium',
      venueName: 'Jawaharlal Nehru Stadium Arena',
      city: 'New Delhi',
      state: 'Delhi NCR',
      date: day3,
      time: '19:00',
      durationMinutes: 220,
      rating: 'All Ages',
      genre: ['Cricket', 'International T20', 'India vs Australia'],
      categoryPricing: { VIP: 6500, PREMIUM: 3500, STANDARD: 1400, ACCESSIBLE: 1400 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },

    // ==========================================
    // 5. LIVE ONLINE STREAMED SHOWS (One showtime per stream)
    // ==========================================
    {
      id: 'evt_zakir_live_stream_today',
      title: '🔴 Zakir Khan: Global Stand-up Live Stream (Worldwide 4K)',
      type: 'standup',
      tagline: 'Live interactive comedy stream with real-time fan chat & backstage Q&A',
      description: 'Stream Zakir Khan’s live show directly from anywhere in India and worldwide in Ultra HD with Dolby 5.1 surround sound.',
      bannerUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_online_arena',
      venueName: '🔴 BoxOffice Digital Arena (Global 4K Live Stream)',
      city: 'Online Stream',
      state: 'Maharashtra',
      isStreamedOnline: true,
      date: today,
      time: '20:00',
      durationMinutes: 105,
      rating: '16+',
      genre: ['Live Stream', 'Standup Comedy', 'Interactive Chat'],
      categoryPricing: { VIP: 999, PREMIUM: 599, STANDARD: 299, ACCESSIBLE: 299 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_sunidhi_vip_stream_tomorrow',
      title: '🔴 Sunidhi Chauhan: Backstage VIP 360° Live Stream',
      type: 'concert',
      tagline: 'Multi-cam 4K concert stream with direct audio soundboard feed & virtual VIP lounge',
      description: 'Experience Sunidhi Chauhan live in full concert with 4 selectable camera angles and lossless audio streaming.',
      bannerUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_online_arena',
      venueName: '🔴 BoxOffice Digital Arena (Global 4K Live Stream)',
      city: 'Online Stream',
      state: 'Maharashtra',
      isStreamedOnline: true,
      date: tomorrow,
      time: '19:00',
      durationMinutes: 165,
      rating: 'All Ages',
      genre: ['Live Stream', 'Bollywood Concert', 'Multi-Cam 360'],
      categoryPricing: { VIP: 1499, PREMIUM: 799, STANDARD: 399, ACCESSIBLE: 399 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    },
    {
      id: 'evt_ipl_digital_fan_stream_today',
      title: '🔴 IPL 2026: Digital Fan Arena Live 4K Stream (El Clásico)',
      type: 'sports',
      tagline: 'Exclusive dugout audio, 8 multi-camera angles, and real-time predictor fan challenges',
      description: 'Stream MI vs CSK live in 4K HDR with exclusive insider commentary and instant replays.',
      bannerUrl: 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=1200&auto=format&fit=crop&q=80',
      venueId: 'venue_online_arena',
      venueName: '🔴 BoxOffice Digital Arena (Global 4K Live Stream)',
      city: 'Online Stream',
      state: 'Maharashtra',
      isStreamedOnline: true,
      date: today,
      time: '19:30',
      durationMinutes: 210,
      rating: 'All Ages',
      genre: ['Live Stream', 'IPL T20', 'Cricket Multi-Cam'],
      categoryPricing: { VIP: 999, PREMIUM: 499, STANDARD: 199, ACCESSIBLE: 199 },
      currency: 'INR',
      status: 'active',
      organiserId: 'org_1',
      organiserName: 'Ananya Deshmukh',
      holdTtlSeconds: 600,
      totalSeats: 120,
      availableSeatsCount: 120,
      heldSeatsCount: 0,
      bookedSeatsCount: 0,
      waitlistCounts: { VIP: 0, PREMIUM: 0, STANDARD: 0, ACCESSIBLE: 0 }
    }
  ];

  // 3. Seed Events & Seats into PostgreSQL via Prisma
  for (const evt of seedEventList) {
    await prisma.eventListing.upsert({
      where: { id: evt.id },
      update: { ...evt, genre: evt.genre as any, categoryPricing: evt.categoryPricing as any, waitlistCounts: evt.waitlistCounts as any },
      create: { ...evt, genre: evt.genre as any, categoryPricing: evt.categoryPricing as any, waitlistCounts: evt.waitlistCounts as any }
    });

    const venue = venues.find((v) => v.id === evt.venueId);
    if (!venue) continue;

    let seats: Seat[];
    if (evt.id === 'evt_karan_aujla') {
      seats = generateInitialSeatsForEvent(venue, evt.categoryPricing, 1.0);
    } else if (evt.id.includes('kalki')) {
      seats = generateInitialSeatsForEvent(venue, evt.categoryPricing, 0.25);
    } else {
      seats = generateInitialSeatsForEvent(venue, evt.categoryPricing, 0.1);
    }

    for (const seat of seats) {
      await prisma.seat.upsert({
        where: { eventId_id: { eventId: evt.id, id: seat.id } },
        update: {
          row: seat.row,
          col: seat.col,
          label: seat.label,
          categoryCode: seat.categoryCode,
          price: seat.price,
          status: seat.status,
          bookedBy: seat.bookedBy || null,
          bookedByName: seat.bookedByName || null,
          bookingRef: seat.bookingRef || null
        },
        create: {
          id: seat.id,
          eventId: evt.id,
          row: seat.row,
          col: seat.col,
          label: seat.label,
          categoryCode: seat.categoryCode,
          price: seat.price,
          status: seat.status,
          bookedBy: seat.bookedBy || null,
          bookedByName: seat.bookedByName || null,
          bookingRef: seat.bookingRef || null,
          version: 1
        }
      });
    }

    eventSeats.set(evt.id, seats);
  }

  // 4. Seed Waitlist into PostgreSQL via Prisma
  const seedWaitlist: WaitlistEntry[] = [
    {
      id: 'wl_1',
      eventId: 'evt_karan_aujla',
      eventTitle: 'Karan Aujla: "It Was All A Dream" Stadium Tour',
      categoryCode: 'VIP',
      customerId: 'cust_1',
      customerName: 'Aarav Sharma',
      customerEmail: 'aarav.sharma@example.com',
      position: 1,
      status: 'waiting',
      createdAt: Date.now() - 3600000
    },
    {
      id: 'wl_2',
      eventId: 'evt_karan_aujla',
      eventTitle: 'Karan Aujla: "It Was All A Dream" Stadium Tour',
      categoryCode: 'VIP',
      customerId: 'cust_2',
      customerName: 'Pooja Patel',
      customerEmail: 'pooja.patel@example.com',
      position: 2,
      status: 'waiting',
      createdAt: Date.now() - 1800000
    },
    {
      id: 'wl_3',
      eventId: 'evt_karan_aujla',
      eventTitle: 'Karan Aujla: "It Was All A Dream" Stadium Tour',
      categoryCode: 'PREMIUM',
      customerId: 'cust_3',
      customerName: 'Rohan Verma',
      customerEmail: 'rohan.verma@example.com',
      position: 1,
      status: 'waiting',
      createdAt: Date.now() - 900000
    }
  ];

  for (const wl of seedWaitlist) {
    await prisma.waitlistEntry.upsert({
      where: { id: wl.id },
      update: { status: wl.status, position: wl.position },
      create: { ...wl, createdAt: BigInt(wl.createdAt) }
    });
  }

  // 5. Seed Confirmed Booking for Kalki
  const primaryKalkiEventId = 'evt_kalki_today_pvr_mumbai';
  const bookingRef = 'BK-KALKI-7819';
  const sig = generateVerificationSignature(bookingRef, primaryKalkiEventId, 'cust_1');
  const qrCode = await generateTicketQRCode({
    bookingRef,
    eventId: primaryKalkiEventId,
    customerId: 'cust_1',
    seatCount: 2,
    issuedAt: Date.now() - 7200000,
    signature: sig
  });

  const seedBooking: Booking = {
    id: 'bk_seed_1',
    bookingRef,
    eventId: primaryKalkiEventId,
    eventTitle: 'Kalki 2898 AD (IMAX 3D Laser Experience)',
    eventType: 'movie',
    eventDate: today,
    eventTime: '19:30',
    eventBannerUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1200&auto=format&fit=crop&q=80',
    venueName: 'PVR INOX Superplex (IMAX Laser & LUXE), Mumbai',
    seats: [
      { seatId: 'A1', label: 'A1', row: 'A', col: 1, categoryCode: 'VIP', price: 850 },
      { seatId: 'A2', label: 'A2', row: 'A', col: 2, categoryCode: 'VIP', price: 850 }
    ],
    customerId: 'cust_1',
    customerName: 'Aarav Sharma',
    customerEmail: 'aarav.sharma@example.com',
    customerPhone: '+91 98201 23456',
    subtotal: 1700,
    serviceFee: 85,
    tax: 136,
    totalAmount: 1921,
    status: 'confirmed',
    qrCodeDataUrl: qrCode,
    verificationToken: sig,
    createdAt: Date.now() - 7200000
  };

  await prisma.booking.upsert({
    where: { bookingRef: seedBooking.bookingRef },
    update: { status: seedBooking.status },
    create: {
      ...seedBooking,
      seats: seedBooking.seats as any,
      createdAt: BigInt(seedBooking.createdAt)
    }
  });

  // Update seats A1, A2 in PostgreSQL to booked
  await prisma.seat.update({
    where: { eventId_id: { eventId: primaryKalkiEventId, id: 'A1' } },
    data: { status: 'booked', bookedBy: 'cust_1', bookedByName: 'Aarav Sharma', bookingRef }
  });
  await prisma.seat.update({
    where: { eventId_id: { eventId: primaryKalkiEventId, id: 'A2' } },
    data: { status: 'booked', bookedBy: 'cust_1', bookedByName: 'Aarav Sharma', bookingRef }
  });

  // Seed Email & Notification
  await prisma.emailNotification.create({
    data: {
      id: `email_${Date.now()}`,
      recipientEmail: 'aarav.sharma@example.com',
      recipientName: 'Aarav Sharma',
      subject: '🎟️ Confirmed: Kalki 2898 AD (IMAX 3D) Tickets (Ref: BK-KALKI-7819)',
      type: 'booking_confirmation',
      contentHtml: `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #334155; background: #0f172a; color: #e2e8f0; border-radius: 8px;">
          <h2 style="color: #fbbf24; margin-top: 0;">Your PVR INOX Tickets are Confirmed!</h2>
          <p>Hi <strong>Aarav Sharma</strong>, your booking for <strong>Kalki 2898 AD (IMAX 3D Laser Experience)</strong> at PVR INOX Superplex Mumbai has been confirmed.</p>
          <div style="background: #1e293b; padding: 15px; border-radius: 6px; margin: 15px 0; border: 1px solid #475569;">
            <p style="margin: 4px 0;"><strong>Booking Ref:</strong> BK-KALKI-7819</p>
            <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${today} at 19:30</p>
            <p style="margin: 4px 0;"><strong>Cinema:</strong> PVR INOX Superplex, Lower Parel, Mumbai (Maharashtra)</p>
            <p style="margin: 4px 0;"><strong>Seats:</strong> A1 (VIP Recliner), A2 (VIP Recliner)</p>
            <p style="margin: 4px 0;"><strong>Total Paid:</strong> ₹1,921.00 INR</p>
          </div>
          <p>Please present the QR pass at the PVR cinema scanner for instant gate entry.</p>
        </div>
      `,
      qrCodeDataUrl: qrCode,
      eventId: primaryKalkiEventId,
      bookingRef: 'BK-KALKI-7819',
      sentAt: BigInt(Date.now() - 7200000),
      read: false
    }
  });

  await prisma.appNotification.create({
    data: {
      id: `notif_${Date.now()}_seed`,
      userId: 'cust_1',
      title: 'Booking Confirmed • Kalki 2898 AD',
      message: `Your booking (Ref: BK-KALKI-7819) for seats A1, A2 at PVR INOX Superplex is confirmed for ${today}.`,
      type: 'booking_confirmed',
      data: {
        bookingRef: 'BK-KALKI-7819',
        eventId: primaryKalkiEventId,
        venueName: 'PVR INOX Superplex, Mumbai',
        eventDate: today,
        eventTime: '19:30',
        seats: ['A1', 'A2'],
        totalAmount: 1921,
        email: 'aarav.sharma@example.com',
        qrCodeDataUrl: qrCode
      },
      createdAt: BigInt(Date.now() - 7200000),
      read: false
    }
  });

  // Refresh in-memory mirrors
  await refreshMemoryFromPostgres();
  console.log('[PostgreSQL + Prisma] Seed database populated successfully.');
}

// Keep in-memory cache synchronized with PostgreSQL
export async function refreshMemoryFromPostgres() {
  try {
    users = (await prisma.user.findMany()) as any[];
    venues = (await prisma.venue.findMany()) as any[];
    events = (await prisma.eventListing.findMany()) as any[];
    bookings = (await prisma.booking.findMany()) as any[];
    waitlist = (await prisma.waitlistEntry.findMany()) as any[];
    emailNotifications = (await prisma.emailNotification.findMany()) as any[];
    systemNotifications = (await prisma.appNotification.findMany()) as any[];

    for (const evt of events) {
      const seats = await prisma.seat.findMany({ where: { eventId: evt.id } });
      eventSeats.set(evt.id, seats as any[]);
    }
  } catch (err) {
    console.warn('[Prisma] In-memory sync notice:', err);
  }
}

export async function updateEventCounters(eventId: string) {
  const seats = await prisma.seat.findMany({ where: { eventId } });
  const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
  if (!evt || !seats) return;

  const totalSeats = seats.length;
  const availableSeatsCount = seats.filter((s) => s.status === 'available').length;
  const heldSeatsCount = seats.filter((s) => s.status === 'held').length;
  const bookedSeatsCount = seats.filter((s) => s.status === 'booked' || s.status === 'offered').length;

  let status = evt.status;
  if (availableSeatsCount === 0 && heldSeatsCount === 0) {
    status = 'sold_out';
  } else if (status === 'sold_out' && availableSeatsCount > 0) {
    status = 'active';
  }

  const eventWl = await prisma.waitlistEntry.findMany({
    where: { eventId }
  });
  const activeWl = eventWl.filter((w) => w.status === 'waiting' || w.status === 'offered');
  const waitlistCounts = {
    VIP: activeWl.filter((w) => w.categoryCode === 'VIP').length,
    PREMIUM: activeWl.filter((w) => w.categoryCode === 'PREMIUM').length,
    STANDARD: activeWl.filter((w) => w.categoryCode === 'STANDARD').length,
    ACCESSIBLE: activeWl.filter((w) => w.categoryCode === 'ACCESSIBLE').length
  };

  await prisma.eventListing.update({
    where: { id: eventId },
    data: {
      totalSeats,
      availableSeatsCount,
      heldSeatsCount,
      bookedSeatsCount,
      status,
      waitlistCounts
    }
  });

  // Update in-memory mirror
  const inMemEvt = events.find((e) => e.id === eventId);
  if (inMemEvt) {
    inMemEvt.totalSeats = totalSeats;
    inMemEvt.availableSeatsCount = availableSeatsCount;
    inMemEvt.heldSeatsCount = heldSeatsCount;
    inMemEvt.bookedSeatsCount = bookedSeatsCount;
    inMemEvt.status = status as any;
    inMemEvt.waitlistCounts = waitlistCounts;
  }
}

// Background Task: Auto-Release Expired Seat Holds in PostgreSQL
export async function sweepExpiredHolds() {
  const now = Date.now();
  const heldSeats = await prisma.seat.findMany({
    where: {
      status: 'held',
      heldExpiresAt: {
        not: null,
        lt: BigInt(now)
      }
    }
  });

  if (heldSeats.length === 0) return;

  for (const seat of heldSeats) {
    console.log(`[PostgreSQL TTL Auto-Release] Expired hold on seat ${seat.label} (event: ${seat.eventId}, user: ${seat.heldBy})`);

    await prisma.seat.update({
      where: { eventId_id: { eventId: seat.eventId, id: seat.id } },
      data: {
        status: 'available',
        heldBy: null,
        heldByName: null,
        heldExpiresAt: null
      }
    });

    const heldUser = users.find((u) => u.id === seat.heldBy);
    if (heldUser) {
      const evt = await prisma.eventListing.findUnique({ where: { id: seat.eventId } });
      const rendered = renderEmail('hold_expired', {
        customerName: heldUser.name,
        customerEmail: heldUser.email,
        eventTitle: evt ? evt.title : 'Event',
        seatLabel: seat.label
      });

      await prisma.emailNotification.create({
        data: {
          id: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
          recipientEmail: heldUser.email,
          recipientName: heldUser.name,
          subject: rendered.subject,
          type: 'hold_expired',
          contentHtml: rendered.contentHtml,
          eventId: seat.eventId,
          sentAt: BigInt(Date.now()),
          read: false
        }
      });
    }

    await updateEventCounters(seat.eventId);
  }

  // Refresh in-memory list
  emailNotifications = (await prisma.emailNotification.findMany()) as any[];
}

// Background Task: Auto-Expire Waitlist Offers in PostgreSQL
export async function sweepExpiredWaitlistOffers() {
  const now = Date.now();
  const expiredOffers = await prisma.waitlistEntry.findMany({
    where: {
      status: 'offered',
      offerExpiresAt: {
        not: null,
        lt: BigInt(now)
      }
    }
  });

  for (const entry of expiredOffers) {
    console.log(`[PostgreSQL Waitlist Expired] Offer for ${entry.customerName} on seat ${entry.offeredSeatLabel} expired.`);
    await prisma.waitlistEntry.update({
      where: { id: entry.id },
      data: { status: 'expired' }
    });

    if (entry.offeredSeatId) {
      const offeredSeat = await prisma.seat.findUnique({
        where: { eventId_id: { eventId: entry.eventId, id: entry.offeredSeatId } }
      });

      if (offeredSeat) {
        await offerSeatToNextInWaitlist(entry.eventId, offeredSeat as any);
      }
    }
  }
}

// Offer Seat to Next In Waitlist using PostgreSQL
export async function offerSeatToNextInWaitlist(eventId: string, seat: Seat): Promise<boolean> {
  const waitingEntries = await prisma.waitlistEntry.findMany({
    where: { eventId, status: 'waiting' },
    orderBy: { position: 'asc' }
  });
  const nextInLine = waitingEntries.find((w) => w.categoryCode === seat.categoryCode);

  if (nextInLine) {
    const claimToken = `CLAIM-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    const offerWindowMs = systemConfig.waitlistOfferWindowSeconds * 1000;
    const offerExpiresAt = Date.now() + offerWindowMs;

    await prisma.waitlistEntry.update({
      where: { id: nextInLine.id },
      data: {
        status: 'offered',
        offeredSeatId: seat.id,
        offeredSeatLabel: seat.label,
        offeredAt: BigInt(Date.now()),
        offerExpiresAt: BigInt(offerExpiresAt),
        claimToken
      }
    });

    await prisma.seat.update({
      where: { eventId_id: { eventId, id: seat.id } },
      data: {
        status: 'offered',
        offeredTo: nextInLine.customerId,
        offeredToName: nextInLine.customerName,
        offerExpiresAt: BigInt(offerExpiresAt)
      }
    });

    const evt = await prisma.eventListing.findUnique({ where: { id: eventId } });
    const eventTitle = evt ? evt.title : 'Event';
    const venueName = evt ? evt.venueName : 'Venue';
    const claimUrl = `/claim-offer?token=${claimToken}&event=${eventId}&seat=${seat.id}`;
    const offerMins = Math.floor(systemConfig.waitlistOfferWindowSeconds / 60) || 5;

    const rendered = renderEmail('waitlist_offer', {
      customerName: nextInLine.customerName,
      customerEmail: nextInLine.customerEmail,
      eventTitle,
      venueName,
      categoryCode: seat.categoryCode,
      seatLabel: seat.label,
      seatPrice: seat.price.toLocaleString('en-IN'),
      offerExpiresIn: `${offerMins} minute${offerMins > 1 ? 's' : ''}`,
      claimUrl,
      claimToken
    });

    await prisma.emailNotification.create({
      data: {
        id: `email_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        recipientEmail: nextInLine.customerEmail,
        recipientName: nextInLine.customerName,
        subject: rendered.subject,
        type: 'waitlist_offer',
        contentHtml: rendered.contentHtml,
        claimUrl,
        claimToken,
        eventId,
        sentAt: BigInt(Date.now()),
        read: false
      }
    });

    await updateEventCounters(eventId);
    console.log(`[PostgreSQL Waitlist Auto-Offer] Offered seat ${seat.label} to ${nextInLine.customerName}`);
    return true;
  } else {
    await prisma.seat.update({
      where: { eventId_id: { eventId, id: seat.id } },
      data: {
        status: 'available',
        offeredTo: null,
        offeredToName: null,
        offerExpiresAt: null
      }
    });
    await updateEventCounters(eventId);
    return false;
  }
}

// Background Sweeper timer
let sweeperInterval: NodeJS.Timeout | null = null;

export function startBackgroundSweepers() {
  if (sweeperInterval) return;
  sweeperInterval = setInterval(async () => {
    try {
      await sweepExpiredHolds();
      await sweepExpiredWaitlistOffers();
    } catch (err) {
      console.error('Error in PostgreSQL background sweeper:', err);
    }
  }, systemConfig.autoExpireIntervalMs);
}
