import type { L, ServiceStage, Unit } from '@/domain/types';
/**
 * Starter content. Used by the seed and by "Start with sample products" during
 * onboarding. A shop copies these rows and then owns them; nothing is shared.
 */
export interface ServiceTpl { kind: string; icon: string; name: L; description: L; stages: ServiceStage[]; hours: number }
export const SERVICES: ServiceTpl[] = [
  { kind: 'washing', icon: 'washing', name: { en: 'Washing', ar: 'غسيل' }, description: { en: 'Machine wash, dried and folded', ar: 'غسيل آلي وتجفيف وطي' }, stages: ['washing'], hours: 24 },
  { kind: 'ironing', icon: 'ironing', name: { en: 'Ironing', ar: 'مكوة' }, description: { en: 'Steam pressed and hung', ar: 'كي بالبخار وتعليق على شماعة' }, stages: ['ironing'], hours: 12 },
  { kind: 'dry_cleaning', icon: 'dry_cleaning', name: { en: 'Dry Cleaning', ar: 'دراي كلين' }, description: { en: 'Solvent cleaning for delicate garments', ar: 'تنظيف جاف للأقمشة الحساسة' }, stages: ['dry_cleaning'], hours: 48 },
  { kind: 'wash_iron', icon: 'wash_iron', name: { en: 'Wash & Iron', ar: 'غسيل ومكوة' }, description: { en: 'Washed, then steam pressed', ar: 'غسيل ثم كي بالبخار' }, stages: ['washing', 'ironing'], hours: 36 },
  { kind: 'wash_fold', icon: 'wash_fold', name: { en: 'Wash & Fold', ar: 'غسيل وطي' }, description: { en: 'Everyday laundry priced by weight', ar: 'غسيل يومي بالكيلو' }, stages: ['washing'], hours: 24 },
  { kind: 'deep_cleaning', icon: 'deep_cleaning', name: { en: 'Deep Cleaning', ar: 'تنظيف عميق' }, description: { en: 'Extraction cleaning for heavy soil', ar: 'تنظيف عميق للأتربة والاتساخ الشديد' }, stages: ['washing'], hours: 72 },
  { kind: 'carpet', icon: 'carpet', name: { en: 'Carpet Cleaning', ar: 'تنظيف سجاد' }, description: { en: 'Shampoo wash and full drying', ar: 'غسيل بالشامبو وتجفيف كامل' }, stages: ['washing'], hours: 72 },
  { kind: 'curtain', icon: 'curtain', name: { en: 'Curtain Cleaning', ar: 'تنظيف ستائر' }, description: { en: 'Washed and pressed, ready to hang', ar: 'غسيل وكي وجاهزة للتركيب' }, stages: ['washing', 'ironing'], hours: 72 },
  { kind: 'blanket', icon: 'blanket', name: { en: 'Blanket & Duvet Cleaning', ar: 'تنظيف بطاطين ولحافات' }, description: { en: 'Large-drum wash and sanitising', ar: 'غسيل في غسالات كبيرة مع تعقيم' }, stages: ['washing'], hours: 48 },
  { kind: 'shoes', icon: 'shoes', name: { en: 'Shoe Cleaning', ar: 'تنظيف أحذية' }, description: { en: 'Hand cleaned inside and out', ar: 'تنظيف يدوي من الداخل والخارج' }, stages: ['washing'], hours: 48 },
  { kind: 'bags', icon: 'bags', name: { en: 'Bag Cleaning', ar: 'تنظيف شنط' }, description: { en: 'Careful cleaning for fabric and leather bags', ar: 'تنظيف دقيق للشنط القماش والجلد' }, stages: ['dry_cleaning'], hours: 72 },
  { kind: 'leather', icon: 'leather', name: { en: 'Leather Care', ar: 'العناية بالجلد' }, description: { en: 'Clean, condition and re-colour', ar: 'تنظيف وترطيب وتجديد اللون' }, stages: ['dry_cleaning'], hours: 96 },
  { kind: 'special', icon: 'special', name: { en: 'Special Fabric Care', ar: 'أقمشة خاصة' }, description: { en: 'Silk, embroidery and wedding wear', ar: 'حرير وتطريز وفساتين زفاف' }, stages: ['dry_cleaning', 'ironing'], hours: 96 },
  { kind: 'stain', icon: 'stain', name: { en: 'Stain Removal', ar: 'إزالة بقع' }, description: { en: 'Inspected first, then quoted', ar: 'فحص أولًا ثم تحديد السعر' }, stages: ['washing'], hours: 48 },
];
export const serviceTpl = (k: string) => SERVICES.find((s) => s.kind === k)!;
/** Marketplace browse categories: these match a service `kind`; anything else lands in "other". */
export const BROWSE: { key: string; icon: string; name: L; description: L }[] = [
  ...['washing', 'ironing', 'dry_cleaning', 'wash_fold'].map((k) => ({ key: k, icon: k, name: serviceTpl(k).name, description: serviceTpl(k).description })),
  { key: 'carpet', icon: 'carpet', name: { en: 'Rugs & Carpets', ar: 'سجاد وموكيت' }, description: { en: 'Washed, dried and delivered rolled', ar: 'غسيل وتجفيف وتسليم ملفوف' } },
  { key: 'mats', icon: 'mats', name: { en: 'Mats', ar: 'دواسات' }, description: { en: 'Door, bath and floor mats', ar: 'دواسات الأبواب والحمام والأرضيات' } },
  ...['curtain', 'blanket', 'shoes', 'bags', 'leather', 'special'].map((k) => ({ key: k, icon: k, name: serviceTpl(k).name, description: serviceTpl(k).description })),
  { key: 'other', icon: 'other', name: { en: 'Other Services', ar: 'خدمات أخرى' }, description: { en: 'Custom services created by shops', ar: 'خدمات خاصة تضيفها المغاسل' } },
];

