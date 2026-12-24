import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  DRINK_LIST,
  ETHIOPIAN_TOUCHES,
  ORIGIN_LIST,
  type DrinkId,
  type OriginId,
} from './menu';
import type { PaymentMethod, PaymentStatus } from './payments';

export type UserRole = 'owner' | 'manager' | 'cashier' | 'barista';
export type OrderStatus =
  | 'new'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'rejected'
  | 'cancelled';

export interface StoreProduct {
  id: string;
  name: string;
  amharic: string;
  category: string;
  tagline: string;
  description: string;
  imageUrl: string;
  basePrice: number;
  prepMinutes: number;
  intensity: 1 | 2 | 3 | 4 | 5;
  caffeineMg: number;
  available: boolean;
  featured: boolean;
  archived: boolean;
  sortOrder: number;
  hasSize: boolean;
  hasShots: boolean;
  hasMilk: boolean;
  hasTemp: boolean;
  hasIce: boolean;
  isTraditional: boolean;
  notes: string[];
  stats: { body: number; sweetness: number; brightness: number; aroma: number };
}

export interface StoreOrigin {
  id: string;
  name: string;
  amharic: string;
  region: string;
  altitude: string;
  process: string;
  tasting: string;
  priceDelta: number;
  available: boolean;
  availableFor: DrinkId[];
  moodColor: string;
}

export interface StoreModifier {
  id: string;
  group: 'touch' | 'size' | 'shot' | 'milk';
  label: string;
  amharic: string;
  meaning: string;
  priceDelta: number;
  enabled: boolean;
  onlyTraditional: boolean;
}

export interface StoreOrderItem {
  productId: string;
  productNameSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
  details: string;
  customizations: Record<string, unknown>;
}

export interface StorePaymentRecord {
  id: string;
  provider: 'cash' | 'chapa_telebirr';
  txRef: string;
  amount: number;
  currency: 'ETB';
  status: PaymentStatus;
  verifiedAt?: string;
  createdAt: string;
}

export interface StoreOrder {
  id: string;
  code: string;
  customerName: string;
  customerPhone: string;
  pickupNote: string;
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  total: number;
  rejectionReason: string;
  items: StoreOrderItem[];
  payments: StorePaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  shopName: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  isAcceptingOrders: boolean;
  pauseMessage: string;
  cashEnabled: boolean;
  telebirrEnabled: boolean;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  entity: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface StoreInventoryItem {
  id: string;
  name: string;
  unit: string;
  stock: number;
  lowThreshold: number;
  unitCostEtb: number; // cost per unit in ETB for COGS calculation
  supplier: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: 'sale' | 'restock' | 'waste' | 'adjust';
  delta: number;
  resultingStock: number;
  note: string;
  createdAt: string;
}

export interface StoreExpense {
  id: string;
  label: string;
  category: 'Rent' | 'Utilities' | 'Staff' | 'Supplies' | 'Other';
  amountEtb: number;
  date: string;
  createdAt: string;
}

export interface StoreStaffUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
  active: boolean;
  createdAt: string;
}

export interface DataSnapshot {
  products: StoreProduct[];
  origins: StoreOrigin[];
  modifiers: StoreModifier[];
  orders: StoreOrder[];
  settings: StoreSettings;
  auditLogs: AuditLog[];
  inventory?: StoreInventoryItem[];
  stockMovements?: StockMovement[];
  expenses?: StoreExpense[];
  staffUsers?: StoreStaffUser[];
}

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? path.join('/tmp', 'aybuna-data') : path.join(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'aybuna.json');

// In-memory cache keeps demo state responsive inside a warm serverless container
const globalCache = globalThis as unknown as { __aybunaStore?: DataSnapshot };

