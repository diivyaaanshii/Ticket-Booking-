import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

// Ensure BigInt timestamps and counters serialize cleanly in JSON responses
if (!(BigInt.prototype as any).toJSON) {
  (BigInt.prototype as any).toJSON = function () {
    return Number(this);
  };
}

let isPgConnected = false;
let realPrisma: any = null;
let pgPool: any = null;

const connectionString = process.env.DATABASE_URL;

export async function initPrisma() {
  if (process.env.VERCEL) return;

  if (connectionString) {
    try {
      if (!pgPool) {
        pgPool = new pg.Pool({
          connectionString,
          max: 20,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 4000
        });
        const adapter = new PrismaPg(pgPool);
        realPrisma = new PrismaClient({ adapter });
      }
      await pgPool.query('SELECT 1');
      // Keep the demo usable when an older database schema is present.
      await pgPool.query('SELECT "avatar" FROM users LIMIT 0');
      isPgConnected = true;
      console.log('[Prisma] Connected to PostgreSQL via Prisma adapter');
    } catch (e: any) {
      console.warn('[Prisma] Postgres unavailable or incompatible, using resilient in-memory store:', e?.message || e);
      isPgConnected = false;
    }
  }
}

// In-process resilient store for sandbox and embedded environments
class InProcessStore<T extends { [key: string]: any }> {
  private list: T[] = [];

  constructor(private name: string) {}

  private matchesWhere(item: T, where: any): boolean {
    if (!where) return true;
    for (const [key, value] of Object.entries(where)) {
      if (key === 'OR' && Array.isArray(value)) {
        const matchAny = value.some((subWhere) => this.matchesWhere(item, subWhere));
        if (!matchAny) return false;
        continue;
      }
      if (key === 'AND' && Array.isArray(value)) {
        const matchAll = value.every((subWhere) => this.matchesWhere(item, subWhere));
        if (!matchAll) return false;
        continue;
      }
      if (key.includes('_') && typeof value === 'object' && value !== null && !Array.isArray(value)) {
        // composite keys like eventId_id: { eventId, id } or eventId_label: { eventId, label }
        const matchComposite = Object.entries(value).every(([subKey, subVal]) => item[subKey] === subVal);
        if (!matchComposite) return false;
        continue;
      }
      const itemVal = item[key];
      if (value !== null && typeof value === 'object') {
        if ('in' in value && Array.isArray(value.in)) {
          if (!value.in.includes(itemVal)) return false;
          continue;
        }
        if ('equals' in value) {
          if (itemVal !== value.equals) return false;
          continue;
        }
        if ('not' in value) {
          if (itemVal === value.not) return false;
          continue;
        }
        if ('increment' in value) {
          continue;
        }
      } else {
        if (itemVal !== value) return false;
      }
    }
    return true;
  }

  async findMany(args?: { where?: any; orderBy?: any }): Promise<T[]> {
    let result = [...this.list];
    if (args?.where) {
      result = result.filter((item) => this.matchesWhere(item, args.where));
    }
    return result;
  }

  async findFirst(args?: { where?: any }): Promise<T | null> {
    if (!args?.where) return this.list.length > 0 ? this.list[0] : null;
    const found = this.list.find((item) => this.matchesWhere(item, args.where));
    return found || null;
  }

  async findUnique(args: { where: any }): Promise<T | null> {
    return this.findFirst(args);
  }