export interface CategoryTpl { key: string; art: string; name: L; description: L }
export const CATEGORIES: CategoryTpl[] = [
  { key: 'clothes', art: 'tshirt', name: { en: 'Clothes', ar: 'ملابس' }, description: { en: 'Everyday wear', ar: 'ملابس يومية' } },
  { key: 'formal', art: 'suit', name: { en: 'Formal Wear', ar: 'ملابس رسمية' }, description: { en: 'Suits, dresses and abayas', ar: 'بدل وفساتين وعبايات' } },
  { key: 'bedding', art: 'blanket', name: { en: 'Bedding', ar: 'مفروشات' }, description: { en: 'Blankets, duvets and pillows', ar: 'بطاطين ولحافات ومخدات' } },
  { key: 'carpets', art: 'carpet', name: { en: 'Carpets & Rugs', ar: 'سجاد' }, description: { en: 'Priced by square meter', ar: 'السعر بالمتر المربع' } },
  { key: 'curtains', art: 'curtain', name: { en: 'Curtains', ar: 'ستائر' }, description: { en: 'Sheer and blackout', ar: 'خفيفة وثقيلة' } },
  { key: 'shoes', art: 'shoes', name: { en: 'Shoes', ar: 'أحذية' }, description: { en: 'Sneakers and leather', ar: 'رياضية وجلدية' } },
  { key: 'accessories', art: 'bag', name: { en: 'Accessories', ar: 'إكسسوارات' }, description: { en: 'Bags and more', ar: 'شنط وغيرها' } },
  { key: 'bulk', art: 'basket', name: { en: 'By Weight', ar: 'بالكيلو' }, description: { en: 'Mixed laundry', ar: 'غسيل متنوع' } },
];