function seedData(): DataSnapshot {
  const now = new Date().toISOString();
  const products: StoreProduct[] = DRINK_LIST.map((d, i) => ({
    id: d.id,
    name: d.name,
    amharic: d.amharic,
    category: d.isTraditional ? 'Traditional Coffee' : 'Espresso & Cold',
    tagline: d.tagline,
    description: d.description,
    imageUrl: d.image,
    basePrice: d.basePrice,
    prepMinutes: d.isTraditional ? 8 : 5,
    intensity: d.baseIntensity,
    caffeineMg: d.baseCaffeineMg,
    available: true,
    featured: d.id === 'buna' || d.id === 'mac',
    archived: false,
    sortOrder: i,
    hasSize: d.hasSize,
    hasShots: d.hasShots,
    hasMilk: d.hasMilk,
    hasTemp: d.hasTemp,
    hasIce: d.hasIce,
    isTraditional: d.isTraditional,
    notes: [...d.notes],
    stats: { ...d.stats },
  }));

  const origins: StoreOrigin[] = ORIGIN_LIST.map((o) => ({
    id: o.id,
    name: o.name,
    amharic: o.amharic,
    region: o.region,
    altitude: o.altitude,
    process: o.process,
    tasting: o.tasting,
    priceDelta: o.priceDelta,
    available: true,
    availableFor: [...o.availableFor],
    moodColor: o.moodColor,
  }));

  const modifiers: StoreModifier[] = [
    ...ETHIOPIAN_TOUCHES.map((t) => ({
      id: t.id,
      group: 'touch' as const,
      label: t.label,
      amharic: t.amharic,
      meaning: t.meaning,
      priceDelta: t.priceDelta,
      enabled: true,
      onlyTraditional: t.id !== 'spice',
    })),
    {
      id: 'size_small',
      group: 'size',
      label: 'Small size',
      amharic: '',
      meaning: 'Compact cup',
      priceDelta: -10,
      enabled: true,
      onlyTraditional: false,
    },
    {
      id: 'size_large',
      group: 'size',
      label: 'Large size',
      amharic: '',
      meaning: 'Generous cup',
      priceDelta: 20,
      enabled: true,
      onlyTraditional: false,
    },
    {
      id: 'extra_shot',
      group: 'shot',
      label: 'Extra espresso shot',
      amharic: '',
      meaning: 'Per additional shot',
      priceDelta: 20,
      enabled: true,
      onlyTraditional: false,
    },
    {
      id: 'oat_milk',
      group: 'milk',
      label: 'Oat milk',
      amharic: '',
      meaning: 'Plant-based alternative',
      priceDelta: 25,
      enabled: true,
      onlyTraditional: false,
    },
  ];

  // Seed two realistic sample orders so the Admin Overview & Kitchen Queue feel alive immediately
  const sampleOrders: StoreOrder[] = [
    {
      id: crypto.randomUUID(),
      code: 'AB-1041',
      customerName: 'Selamawit',
      customerPhone: '+251 911 234 567',
      pickupNote: 'Warm porcelain if possible',
      orderStatus: 'preparing',
      paymentMethod: 'cash',
      paymentStatus: 'cash_due',
      subtotal: 90,
      total: 90,
      rejectionReason: '',
      items: [
        {
          productId: 'buna',
          productNameSnapshot: 'Traditional Buna',
          unitPriceSnapshot: 45,
          quantity: 2,
          lineTotal: 90,
          details: 'Spiced · 1 sugar',
          customizations: { origin: 'house', spice: true, sugar: 1 },
        },
      ],
      payments: [
        {
          id: crypto.randomUUID(),
          provider: 'cash',
          txRef: 'CASH-AB-1041-INIT',
          amount: 90,
          currency: 'ETB',
          status: 'cash_due',
          createdAt: now,
        },
      ],
      createdAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
    },
    {
      id: crypto.randomUUID(),
      code: 'AB-1042',
      customerName: 'Dawit',
      customerPhone: '+251 912 876 543',
      pickupNote: '',
      orderStatus: 'new',
      paymentMethod: 'telebirr',
      paymentStatus: 'pending',
      subtotal: 150,
      total: 150,
      rejectionReason: '',
      items: [
        {
          productId: 'latte',
          productNameSnapshot: 'Latte',
          unitPriceSnapshot: 150,
          quantity: 1,
          lineTotal: 150,
          details: 'Sidamo · Medium · 2 shots · Oat · 1 sugar',
          customizations: { origin: 'sidamo', size: 'Regular', shots: 2, milk: 'Oat', sugar: 1 },
        },
      ],
      payments: [
        {
          id: crypto.randomUUID(),
          provider: 'chapa_telebirr',
          txRef: 'CHAPA-TEST-AB-1042',
          amount: 150,
          currency: 'ETB',
          status: 'pending',
          createdAt: now,
        },
      ],
      createdAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
      updatedAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
    },
  ];

  const settings: StoreSettings = {
    shopName: 'Ay Buna Roastery',
    address: 'Bole Medhanialem, Addis Ababa',
    phone: '+251 911 000 000',
    openTime: '07:00',
    closeTime: '20:00',
    isAcceptingOrders: true,
    pauseMessage: 'Online orders are briefly paused. Please visit us at the counter.',
    cashEnabled: true,
    telebirrEnabled: true,
    updatedAt: now,
  };

  const auditLogs: AuditLog[] = [
    {
      id: crypto.randomUUID(),
      actorEmail: 'owner@aybuna.local',
      actorRole: 'owner',
      action: 'system.seeded',
      entity: 'store',
      entityId: 'demo',
      details: 'Initialized Ay Buna operational workspace with sample menu and orders.',
      createdAt: now,
    },
  ];

  return {
    products,
    origins,
    modifiers,
    orders: sampleOrders,
    settings,
    auditLogs,
    inventory: defaultInventory(),
    stockMovements: [],
    expenses: defaultExpenses(),
  };
}

