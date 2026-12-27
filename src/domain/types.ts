/**
 * Domain model. Every business record carries `shopId`, which is what the API
 * layer uses for shop-level isolation. These types map 1:1 to database tables.
 */
export type Lang = 'en' | 'ar';
/** Bilingual text entered by a shop or shipped with the app. */
export type L = { en: string; ar: string };
export type ID = string;

export type Role = 'customer' | 'owner' | 'employee';
export type NotifCategory = 'orders' | 'payments' | 'promos' | 'customers' | 'inventory' | 'reviews' | 'staff';

export interface User {
  id: ID;
  role: Role;
  name: string;
  email: string;
  phone: string;
  /** Salted hash. A real backend must own this (bcrypt/argon2). */
  passwordHash: string;
  avatar?: string;
  createdAt: number;
  verified: boolean;
  favorites: ID[];
  notifOff: NotifCategory[];
  twoFactor?: boolean;
}

export interface Address {
  id: ID;
  userId: ID;
  type: 'home' | 'work' | 'other';
  label: string;
  city: string;
  area: string;
  street: string;
  building: string;
  floor: string;
  apartment: string;
  landmark: string;
  instructions: string;
  lat?: number;
  lng?: number;
  isDefault: boolean;
}

export type PayMethod = 'cod' | 'cash_shop' | 'card' | 'instapay';
/** Only a gateway token and display data. Raw card numbers are never stored. */
export interface SavedCard {
  id: ID;
  userId: ID;
  brand: 'visa' | 'mastercard' | 'meeza';
  last4: string;
  expiry: string;
  holder: string;
  token: string;
  declines: boolean;
  isDefault: boolean;
}

export interface DayHours { open: boolean; from: string; to: string; breakFrom?: string; breakTo?: string }

export interface Workflow {
  /** Optional stages this shop uses. Mandatory ones are always present. */
  stages: OrderStatus[];
  allowSkip: boolean;
  notify: OrderStatus[];
}

export interface Shop {
  id: ID;
  ownerId: ID;
  status: 'draft' | 'published';
  setupStep: number;
  prefix: string;
  name: L;
  description: L;
  businessType: string;
  logo?: string;
  cover?: string;
  coverArt: number;
  phone: string;
  altPhone: string;
  email: string;
  country: string;
  city: string;
  area: string;
  street: string;
  building: string;
  directions: string;
  lat: number;
  lng: number;
  /** Index 0 = Sunday */
  hours: DayHours[];
  holidays: string[];
  pickup: boolean;
  delivery: boolean;
  dropoff: boolean;
  areas: string[];
  slots: string[];
  pickupFee: number;
  deliveryFee: number;
  freeDeliveryOver: number | null;
  minOrder: number;
  taxPercent: number;
  /** Flat handling fee per order, shown as "additional charges" at checkout. */
  extraFee: number;
  processingHours: number;
  payments: Record<PayMethod, boolean>;
  instapayAddress: string;
  autoAccept: boolean;
  /** Pauses new orders without unpublishing. */
  paused: boolean;
  /** Temporarily closed: visible, marked closed, no orders. */
  closed: boolean;
  workflow: Workflow;
  inventoryEnabled: boolean;
  notifOff: NotifCategory[];
  createdAt: number;
  sampleCatalog: boolean;
}

export interface Category {
  id: ID; shopId: ID; name: L; description: L; art: string; image?: string; order: number; active: boolean;
}

/** Which physical stage of the order timeline a service adds. */
export type ServiceStage = 'washing' | 'dry_cleaning' | 'ironing';
export interface Service {
  id: ID; shopId: ID; kind: string; name: L; description: L; icon: string; image?: string;
  stages: ServiceStage[]; hours: number; active: boolean; requirements: string; extraCharge: number;
}

export type Unit = 'piece' | 'kg' | 'sqm' | 'pair' | 'set' | 'panel' | 'fixed' | 'quote';

/** The heart of the marketplace: one row per product × service, owned by a shop. */
export interface PriceRule {
  id: ID; shopId: ID; productId: ID; serviceId: ID;
  enabled: boolean; unit: Unit;
  /** null only when unit is 'quote'. */
  price: number | null;
  hours: number | null;
  note: string;
}

export interface Variant { id: ID; name: L; delta: number }
export interface Addon { id: ID; name: L; price: number }

export interface Product {
  id: ID; shopId: ID; categoryId: ID | null; name: L; description: L; art: string; image?: string;
  active: boolean; archived: boolean; fabric: string; care: L; internalNotes: string;
  variants: Variant[]; addons: Addon[]; isSample: boolean; createdAt: number; updatedAt: number;
}

export interface PriceChange {
  id: ID; shopId: ID; productId: ID; serviceId: ID; from: number | null; to: number | null; unit: Unit; at: number; by: ID;
}

/** width/length for sqm, weight for kg. */
export interface Measure { width?: number; length?: number; weight?: number }

export interface CartLine {
  id: ID; productId: ID; serviceId: ID; qty: number; measure?: Measure;
  variantId?: ID; addonIds: ID[]; note: string; stain: string; quoteId?: ID;
}
export interface Cart { userId: ID; shopId: ID; lines: CartLine[]; couponCode?: string }

export type OrderStatus =
  | 'pending' | 'confirmed' | 'picked_up' | 'received' | 'processing'
  | 'washing' | 'dry_cleaning' | 'ironing' | 'quality_check' | 'ready'
  | 'out_for_delivery' | 'delivered' | 'cancelled' | 'rejected';

export type PayStatus = 'unpaid' | 'pending' | 'paid' | 'failed' | 'refunded';