  async create(args: { data: T }): Promise<T> {
    const newItem = { ...args.data };
    if (!(newItem as any).id) {
      (newItem as any).id = `${this.name}_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    }
    this.list.push(newItem);
    return newItem;
  }

  async createMany(args: { data: T[] }): Promise<{ count: number }> {
    for (const item of args.data) {
      await this.create({ data: item });
    }
    return { count: args.data.length };
  }

  async update(args: { where: any; data: any }): Promise<T> {
    const existing = await this.findFirst({ where: args.where });
    if (!existing) {
      throw new Error(`Record to update not found in ${this.name}: ${JSON.stringify(args.where)}`);
    }
    for (const [key, val] of Object.entries(args.data)) {
      if (val !== null && typeof val === 'object' && 'increment' in (val as any)) {
        (existing as any)[key] = (Number((existing as any)[key]) || 0) + (val as any).increment;
      } else {
        (existing as any)[key] = val;
      }
    }
    return existing;
  }

  async updateMany(args: { where: any; data: any }): Promise<{ count: number }> {
    const matched = this.list.filter((item) => this.matchesWhere(item, args.where));
    for (const item of matched) {
      for (const [key, val] of Object.entries(args.data)) {
        if (val !== null && typeof val === 'object' && 'increment' in (val as any)) {
          (item as any)[key] = (Number((item as any)[key]) || 0) + (val as any).increment;
        } else {
          (item as any)[key] = val;
        }
      }
    }
    return { count: matched.length };
  }

  async upsert(args: { where: any; update: any; create: any }): Promise<T> {
    const existing = await this.findFirst({ where: args.where });
    if (existing) {
      return this.update({ where: args.where, data: args.update });
    }
    return this.create({ data: args.create });
  }

  async delete(args: { where: any }): Promise<T> {
    const index = this.list.findIndex((item) => this.matchesWhere(item, args.where));
    if (index !== -1) {
      const [removed] = this.list.splice(index, 1);
      return removed;
    }
    throw new Error(`Record to delete not found in ${this.name}`);
  }

  async deleteMany(args?: { where?: any }): Promise<{ count: number }> {
    if (!args?.where) {
      const count = this.list.length;
      this.list = [];
      return { count };
    }
    const initialLen = this.list.length;
    this.list = this.list.filter((item) => !this.matchesWhere(item, args.where));
    return { count: initialLen - this.list.length };
  }

  async count(args?: { where?: any }): Promise<number> {
    if (!args?.where) return this.list.length;
    return this.list.filter((item) => this.matchesWhere(item, args.where)).length;
  }

  async groupBy(args: { by: string[]; _count?: Record<string, boolean> }): Promise<any[]> {
    const groups: Map<string, number> = new Map();
    for (const item of this.list) {
      const key = args.by.map((k) => String(item[k])).join('__');
      groups.set(key, (groups.get(key) || 0) + 1);
    }
    const result: any[] = [];
    for (const [key, count] of groups.entries()) {
      const keyParts = key.split('__');
      const obj: any = { _count: {} };
      args.by.forEach((k, idx) => {
        obj[k] = keyParts[idx];
      });
      if (args._count) {
        for (const cKey of Object.keys(args._count)) {
          obj._count[cKey] = count;
        }
      }
      result.push(obj);
    }
    return result;
  }
}

// Stores for all entities
const userStore = new InProcessStore<any>('user');
const venueStore = new InProcessStore<any>('venue');
const eventListingStore = new InProcessStore<any>('eventListing');
const seatStore = new InProcessStore<any>('seat');
const bookingStore = new InProcessStore<any>('booking');
const waitlistEntryStore = new InProcessStore<any>('waitlistEntry');
const emailNotificationStore = new InProcessStore<any>('emailNotification');
const appNotificationStore = new InProcessStore<any>('appNotification');
const emailTemplateStore = new InProcessStore<any>('emailTemplate');
const systemConfigStore = new InProcessStore<any>('systemConfig');

const fallbackClient = {
  user: userStore,
  venue: venueStore,
  eventListing: eventListingStore,
  seat: seatStore,
  booking: bookingStore,
  waitlistEntry: waitlistEntryStore,
  emailNotification: emailNotificationStore,
  appNotification: appNotificationStore,
  emailTemplate: emailTemplateStore,
  systemConfig: systemConfigStore,
  $transaction: async (fn: (tx: any) => Promise<any>, _opts?: any) => {
    return await fn(fallbackClient);
  },
  $queryRaw: async () => []
};

// Proxy to delegate to real Postgres if available, or seamlessly fallback to in-process store
export const prisma: any = new Proxy(fallbackClient, {
  get(target, prop, receiver) {
    if (isPgConnected && realPrisma) {
      return realPrisma[prop];
    }
    return Reflect.get(target, prop, receiver);
  }
});

export default prisma;