export function defaultInventory(): StoreInventoryItem[] {
  const now = new Date().toISOString();
  return [
    { id: 'beans', name: 'Roasted Ethiopian Coffee Beans', unit: 'kg', stock: 14.5, lowThreshold: 4, unitCostEtb: 650, supplier: 'Gedeb Highlands Co-op', updatedAt: now },
    { id: 'dairy_milk', name: 'Fresh Dairy Milk', unit: 'L', stock: 18, lowThreshold: 5, unitCostEtb: 95, supplier: 'Addis Fresh Dairy', updatedAt: now },
    { id: 'oat_milk', name: 'Barista Oat Milk', unit: 'L', stock: 3.2, lowThreshold: 4, unitCostEtb: 280, supplier: 'Specialty Imports ET', updatedAt: now },
    { id: 'sugar', name: 'White Sugar', unit: 'kg', stock: 9.5, lowThreshold: 3, unitCostEtb: 120, supplier: 'Wonji Sugar', updatedAt: now },
    { id: 'spice', name: 'Cardamom & Clove (ቅመም)', unit: 'kg', stock: 1.4, lowThreshold: 0.5, unitCostEtb: 1100, supplier: 'Merkato Spice Traders', updatedAt: now },
    { id: 'herb', name: 'Fresh Tena Adam (ጤና አዳም)', unit: 'bunches', stock: 6, lowThreshold: 4, unitCostEtb: 35, supplier: 'Local Morning Market', updatedAt: now },
    { id: 'cups', name: 'Takeaway / Paper Cups', unit: 'pcs', stock: 140, lowThreshold: 40, unitCostEtb: 8, supplier: 'EthioPack', updatedAt: now },
  ];
}

export function defaultExpenses(): StoreExpense[] {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  return [
    { id: crypto.randomUUID(), label: 'Charcoal & Frankincense (Etan)', category: 'Supplies', amountEtb: 180, date: today, createdAt: now },
    { id: crypto.randomUUID(), label: 'Fresh Chefe grass & Adey flowers', category: 'Supplies', amountEtb: 60, date: today, createdAt: now },
  ];
}

export function hashPassword(password: string, salt?: string): string {
  const s = salt || crypto.randomBytes(12).toString('hex');
  const derived = crypto.scryptSync(password, s, 32).toString('hex');
  return `${s}:${derived}`;
}