/** Immutable snapshot of what was agreed. Never re-read from the catalog. */
export interface OrderItem {
  id: ID; productId: ID; serviceId: ID; productName: L; serviceName: L; art: string; image?: string;
  unit: Unit; qty: number; measure?: Measure; unitPrice: number;
  variant?: { name: L; delta: number }; addons: { name: L; price: number }[];
  extraCharge: number; discount: number; total: number;
  /** True until the shop confirms the real weight/size. */
  estimated: boolean; note: string; stain: string;
}

export interface Totals {
  subtotal: number; discount: number; pickupFee: number; deliveryFee: number; extra: number; tax: number; total: number;
}

export interface Order {
  id: ID; number: string; shopId: ID; shopName: L; customerId: ID; customerName: string; customerPhone: string;
  createdAt: number; updatedAt: number; status: OrderStatus; flow: OrderStatus[];
  items: OrderItem[]; totals: Totals; taxPercent: number;
  coupon?: { id: ID; code: string };
  inbound: 'pickup' | 'dropoff'; outbound: 'delivery' | 'collect';
  pickupAddress?: Address; deliveryAddress?: Address;
  pickupDate: string; pickupSlot: string; deliveryDate: string; deliverySlot: string;
  instructions: string; deliveryInstructions: string;
  payMethod: PayMethod; payStatus: PayStatus; payRef?: string;
  history: { status: OrderStatus; at: number; by: ID; note?: string }[];
  assignees: ID[]; notes: { id: ID; text: string; at: number; by: ID }[];
  eta: number; reason?: string;
}

export interface Task {
  id: ID; shopId: ID; orderId: ID; kind: 'pickup' | 'delivery'; date: string; slot: string;
  employeeId: ID | null; status: 'scheduled' | 'on_the_way' | 'done' | 'cancelled';
  attempts: { at: number; reason: string }[]; notes: string; doneAt?: number;
}

export interface Transaction {
  id: ID; number: string; shopId: ID; orderId: ID; customerId: ID; method: PayMethod;
  kind: 'payment' | 'refund'; amount: number; status: 'paid' | 'pending' | 'failed'; at: number; ref?: string;
}

export interface Expense { id: ID; shopId: ID; category: string; amount: number; date: number; note: string }

export type QuoteStatus = 'requested' | 'priced' | 'accepted' | 'declined' | 'ordered';
export interface Quote {
  id: ID; shopId: ID; customerId: ID; productId: ID; serviceId: ID; productName: L; serviceName: L;
  qty: number; description: string; images: string[]; status: QuoteStatus; price: number | null;
  shopNote: string; createdAt: number; pricedAt?: number;
}

export interface Coupon {
  id: ID; shopId: ID; code: string; description: L; type: 'percent' | 'fixed'; value: number;
  startAt: number; endAt: number; minOrder: number; maxDiscount: number | null;
  usageLimit: number | null; perCustomer: number | null; firstOrder: boolean;
  productIds: ID[]; serviceIds: ID[]; active: boolean;
}

export interface Review {
  id: ID; shopId: ID; orderId: ID; customerId: ID; customerName: string; rating: number;
  service: number; cleaning: number; delivery: number; text: string; images: string[]; at: number;
  reply?: { text: string; at: number };
}

export type NotifParams = Record<string, string | number | L>;
export interface Notification {
  id: ID; userId: ID; shopId?: ID; category: NotifCategory; key: string; params: NotifParams;
  at: number; read: boolean; link?: string;
}

export type Permission =
  | 'dashboard' | 'orders.view' | 'orders.process' | 'orders.manage' | 'catalog' | 'customers'
  | 'employees' | 'deliveries' | 'deliveries.assigned' | 'payments' | 'finance' | 'promotions'
  | 'inventory' | 'reviews' | 'reports' | 'settings';
export type JobRole = 'admin' | 'order_manager' | 'laundry' | 'delivery' | 'cashier';

export interface Employee {
  id: ID; shopId: ID; userId: ID; name: string; phone: string; email: string; role: JobRole;
  permissions: Permission[]; status: 'invited' | 'active' | 'inactive'; invitedVia: 'email' | 'sms' | 'whatsapp';
  lastActive?: number; createdAt: number;
}

export interface InventoryItem {
  id: ID; shopId: ID; name: L; category: string; qty: number; unit: string; min: number; updatedAt: number;
}
export interface StockMove {
  id: ID; shopId: ID; itemId: ID; kind: 'purchase' | 'usage' | 'adjust'; qty: number; balance: number;
  cost?: number; note: string; at: number; by: ID;
}

export interface CustomerNote { id: ID; shopId: ID; customerId: ID; text: string; at: number; by: ID }
export interface Ticket {
  id: ID; userId: ID; category: string; orderId?: ID; text: string; images: string[]; at: number; status: 'open' | 'closed';
}
export interface AuthSession { id: ID; userId: ID; device: string; at: number; current?: boolean }

export interface DB {
  users: User[]; addresses: Address[]; cards: SavedCard[]; shops: Shop[]; categories: Category[];
  services: Service[]; products: Product[]; prices: PriceRule[]; priceLog: PriceChange[];
  carts: Cart[]; orders: Order[]; tasks: Task[]; transactions: Transaction[]; expenses: Expense[];
  quotes: Quote[]; coupons: Coupon[]; reviews: Review[]; notifications: Notification[];
  employees: Employee[]; inventory: InventoryItem[]; moves: StockMove[]; customerNotes: CustomerNote[];
  tickets: Ticket[]; sessions: AuthSession[];
}