export interface ProductTpl {
  key: string; art: string; category: string; name: L; description: L; fabric: string; care: L;
  prices: Record<string, [Unit, number | null]>;
  variants?: { name: L; delta: number }[]; addons?: { name: L; price: number }[];
}
const STAIN = { name: { en: 'Stain treatment', ar: 'معالجة البقع' }, price: 10 };
const PERFUME = { name: { en: 'Fabric perfume', ar: 'معطر أقمشة' }, price: 5 };
const care = (en: string, ar: string): L => ({ en, ar });
export const PRODUCTS: ProductTpl[] = [
  { key: 'tshirt', art: 'tshirt', category: 'clothes', name: { en: 'T-Shirt', ar: 'تيشيرت' }, description: { en: 'Cotton and polyester T-shirts', ar: 'تيشيرتات قطن وبوليستر' }, fabric: 'Cotton', care: care('Turn printed shirts inside out', 'اقلب التيشيرت المطبوع على الوجه الآخر'), prices: { washing: ['piece', 25], ironing: ['piece', 15], dry_cleaning: ['piece', 45], wash_iron: ['piece', 35] }, addons: [STAIN, PERFUME] },
  { key: 'shirt', art: 'shirt', category: 'clothes', name: { en: 'Shirt', ar: 'قميص' }, description: { en: 'Casual and formal shirts', ar: 'قمصان كاجوال ورسمية' }, fabric: 'Cotton', care: care('Collars are pre-treated', 'يتم تنظيف الياقة أولًا'), prices: { washing: ['piece', 30], ironing: ['piece', 20], dry_cleaning: ['piece', 55], wash_iron: ['piece', 45] }, addons: [STAIN, PERFUME, { name: { en: 'Starch', ar: 'نشا' }, price: 5 }] },
  { key: 'trousers', art: 'trousers', category: 'clothes', name: { en: 'Trousers', ar: 'بنطلون' }, description: { en: 'Chinos and fabric trousers', ar: 'بناطيل قماش وتشينو' }, fabric: 'Mixed', care: care('Creased on request', 'كسرة البنطلون حسب الطلب'), prices: { washing: ['piece', 30], ironing: ['piece', 20], dry_cleaning: ['piece', 55], wash_iron: ['piece', 45] }, addons: [STAIN] },
  { key: 'jeans', art: 'jeans', category: 'clothes', name: { en: 'Jeans', ar: 'جينز' }, description: { en: 'Denim of any wash', ar: 'جينز بكل الألوان' }, fabric: 'Denim', care: care('Washed cold to protect colour', 'غسيل بارد للحفاظ على اللون'), prices: { washing: ['piece', 35], ironing: ['piece', 20], wash_iron: ['piece', 50] }, addons: [STAIN] },
  { key: 'jacket', art: 'jacket', category: 'clothes', name: { en: 'Jacket', ar: 'جاكيت' }, description: { en: 'Light and padded jackets', ar: 'جواكت خفيفة ومبطنة' }, fabric: 'Mixed', care: care('Empty all pockets', 'تأكد من تفريغ الجيوب'), prices: { washing: ['piece', 60], dry_cleaning: ['piece', 95], ironing: ['piece', 35] }, variants: [{ name: { en: 'Light', ar: 'خفيف' }, delta: 0 }, { name: { en: 'Padded', ar: 'مبطن' }, delta: 25 }] },
  { key: 'suit', art: 'suit', category: 'formal', name: { en: 'Suit', ar: 'بدلة' }, description: { en: 'Two- or three-piece suits', ar: 'بدلة قطعتين أو ثلاث قطع' }, fabric: 'Wool', care: care('Returned on a hanger with cover', 'يتم التسليم على شماعة مع غطاء'), prices: { dry_cleaning: ['set', 120], ironing: ['set', 60], washing: ['set', 95] }, variants: [{ name: { en: '2 pieces', ar: 'قطعتين' }, delta: 0 }, { name: { en: '3 pieces', ar: '٣ قطع' }, delta: 40 }], addons: [STAIN] },
  { key: 'dress', art: 'dress', category: 'formal', name: { en: 'Dress', ar: 'فستان' }, description: { en: 'Day and evening dresses', ar: 'فساتين يومية وسواريه' }, fabric: 'Mixed', care: care('Beaded dresses are quoted first', 'الفساتين المشغولة تحتاج عرض سعر'), prices: { washing: ['piece', 70], ironing: ['piece', 40], dry_cleaning: ['piece', 110], special: ['quote', null] }, addons: [STAIN] },
  { key: 'abaya', art: 'abaya', category: 'formal', name: { en: 'Abaya', ar: 'عباية' }, description: { en: 'Plain and embroidered abayas', ar: 'عبايات سادة ومطرزة' }, fabric: 'Crepe', care: care('Low heat only', 'حرارة منخفضة فقط'), prices: { washing: ['piece', 50], ironing: ['piece', 35], dry_cleaning: ['piece', 80], wash_iron: ['piece', 75] }, addons: [PERFUME] },
  { key: 'coat', art: 'coat', category: 'formal', name: { en: 'Coat', ar: 'بالطو' }, description: { en: 'Wool and winter coats', ar: 'بالطوهات صوف وشتوي' }, fabric: 'Wool', care: care('Dry cleaning recommended', 'يفضل الدراي كلين'), prices: { dry_cleaning: ['piece', 140], ironing: ['piece', 55] } },
  { key: 'blanket', art: 'blanket', category: 'bedding', name: { en: 'Blanket', ar: 'بطانية' }, description: { en: 'Single and double blankets', ar: 'بطاطين فردي وزوجي' }, fabric: 'Acrylic', care: care('Allow two days for full drying', 'تحتاج يومين للتجفيف الكامل'), prices: { blanket: ['piece', 110], washing: ['piece', 90], dry_cleaning: ['piece', 170] }, variants: [{ name: { en: 'Single', ar: 'فردي' }, delta: 0 }, { name: { en: 'Double', ar: 'زوجي' }, delta: 40 }], addons: [PERFUME] },
  { key: 'duvet', art: 'duvet', category: 'bedding', name: { en: 'Duvet', ar: 'لحاف' }, description: { en: 'Fibre and feather duvets', ar: 'لحافات فايبر وريش' }, fabric: 'Mixed', care: care('Feather duvets are dried slowly', 'لحاف الريش يجفف ببطء'), prices: { blanket: ['piece', 130], washing: ['piece', 110] } },
  { key: 'pillow', art: 'pillow', category: 'bedding', name: { en: 'Pillow', ar: 'مخدة' }, description: { en: 'Fibre pillows', ar: 'مخدات فايبر' }, fabric: 'Polyester', care: care('Memory foam is not accepted', 'لا نستقبل مخدات الميموري فوم'), prices: { washing: ['piece', 40] } },
  { key: 'carpet', art: 'carpet', category: 'carpets', name: { en: 'Carpet', ar: 'سجادة' }, description: { en: 'Machine-made carpets', ar: 'سجاد ميكانيكي' }, fabric: 'Synthetic', care: care('We confirm the size at pickup', 'يتم تأكيد المقاس عند الاستلام'), prices: { carpet: ['sqm', 80], deep_cleaning: ['sqm', 120], stain: ['quote', null] }, addons: [{ name: { en: 'Anti-dust mite', ar: 'مضاد لعث الغبار' }, price: 40 }] },
  { key: 'rug', art: 'rug', category: 'carpets', name: { en: 'Rug', ar: 'كليم' }, description: { en: 'Hand-woven rugs and kilims', ar: 'كليم وسجاد يدوي' }, fabric: 'Wool', care: care('Hand washed', 'غسيل يدوي'), prices: { carpet: ['sqm', 95], deep_cleaning: ['sqm', 140], stain: ['quote', null] } },
  { key: 'mat', art: 'mat', category: 'carpets', name: { en: 'Floor Mat', ar: 'دواسة' }, description: { en: 'Door and bath mats', ar: 'دواسات أبواب وحمام' }, fabric: 'Cotton', care: care('Rubber backs air dry', 'الظهر المطاطي يجفف في الهواء'), prices: { washing: ['piece', 30], deep_cleaning: ['piece', 45] } },
  { key: 'curtain', art: 'curtain', category: 'curtains', name: { en: 'Curtain', ar: 'ستارة' }, description: { en: 'Priced per panel', ar: 'السعر للقطعة الواحدة' }, fabric: 'Polyester', care: care('Remove hooks before pickup', 'يرجى إزالة الخطافات قبل الاستلام'), prices: { curtain: ['panel', 60], washing: ['panel', 40], ironing: ['panel', 25] }, variants: [{ name: { en: 'Sheer', ar: 'شيفون' }, delta: 0 }, { name: { en: 'Blackout', ar: 'بلاك أوت' }, delta: 15 }] },
  { key: 'shoes', art: 'shoes', category: 'shoes', name: { en: 'Shoes', ar: 'حذاء' }, description: { en: 'Sneakers and casual shoes', ar: 'أحذية رياضية وكاجوال' }, fabric: 'Mixed', care: care('Laces are washed separately', 'يتم غسل الأربطة منفصلة'), prices: { shoes: ['pair', 85], leather: ['pair', 130] } },
  { key: 'bag', art: 'bag', category: 'accessories', name: { en: 'Bag', ar: 'شنطة' }, description: { en: 'Handbags and backpacks', ar: 'شنط يد وظهر' }, fabric: 'Mixed', care: care('Designer bags are quoted first', 'شنط الماركات تحتاج عرض سعر'), prices: { bags: ['piece', 120], leather: ['quote', null] } },
  { key: 'basket', art: 'basket', category: 'bulk', name: { en: 'Mixed Laundry', ar: 'غسيل متنوع' }, description: { en: 'Everyday clothes by the kilogram', ar: 'ملابس يومية بالكيلو' }, fabric: 'Mixed', care: care('Separate whites and colours', 'افصل الأبيض عن الألوان'), prices: { wash_fold: ['kg', 35], wash_iron: ['kg', 55] } },
];
export const productTpl = (k: string) => PRODUCTS.find((p) => p.key === k)!;
export const BUSINESS_TYPES: Record<string, L> = {
  laundry: { en: 'Traditional laundry', ar: 'مغسلة تقليدية' }, dry_clean: { en: 'Dry cleaning', ar: 'دراي كلين' },
  ironing: { en: 'Ironing shop', ar: 'محل مكوة' }, carpets: { en: 'Carpets & curtains', ar: 'سجاد وستائر' }, multi: { en: 'Multi-service', ar: 'خدمات متعددة' },
};