export function verifyPasswordHash(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function defaultStaffUsers(): StoreStaffUser[] {
  if (process.env.NODE_ENV === 'production' && process.env.ADMIN_PASSWORD) {
    return [];
  }
  const now = new Date().toISOString();
  return [
    {
      id: 'staff-manager',
      email: 'manager@aybuna.local',
      name: 'Abebe (Manager)',
      role: 'manager',
      passwordHash: hashPassword('manager2026'),
      active: true,
      createdAt: now,
    },
    {
      id: 'staff-cashier',
      email: 'cashier@aybuna.local',
      name: 'Sara (Cashier)',
      role: 'cashier',
      passwordHash: hashPassword('cashier2026'),
      active: true,
      createdAt: now,
    },
    {
      id: 'staff-barista',
      email: 'barista@aybuna.local',
      name: 'Dawit (Barista)',
      role: 'barista',
      passwordHash: hashPassword('barista2026'),
      active: true,
      createdAt: now,
    },
  ];
}

// Automatically ensure inventory, expenses & staffUsers exist when loading older .data/aybuna.json files
export function ensurePhase3Data(store: DataSnapshot): DataSnapshot {
  if (!store.inventory || store.inventory.length === 0) store.inventory = defaultInventory();
  if (!store.stockMovements) store.stockMovements = [];
  if (!store.expenses) store.expenses = defaultExpenses();
  if (!store.staffUsers) store.staffUsers = defaultStaffUsers();
  return store;
}

// Recipe-based automatic stock deduction whenever a customer places an order
export function deductRecipeStock(store: DataSnapshot, order: StoreOrder) {
  ensurePhase3Data(store);
  const inv = store.inventory!;
  const movs = store.stockMovements!;
  const byId = (id: string) => inv.find((i) => i.id === id);

  const take = (id: string, qty: number, note: string) => {
    const item = byId(id);
    if (!item || qty <= 0) return;
    item.stock = Math.max(0, Number((item.stock - qty).toFixed(2)));
    item.updatedAt = new Date().toISOString();
    movs.unshift({
      id: crypto.randomUUID(),
      itemId: item.id,
      itemName: item.name,
      type: 'sale',
      delta: -Number(qty.toFixed(2)),
      resultingStock: item.stock,
      note,
      createdAt: item.updatedAt,
    });
  };

  for (const line of order.items) {
    const c = line.customizations as Record<string, unknown>;
    const q = line.quantity;
    const shots = Number(c.shots) || 1;
    const isBuna = line.productId === 'buna';
    const beanPerCup = isBuna ? 0.015 : 0.018 * shots;
    take('beans', beanPerCup * q, `Order ${order.code}: ${q}× ${line.productNameSnapshot}`);

    if (!isBuna) {
      const milkAmt = line.productId === 'mac' ? 0.08 : 0.22;
      take(c.milk === 'Oat' ? 'oat_milk' : 'dairy_milk', milkAmt * q, `Order ${order.code}`);
      take('cups', q, `Order ${order.code}`);
    }

    const sugarSpoons = Number(c.sugar) || 0;
    if (sugarSpoons > 0) take('sugar', 0.008 * sugarSpoons * q, `Order ${order.code}`);
    if (c.spice) take('spice', 0.004 * q, `Order ${order.code}`);
    if (c.herb) take('herb', 0.1 * q, `Order ${order.code}`);
  }

  store.stockMovements = movs.slice(0, 120);
}

// Compute estimated ingredient COGS for an order based on current recipe unit costs
export function estimateOrderCogs(store: DataSnapshot, order: StoreOrder): number {
  const inv = store.inventory || defaultInventory();
  const cost = (id: string) => inv.find((i) => i.id === id)?.unitCostEtb ?? 0;
  let total = 0;
  for (const line of order.items) {
    const c = line.customizations as Record<string, unknown>;
    const q = line.quantity;
    const shots = Number(c.shots) || 1;
    const isBuna = line.productId === 'buna';
    total += (isBuna ? 0.015 : 0.018 * shots) * cost('beans') * q;
    if (!isBuna) {
      const milkAmt = line.productId === 'mac' ? 0.08 : 0.22;
      total += milkAmt * cost(c.milk === 'Oat' ? 'oat_milk' : 'dairy_milk') * q;
      total += cost('cups') * q;
    }
    const sugarSpoons = Number(c.sugar) || 0;
    if (sugarSpoons > 0) total += 0.008 * sugarSpoons * cost('sugar') * q;
    if (c.spice) total += 0.004 * cost('spice') * q;
    if (c.herb) total += 0.1 * cost('herb') * q;
  }
  return Math.round(total);
}

export function readStore(): DataSnapshot {
  if (IS_VERCEL && globalCache.__aybunaStore) {
    return ensurePhase3Data(globalCache.__aybunaStore);
  }
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const initial = seedData();
      try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
      } catch {
        // Read-only filesystem fallback — continue safely in memory
      }
      globalCache.__aybunaStore = initial;
      return initial;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = ensurePhase3Data(JSON.parse(raw) as DataSnapshot);
    globalCache.__aybunaStore = parsed;
    return parsed;
  } catch {
    const fallback = seedData();
    globalCache.__aybunaStore = fallback;
    return fallback;
  }
}

