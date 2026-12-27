import { availableSlots, buildFlow, toISO } from '@/domain/orders';
import { evaluateCoupon, orderTotals, resolveLine, round2, usesQty } from '@/domain/pricing';
import { ROLE_PRESETS } from '@/domain/authz';
import type { Address, CartLine, DB, Employee, JobRole, Order, OrderStatus, PayMethod, Shop, Task, Transaction, User } from '@/domain/types';
import { hashPassword } from '@/lib/ids';
import { areaOf } from './areas';
import { blankShop, defaultHours, makeCatalog } from './factory';

export const DEMO_PASSWORD = 'Demo@123';
/** Shown on the sign-in screen so every role can be tried in one tap. */
export const DEMO_ACCOUNTS = [
  { key: 'customer', email: 'mohamed@demo.com' }, { key: 'owner', email: 'owner@demo.com' }, { key: 'owner2', email: 'sara@demo.com' },
  { key: 'laundry', email: 'laundry@demo.com' }, { key: 'delivery', email: 'delivery@demo.com' }, { key: 'cashier', email: 'cashier@demo.com' },
] as const;

function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const H = 3600000, D = 24 * H;

export function seed(now = Date.now()): DB {
  const r = rng(20260);
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)];
  const db: DB = {
    users: [], addresses: [], cards: [], shops: [], categories: [], services: [], products: [], prices: [], priceLog: [], carts: [], orders: [],
    tasks: [], transactions: [], expenses: [], quotes: [], coupons: [], reviews: [], notifications: [], employees: [], inventory: [], moves: [],
    customerNotes: [], tickets: [], sessions: [],
  };
  const user = (id: string, role: User['role'], name: string, email: string, phone: string, ago = 200): User => {
    const u: User = { id, role, name, email, phone, passwordHash: hashPassword(id, DEMO_PASSWORD), createdAt: now - ago * D, verified: true, favorites: [], notifOff: [] };
    db.users.push(u);
    return u;
  };

  // --- people -------------------------------------------------------------
  const me = user('u_mohamed', 'customer', 'Mohamed Adel', 'mohamed@demo.com', '+201001234567');
  const names = ['Nour Hassan', 'Youssef Kamal', 'Mariam Fathy', 'Omar Sherif', 'Salma Tarek', 'Karim Mostafa', 'Hana Ibrahim', 'Amr Khaled', 'Dina Samir', 'Tamer Nabil', 'Farida Ashraf', 'Hossam Zaki', 'Laila Magdy', 'Ziad Emad', 'Rana Wael', 'Sherif Gamal'];
  const others = names.map((n, i) => user(`u_c${i}`, 'customer', n, `${n.toLowerCase().replace(' ', '.')}@example.com`, `+2010${String(20000000 + i * 1357911).slice(0, 8)}`, 160 - i * 9));
  user('u_owner', 'owner', 'Ahmed Mansour', 'owner@demo.com', '+201112223344');
  user('u_sara', 'owner', 'Sara Lotfy', 'sara@demo.com', '+201223334455');
  user('u_hany', 'owner', 'Hany Roushdy', 'hany@demo.com', '+201554445566');

  // --- addresses ----------------------------------------------------------
  const address = (id: string, userId: string, area: string, o: Partial<Address> = {}): Address => {
    const a = areaOf(area)!;
    const x: Address = {
      id, userId, type: 'home', label: '', city: a.city, area, street: pick(['90th Street', 'Abbas El Akkad St', 'Road 9', 'El Nozha St', 'Makram Ebeid St', 'El Thawra St']),
      building: String(1 + Math.floor(r() * 80)), floor: String(1 + Math.floor(r() * 9)), apartment: String(1 + Math.floor(r() * 24)), landmark: '', instructions: '',
      lat: a.lat + (r() - 0.5) * 0.02, lng: a.lng + (r() - 0.5) * 0.02, isDefault: true, ...o,
    };
    db.addresses.push(x);
    return x;
  };
  address('a_home', me.id, 'nasr_city', { street: 'Abbas El Akkad St', building: '24', floor: '5', apartment: '12', landmark: 'Next to City Stars', instructions: 'Ring the bell twice' });
  address('a_work', me.id, 'new_cairo', { type: 'work', street: '90th Street', building: '7', floor: '3', apartment: '31', isDefault: false });
  const covered = ['nasr_city', 'heliopolis', 'new_cairo', 'maadi'];
  others.forEach((u, i) => address(`a_c${i}`, u.id, covered[i % 4]));
  db.cards.push({ id: 'card_1', userId: me.id, brand: 'visa', last4: '4242', expiry: '08/29', holder: 'MOHAMED ADEL', token: 'tok_demo_visa', declines: false, isDefault: true });

  // --- shops --------------------------------------------------------------
  const CLOTHES = ['tshirt', 'shirt', 'trousers', 'jeans', 'jacket'];
  const FORMAL = ['suit', 'dress', 'abaya', 'coat'];
  const HOME = ['blanket', 'duvet', 'pillow', 'curtain'];
  const FLOOR = ['carpet', 'rug', 'mat'];
  const addShop = (s: Shop, products: string[], services: string[], factor: number, overrides?: Record<string, number>) => {
    db.shops.push(s);
    const c = makeCatalog(s.id, products, services, { now: now - 30 * D, factor, overrides });
    db.services.push(...c.services); db.products.push(...c.products); db.prices.push(...c.prices); db.categories.push(...c.categories);
  };
  const base = { status: 'published' as const, setupStep: 9 };
  addShop(blankShop('sh_fresh', 'u_owner', {
    ...base, prefix: 'FC', name: { en: 'Fresh Care Laundry', ar: 'فريش كير للغسيل' },
    description: { en: 'Neighbourhood laundry with same-week pickup and delivery. Clothes, bedding and curtains handled by a team of eight.', ar: 'مغسلة الحي مع استلام وتوصيل خلال الأسبوع. ملابس ومفروشات وستائر على يد فريق من ثمانية أفراد.' },
    businessType: 'multi', coverArt: 0, phone: '+20224011200', altPhone: '+201112223344', email: 'hello@freshcare.example', area: 'nasr_city', street: 'Makram Ebeid St', building: '18', directions: 'Behind the metro market',
    hours: defaultHours('08:00', '23:00'), areas: ['nasr_city', 'heliopolis', 'new_cairo', 'maadi'], pickupFee: 15, deliveryFee: 20, freeDeliveryOver: 400, minOrder: 60, processingHours: 36,
    payments: { cod: true, cash_shop: true, card: true, instapay: true }, instapayAddress: 'freshcare@instapay', lat: 30.0585, lng: 31.3405, createdAt: now - 190 * D,
  }), [...CLOTHES, ...FORMAL, ...HOME, 'carpet', 'mat', 'shoes', 'basket'], ['washing', 'ironing', 'dry_cleaning', 'wash_iron', 'wash_fold', 'carpet', 'deep_cleaning', 'curtain', 'blanket', 'shoes', 'special', 'stain'], 1);
  addShop(blankShop('sh_blue', 'u_sara', {
    ...base, prefix: 'BW', name: { en: 'Blue Wash', ar: 'بلو ووش' },
    description: { en: 'Fast everyday washing and ironing in Heliopolis. Shirts ready the next day.', ar: 'غسيل ومكوة سريعة في مصر الجديدة. القمصان جاهزة في اليوم التالي.' },
    businessType: 'laundry', coverArt: 1, phone: '+20224170033', email: 'team@bluewash.example', area: 'heliopolis', street: 'El Thawra St', building: '55', hours: defaultHours('09:00', '22:00', [5]),
    areas: ['heliopolis', 'nasr_city'], pickupFee: 10, deliveryFee: 10, freeDeliveryOver: 250, minOrder: 40, processingHours: 24, payments: { cod: true, cash_shop: true, card: false, instapay: true }, instapayAddress: 'bluewash@instapay', lat: 30.0925, lng: 31.3255, createdAt: now - 150 * D,
  }), [...CLOTHES, 'abaya', 'basket', 'pillow'], ['washing', 'ironing', 'wash_iron', 'wash_fold'], 0.8, { 'tshirt.ironing': 10, 'shirt.ironing': 15 });
  addShop(blankShop('sh_clean', 'u_owner', {
    ...base, prefix: 'CH', name: { en: 'Clean House', ar: 'كلين هاوس' },
    description: { en: 'Carpets, curtains and bedding. We collect, wash, dry fully and re-hang.', ar: 'سجاد وستائر ومفروشات. نستلم ونغسل ونجفف بالكامل ونعيد التركيب.' },
    businessType: 'carpets', coverArt: 2, phone: '+20225190440', email: 'care@cleanhouse.example', area: 'maadi', street: 'Road 9', building: '102', hours: defaultHours('10:00', '20:00', [5]),
    areas: ['maadi', 'new_cairo', 'nasr_city', 'mokattam'], pickupFee: 30, deliveryFee: 30, freeDeliveryOver: 900, minOrder: 150, processingHours: 72, extraFee: 10, payments: { cod: true, cash_shop: false, card: true, instapay: true }, instapayAddress: 'cleanhouse@instapay', lat: 29.9620, lng: 31.2600, createdAt: now - 120 * D,
  }), [...FLOOR, ...HOME], ['carpet', 'deep_cleaning', 'curtain', 'blanket', 'washing', 'stain'], 1.1);
  addShop(blankShop('sh_premium', 'u_hany', {
    ...base, prefix: 'PD', name: { en: 'Premium Dry Clean', ar: 'بريميوم دراي كلين' },
    description: { en: 'Specialist dry cleaning for suits, evening wear and leather in New Cairo.', ar: 'دراي كلين متخصص للبدل وفساتين السهرة والجلود في القاهرة الجديدة.' },
    businessType: 'dry_clean', coverArt: 3, phone: '+20226140090', email: 'desk@premiumdry.example', area: 'new_cairo', street: '90th Street', building: '210', hours: defaultHours('10:00', '23:00'),
    areas: ['new_cairo', 'nasr_city', 'heliopolis'], pickupFee: 25, deliveryFee: 25, freeDeliveryOver: 600, minOrder: 100, processingHours: 48, taxPercent: 14, payments: { cod: true, cash_shop: true, card: true, instapay: false }, lat: 30.0275, lng: 31.4650, createdAt: now - 140 * D,
  }), ['shirt', 'trousers', 'jacket', ...FORMAL, 'bag', 'shoes'], ['dry_cleaning', 'ironing', 'special', 'leather', 'bags'], 1.4);
  addShop(blankShop('sh_makwa', 'u_hany', {
    ...base, prefix: 'MX', name: { en: 'Makwa Express', ar: 'مكوة إكسبريس' },
    description: { en: 'Ironing only, done properly. Drop off in the morning, collect in the evening.', ar: 'مكوة فقط ولكن بإتقان. سلّم الصبح واستلم المغرب.' },
    businessType: 'ironing', coverArt: 4, phone: '+20223580011', email: 'hi@makwaexpress.example', area: 'maadi', street: 'El Nasr St', building: '9', hours: defaultHours('08:00', '21:00', [5]), pickup: false, delivery: false,
    areas: ['maadi'], pickupFee: 0, deliveryFee: 0, minOrder: 0, processingHours: 8, payments: { cod: false, cash_shop: true, card: false, instapay: false }, lat: 29.9700, lng: 31.2700, createdAt: now - 60 * D,
  }), ['tshirt', 'shirt', 'trousers', 'jeans', 'suit', 'dress', 'abaya'], ['ironing'], 0.75);
  me.favorites = ['sh_fresh', 'sh_premium'];

  // --- employees ----------------------------------------------------------
  const emp = (id: string, shopId: string, name: string, email: string, role: JobRole, phone: string, status: Employee['status'] = 'active') => {
    user(`u_${id}`, 'employee', name, email, phone, 100);
    db.employees.push({ id, shopId, userId: `u_${id}`, name, email, phone, role, permissions: [...ROLE_PRESETS[role]], status, invitedVia: 'whatsapp', lastActive: status === 'active' ? now - Math.floor(r() * 9) * H : undefined, createdAt: now - 100 * D });
  };
  emp('e_mona', 'sh_fresh', 'Mona Saad', 'manager@demo.com', 'order_manager', '+201000001101');
  emp('e_ali', 'sh_fresh', 'Ali Ramadan', 'laundry@demo.com', 'laundry', '+201000001102');
  emp('e_hassan', 'sh_fresh', 'Hassan Reda', 'delivery@demo.com', 'delivery', '+201000001103');
  emp('e_noha', 'sh_fresh', 'Noha Adly', 'cashier@demo.com', 'cashier', '+201000001104');
  emp('e_samir', 'sh_fresh', 'Samir Fouad', 'samir@demo.com', 'delivery', '+201000001105');
  emp('e_reem', 'sh_fresh', 'Reem Atef', 'reem@demo.com', 'laundry', '+201000001106', 'inactive');
  emp('e_walid', 'sh_blue', 'Walid Sami', 'walid@demo.com', 'delivery', '+201000001107');
  emp('e_ragab', 'sh_clean', 'Ragab Ezzat', 'ragab@demo.com', 'delivery', '+201000001108');

  // --- coupons ------------------------------------------------------------
  const coupon = (id: string, shopId: string, code: string, en: string, ar: string, o: object) => db.coupons.push({
    id, shopId, code, description: { en, ar }, type: 'percent', value: 10, startAt: now - 40 * D, endAt: now + 30 * D, minOrder: 0, maxDiscount: null, usageLimit: null, perCustomer: null, firstOrder: false, productIds: [], serviceIds: [], active: true, ...o,
  });
  coupon('cp_fresh20', 'sh_fresh', 'FRESH20', '20% off, up to 60 EGP', 'خصم ٢٠٪ بحد أقصى ٦٠ جنيه', { value: 20, minOrder: 150, maxDiscount: 60, usageLimit: 200 });
  coupon('cp_welcome', 'sh_fresh', 'WELCOME', '30 EGP off your first order', 'خصم ٣٠ جنيه على أول طلب', { type: 'fixed', value: 30, minOrder: 100, firstOrder: true, perCustomer: 1 });
  coupon('cp_iron', 'sh_fresh', 'IRON15', '15% off ironing', 'خصم ١٥٪ على المكوة', { value: 15, serviceIds: ['sh_fresh_s_ironing'], perCustomer: 3 });
  coupon('cp_winter', 'sh_fresh', 'WINTER', '40 EGP off blankets', 'خصم ٤٠ جنيه على البطاطين', { type: 'fixed', value: 40, startAt: now - 90 * D, endAt: now - 45 * D, productIds: ['sh_fresh_p_blanket'] });
  coupon('cp_spring', 'sh_fresh', 'SPRING25', '25% off curtains', 'خصم ٢٥٪ على الستائر', { value: 25, startAt: now + 14 * D, endAt: now + 44 * D, productIds: ['sh_fresh_p_curtain'] });
  coupon('cp_blue', 'sh_blue', 'BLUE10', '10% off everything', 'خصم ١٠٪ على كل الخدمات', { value: 10, minOrder: 80 });

  // --- orders -------------------------------------------------------------
  const seq: Record<string, number> = {};
  const makeOrder = (shopId: string, c: User, created: number, target: OrderStatus, o: { lines?: CartLine[]; pay?: PayMethod; couponId?: string; collect?: boolean } = {}): Order => {
    const shop = db.shops.find((s) => s.id === shopId)!;
    const products = db.products.filter((p) => p.shopId === shopId);
    const prices = db.prices.filter((p) => p.shopId === shopId);
    const services = db.services.filter((s) => s.shopId === shopId);
    const lines: CartLine[] = o.lines ?? Array.from({ length: 1 + Math.floor(r() * 3) }, (_, i) => {
      const rule = pick(prices.filter((x) => x.unit !== 'quote'));
      return {
        id: `l${i}`, productId: rule.productId, serviceId: rule.serviceId, qty: usesQty(rule.unit) ? (rule.unit === 'sqm' ? 1 : 1 + Math.floor(r() * 4)) : 1,
        measure: rule.unit === 'sqm' ? { width: 2, length: pick([2, 3, 4]) } : rule.unit === 'kg' ? { weight: 3 + Math.floor(r() * 6) } : undefined, addonIds: [], note: '', stain: '',
      };
    });
    const items = lines.map((l, i) => {
      const x = resolveLine(l, { products, services, prices });
      if (!x.ok) throw new Error(`seed line ${l.productId}/${l.serviceId}: ${x.problem}`);
      return { id: `i${i}`, ...x.item };
    });
    const inbound = shop.pickup && !o.collect ? 'pickup' : 'dropoff';
    const outbound = shop.delivery && !o.collect ? 'delivery' : 'collect';
    const cp = db.coupons.find((x) => x.id === o.couponId);
    const ev = cp ? evaluateCoupon({ ...cp, startAt: 0 }, items, { total: 0, byCustomer: 0, customerOrders: 0 }, created) : undefined;
    if (ev?.ok) items.forEach((it, i) => { it.discount = ev.perItem[i]; });
    const totals = orderTotals({ items, discount: ev?.ok ? ev.amount : 0, extra: shop.extraFee, inbound, outbound, shop });
    const flow = buildFlow(shop.workflow, services.filter((s) => items.some((i) => i.serviceId === s.id)).flatMap((s) => s.stages), inbound, outbound);
    const reached = target === 'cancelled' || target === 'rejected' ? (target === 'cancelled' ? flow.slice(0, 2) : flow.slice(0, 1)) : flow.slice(0, flow.indexOf(target) + 1);
    const pickupDay = toISO(created + D);
    const deliveryDay = toISO(created + (shop.processingHours + 36) * H);
    const slotFor = (d: string) => { const s = availableSlots(shop, d, new Date(created)); return s.length ? pick(s) : shop.slots[1]; };
    const span = Math.max(1, Math.min(now - created - 10 * 60000, 3 * D));
    const history = reached.map((status, i) => ({ status, at: created + Math.round((span * i) / Math.max(1, reached.length - 1 || 1)), by: i === 0 ? c.id : shop.ownerId }));
    if (target === 'cancelled') history.push({ status: 'cancelled', at: history.at(-1)!.at + H, by: c.id });
    if (target === 'rejected') history.push({ status: 'rejected', at: created + 2 * H, by: shop.ownerId });
    seq[shopId] = (seq[shopId] ?? 1000) + 1;
    const addr = db.addresses.find((a) => a.userId === c.id && a.isDefault)!;
    const methods = (Object.keys(shop.payments) as PayMethod[]).filter((m) => shop.payments[m] && (outbound === 'delivery' ? m !== 'cash_shop' : m !== 'cod'));
    const method = o.pay ?? pick(methods);
    const dead = target === 'cancelled' || target === 'rejected';
    const prepaid = method === 'card' || (method === 'instapay' && target !== 'pending');
    const paid = target === 'delivered' || (prepaid && !dead);
    const id = `o_${shopId}_${seq[shopId]}`;
    const order: Order = {
      id, number: `${shop.prefix}-${seq[shopId]}`, shopId, shopName: shop.name, customerId: c.id, customerName: c.name, customerPhone: c.phone, createdAt: created, updatedAt: history.at(-1)!.at,
      status: target, flow, items: items.map((i) => ({ ...i, estimated: i.estimated && !reached.includes('received') })), totals, taxPercent: shop.taxPercent, coupon: ev?.ok && cp ? { id: cp.id, code: cp.code } : undefined, inbound, outbound,
      pickupAddress: inbound === 'pickup' ? addr : undefined, deliveryAddress: outbound === 'delivery' ? addr : undefined, pickupDate: pickupDay, pickupSlot: slotFor(pickupDay), deliveryDate: deliveryDay, deliverySlot: slotFor(deliveryDay),
      instructions: '', deliveryInstructions: '', payMethod: method, payStatus: dead ? (prepaid ? 'refunded' : 'unpaid') : paid ? 'paid' : method === 'instapay' ? 'pending' : 'unpaid', payRef: method === 'instapay' ? String(700000 + Math.floor(r() * 99999)) : undefined,
      history, assignees: shopId === 'sh_fresh' && reached.length > 2 ? ['e_ali'] : [], notes: [], eta: created + (shop.processingHours + 30) * H, reason: target === 'rejected' ? 'Fully booked on this date' : target === 'cancelled' ? 'Changed my mind' : undefined,
    };
    db.orders.push(order);
    const tx = (kind: Transaction['kind'], status: Transaction['status'], at: number) => db.transactions.push({ id: `t_${db.transactions.length}`, number: `TX-${10000 + db.transactions.length}`, shopId, orderId: id, customerId: c.id, method, kind, amount: totals.total, status, at, ref: order.payRef });
    if (dead) { if (prepaid) { tx('payment', 'paid', created); tx('refund', 'paid', history.at(-1)!.at); } }
    else tx('payment', paid ? 'paid' : 'pending', prepaid ? created : history.at(-1)!.at);
    const driver = shopId === 'sh_fresh' ? pick(['e_hassan', 'e_samir']) : shopId === 'sh_blue' ? 'e_walid' : shopId === 'sh_clean' ? 'e_ragab' : null;
    const task = (kind: Task['kind'], date: string, slot: string, done: boolean, active: boolean) => db.tasks.push({ id: `k_${db.tasks.length}`, shopId, orderId: id, kind, date, slot, employeeId: driver, status: dead ? 'cancelled' : done ? 'done' : active ? 'on_the_way' : 'scheduled', attempts: [], notes: '', doneAt: done ? order.updatedAt : undefined });
    if (reached.includes('confirmed')) {
      if (inbound === 'pickup') task('pickup', order.pickupDate, order.pickupSlot, reached.includes('picked_up'), false);
      if (outbound === 'delivery') task('delivery', order.deliveryDate, order.deliverySlot, target === 'delivered', target === 'out_for_delivery');
    }
    return order;
  };

  const plan: [string, number, number][] = [['sh_fresh', 150, 165], ['sh_blue', 120, 60], ['sh_clean', 110, 45], ['sh_premium', 110, 45], ['sh_makwa', 50, 20]];
  for (const [shopId, days, count] of plan) {
    // sqrt skews dates towards today so charts show a growing business.
    const times = Array.from({ length: count }, () => now - Math.max(5, days * (1 - Math.sqrt(r()))) * D - Math.floor(r() * 8) * H).sort((a, b) => a - b);
    for (const t of times) {
      const x = r();
      const c = pick(others.slice(0, shopId === 'sh_fresh' ? 16 : 9));
      const o = makeOrder(shopId, c, t, x < 0.06 ? 'cancelled' : x < 0.09 ? 'rejected' : 'delivered', { couponId: shopId === 'sh_fresh' && r() < 0.18 ? 'cp_fresh20' : undefined });
      if (o.status === 'delivered' && r() < 0.4) {
        const rating = r() < 0.6 ? 5 : r() < 0.7 ? 4 : r() < 0.7 ? 3 : 2;
        const text = pick(rating >= 4
          ? ['Clothes came back fresh and neatly folded.', 'المكوة ممتازة والتسليم في الميعاد.', 'Driver called before arriving. Very smooth.', 'نظافة ممتازة وريحة حلوة جدًا، شكرًا.', 'Suit looks brand new.', '']
          : ['Delivery was two hours late.', 'الغسيل كويس لكن في بقعة لسه موجودة.', 'Good service but one shirt was creased.']);
        db.reviews.push({ id: `rv_${db.reviews.length}`, shopId, orderId: o.id, customerId: c.id, customerName: c.name, rating, service: rating, cleaning: Math.min(5, rating + (r() < 0.3 ? 1 : 0)), delivery: Math.max(1, rating - (r() < 0.3 ? 1 : 0)), text, images: [], at: o.updatedAt + 5 * H, reply: rating < 4 && r() < 0.5 ? { text: 'We are sorry about that. We have refunded the item and spoken to the team.', at: o.updatedAt + 20 * H } : undefined });
      }
    }
  }
  // Live work for today's operations
  const live: [string, number, OrderStatus][] = [
    ['sh_fresh', 0.4, 'pending'], ['sh_fresh', 1.2, 'pending'], ['sh_fresh', 2.5, 'pending'], ['sh_fresh', 9, 'confirmed'], ['sh_fresh', 14, 'confirmed'], ['sh_fresh', 26, 'picked_up'], ['sh_fresh', 30, 'received'],
    ['sh_fresh', 34, 'washing'], ['sh_fresh', 38, 'washing'], ['sh_fresh', 52, 'ready'], ['sh_fresh', 60, 'out_for_delivery'], ['sh_blue', 1, 'pending'], ['sh_blue', 8, 'confirmed'], ['sh_blue', 30, 'ironing'], ['sh_clean', 3, 'pending'], ['sh_clean', 40, 'washing'], ['sh_premium', 5, 'pending'],
  ];
  const L = (s: string, p: string, k: string, qty: number, x: Partial<CartLine> = {}): CartLine => ({ id: 'x', productId: `${s}_p_${p}`, serviceId: `${s}_s_${k}`, qty, addonIds: [], note: '', stain: '', ...x });
  live.forEach(([s, h, st], i) => {
    const wash = [L(s, s === 'sh_clean' ? 'blanket' : 'shirt', st === 'ironing' ? 'ironing' : s === 'sh_premium' ? 'dry_cleaning' : 'washing', 3 + (i % 4)), ...(s === 'sh_fresh' ? [L(s, 'suit', 'dry_cleaning', 1), L(s, 'trousers', 'wash_iron', 2)] : [])];
    makeOrder(s, others[(i * 5) % others.length], now - h * H, st, { lines: wash });
  });
  // Some of that work is due today, so the delivery screens open with stops on them.
  for (const k of db.tasks) {
    const o = db.orders.find((x) => x.id === k.orderId)!; const shop = db.shops.find((s) => s.id === k.shopId)!;
    if (k.kind === 'pickup' && o.status === 'confirmed') { k.date = o.pickupDate = toISO(now); k.slot = o.pickupSlot = shop.slots.at(-1)!; }
    if (k.kind === 'delivery' && (o.status === 'ready' || o.status === 'out_for_delivery')) { k.date = o.deliveryDate = toISO(now); k.slot = o.deliverySlot = shop.slots.at(-1)!; }
  }
  // The demo customer's own history
  const mine = [
    makeOrder('sh_blue', me, now - 62 * D, 'delivered', { lines: [L('sh_blue', 'shirt', 'ironing', 6)] }),
    makeOrder('sh_fresh', me, now - 41 * D, 'delivered', { lines: [L('sh_fresh', 'blanket', 'blanket', 2), L('sh_fresh', 'pillow', 'washing', 4)], pay: 'card' }),
    makeOrder('sh_premium', me, now - 25 * D, 'cancelled', { lines: [L('sh_premium', 'coat', 'dry_cleaning', 1)] }),
    makeOrder('sh_fresh', me, now - 12 * D, 'delivered', { lines: [L('sh_fresh', 'tshirt', 'ironing', 3), L('sh_fresh', 'tshirt', 'washing', 2), L('sh_fresh', 'suit', 'dry_cleaning', 1)], pay: 'cod' }),
    makeOrder('sh_fresh', me, now - 33 * H, 'washing', { lines: [L('sh_fresh', 'shirt', 'wash_iron', 4), L('sh_fresh', 'basket', 'wash_fold', 1, { measure: { weight: 5 } })], pay: 'cod' }),
  ];
  // Number each shop's orders in the order they were placed.
  for (const s of db.shops) db.orders.filter((o) => o.shopId === s.id).sort((a, b) => a.createdAt - b.createdAt).forEach((o, i) => { o.number = `${s.prefix}-${1001 + i}`; });
  db.reviews.push({ id: 'rv_me', shopId: 'sh_fresh', orderId: mine[1].id, customerId: me.id, customerName: me.name, rating: 5, service: 5, cleaning: 5, delivery: 4, text: 'Blankets came back soft and completely dry.', images: [], at: now - 37 * D });
  db.quotes.push(
    { id: 'q_1', shopId: 'sh_fresh', customerId: others[2].id, productId: 'sh_fresh_p_dress', serviceId: 'sh_fresh_s_special', productName: { en: 'Dress', ar: 'فستان' }, serviceName: { en: 'Special Fabric Care', ar: 'أقمشة خاصة' }, qty: 1, description: 'Beaded engagement dress with a small makeup stain on the collar.', images: [], status: 'requested', price: null, shopNote: '', createdAt: now - 5 * H },
    { id: 'q_2', shopId: 'sh_fresh', customerId: me.id, productId: 'sh_fresh_p_carpet', serviceId: 'sh_fresh_s_stain', productName: { en: 'Carpet', ar: 'سجادة' }, serviceName: { en: 'Stain Removal', ar: 'إزالة بقع' }, qty: 1, description: 'Tea stain, about 30 cm wide, on a beige 2 × 3 m carpet.', images: [], status: 'priced', price: 180, shopNote: 'Includes a full rinse. Ready in 3 days.', createdAt: now - 28 * H, pricedAt: now - 20 * H },
  );

  // --- money out, stock, notes --------------------------------------------
  for (let m = 0; m < 5; m++) for (const [category, amount] of [['rent', 3500], ['salaries', 5200], ['utilities', 900 + m * 40], ['supplies', 750 + m * 25]] as const)
    db.expenses.push({ id: `x_${m}_${category}`, shopId: 'sh_fresh', category, amount, date: now - (m * 30 + 6) * D, note: '' });
  const inv: [string, string, string, number, string, number][] = [
    ['Liquid detergent', 'منظف سائل', 'detergent', 42, 'l', 15], ['Fabric softener', 'منعم أقمشة', 'detergent', 9, 'l', 10], ['Stain remover', 'مزيل بقع', 'cleaning', 6, 'l', 4], ['Garment covers', 'أغطية ملابس', 'packaging', 320, 'pcs', 100],
    ['Laundry bags', 'أكياس غسيل', 'bags', 75, 'pcs', 80], ['Wire hangers', 'شماعات', 'hangers', 540, 'pcs', 200], ['Dry-cleaning solvent', 'مذيب دراي كلين', 'cleaning', 0, 'l', 8],
  ];
  inv.forEach(([en, ar, category, qty, unit, min], i) => {
    const id = `inv_${i}`;
    db.inventory.push({ id, shopId: 'sh_fresh', name: { en, ar }, category, qty, unit, min, updatedAt: now - i * 2 * D });
    db.moves.push({ id: `mv_${i}a`, shopId: 'sh_fresh', itemId: id, kind: 'purchase', qty: qty + min, balance: qty + min, cost: round2((qty + min) * 6), note: '', at: now - 25 * D, by: 'u_owner' }, { id: `mv_${i}b`, shopId: 'sh_fresh', itemId: id, kind: 'usage', qty: -min, balance: qty, note: '', at: now - i * 2 * D, by: 'u_e_ali' });
  });
  db.customerNotes.push({ id: 'cn_1', shopId: 'sh_fresh', customerId: others[0].id, text: 'Prefers shirts on hangers, no starch.', at: now - 20 * D, by: 'u_owner' });

  // --- notifications ------------------------------------------------------
  const activeMine = mine[4];
  const note = (userId: string, category: 'orders' | 'promos' | 'reviews' | 'inventory' | 'payments', key: string, params: Record<string, string | number | { en: string; ar: string }>, ago: number, link: string, shopId?: string, read = false) =>
    db.notifications.push({ id: `n_${db.notifications.length}`, userId, shopId, category, key, params, at: now - ago * H, read, link });
  const sn = db.shops[0].name;
  note(me.id, 'orders', 'status.washing', { number: activeMine.number, shop: sn }, 6, `/order/${activeMine.id}`);
  note(me.id, 'orders', 'quote_priced', { shop: sn, price: 180 }, 20, '/quotes');
  note(me.id, 'orders', 'status.picked_up', { number: activeMine.number, shop: sn }, 22, `/order/${activeMine.id}`, undefined, true);
  note(me.id, 'promos', 'promo', { shop: sn, code: 'FRESH20' }, 70, '/shop/sh_fresh', undefined, true);
  const pend = db.orders.filter((o) => o.shopId === 'sh_fresh' && o.status === 'pending');
  pend.forEach((o, i) => note('u_owner', 'orders', 'new_order', { number: o.number, customer: o.customerName }, 0.4 + i, `/manage/orders/${o.id}`, 'sh_fresh'));
  note('u_owner', 'inventory', 'low_stock', { item: { en: 'Dry-cleaning solvent', ar: 'مذيب دراي كلين' }, qty: 0 }, 10, '/manage/inventory', 'sh_fresh');
  note('u_owner', 'reviews', 'new_review', { customer: 'Mohamed Adel', rating: 5 }, 30, '/manage/reviews', 'sh_fresh', true);
  return db;
}