export function writeStore(data: DataSnapshot): void {
  globalCache.__aybunaStore = data;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    // On serverless read-only environments, keep changes alive in memory cache
    if (!IS_VERCEL) {
      console.error('Failed to persist Ay Buna store:', err);
    }
  }
}

export function appendAudit(
  store: DataSnapshot,
  actor: { email: string; role: UserRole },
  action: string,
  entity: string,
  entityId: string,
  details: string,
) {
  store.auditLogs.unshift({
    id: crypto.randomUUID(),
    actorEmail: actor.email,
    actorRole: actor.role,
    action,
    entity,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
  store.auditLogs = store.auditLogs.slice(0, 100);
}

export function computeLiveUnitPrice(
  store: DataSnapshot,
  cfg: {
    d: string;
    size?: string;
    shots?: number;
    milk?: string;
    origin?: string;
    spice?: boolean;
  },
): { unitPrice: number; productName: string; available: boolean } {
  const product = store.products.find((p) => p.id === cfg.d && !p.archived);
  if (!product) return { unitPrice: 0, productName: cfg.d, available: false };

  let total = product.basePrice;

  if (cfg.origin && cfg.origin !== 'house') {
    const orig = store.origins.find((o) => o.id === cfg.origin);
    if (orig && orig.available && orig.availableFor.includes(product.id as DrinkId)) {
      total += orig.priceDelta;
    }
  }

  const modMap = new Map(store.modifiers.map((m) => [m.id, m]));
  if (!product.isTraditional) {
    if (cfg.size === 'Small') total += modMap.get('size_small')?.priceDelta ?? -10;
    if (cfg.size === 'Large') total += modMap.get('size_large')?.priceDelta ?? 20;
    const shots = cfg.shots ?? 1;
    if (shots > 1) total += (shots - 1) * (modMap.get('extra_shot')?.priceDelta ?? 20);
    if (cfg.milk === 'Oat') total += modMap.get('oat_milk')?.priceDelta ?? 25;
  }

  if (cfg.spice) {
    const spiceMod = modMap.get('spice');
    if (!spiceMod || spiceMod.enabled) {
      total += spiceMod?.priceDelta ?? 10;
    }
  }

  return { unitPrice: Math.max(1, total), productName: product.name, available: product.available };
}

export function makeOrderCode(): string {
  const num = 1050 + Math.floor(Math.random() * 8900);
  return `AB-${num}`;
}

export function isValidOriginId(id: string): id is OriginId {
  return ['yirgacheffe', 'sidamo', 'harar', 'guji', 'limu'].includes(id);
}
