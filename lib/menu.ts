export type DrinkId = 'buna' | 'mac' | 'latte' | 'iced';
export type CupSize = 'Small' | 'Regular' | 'Large';
export type ShotCount = 1 | 2 | 3;
export type MilkType = 'Dairy' | 'Oat';
export type SugarLevel = 0 | 1 | 2;
export type IceLevel = 'Light' | 'Regular' | 'Extra';
export type DrinkTemp = 'Hot' | 'Extra hot';
export type OriginId = 'yirgacheffe' | 'sidamo' | 'harar' | 'guji' | 'limu';
export type OriginSelection = OriginId | 'house';

export interface DrinkSpec {
  id: DrinkId;
  name: string;
  amharic: string;
  tagline: string;
  description: string;
  image: string;
  basePrice: number;
  baseCaffeineMg: number;
  baseIntensity: 1 | 2 | 3 | 4 | 5;
  cremaColor: string;
  liquidColor: string;
  brewLabel: string;
  notes: string[];
  hasSize: boolean;
  hasShots: boolean;
  hasMilk: boolean;
  hasTemp: boolean;
  hasIce: boolean;
  isTraditional: boolean;
  stats: { body: number; sweetness: number; brightness: number; aroma: number };
}

export interface OriginSpec {
  id: OriginId;
  name: string;
  amharic: string;
  region: string;
  altitude: string;
  process: string;
  tasting: string;
  priceDelta: number;
  liquidColor: string;
  cremaColor: string;
  moodColor: string;
  availableFor: DrinkId[];
  stats: { body: number; sweetness: number; brightness: number; aroma: number };
}

export interface IngredientNote {
  id: 'salt' | 'herb' | 'spice';
  label: string;
  amharic: string;
  meaning: string;
  detail: string;
  priceDelta: number;
}

export const ETHIOPIAN_TOUCHES: IngredientNote[] = [
  {
    id: 'salt',
    label: 'Salt',
    amharic: 'ጨው',
    meaning: 'Traditional touch',
    detail: 'Softens bitterness',
    priceDelta: 0,
  },
  {
    id: 'herb',
    label: 'Tena Adam',
    amharic: 'ጤና አዳም',
    meaning: 'Fresh herbal lift',
    detail: 'Rue leaf aroma',
    priceDelta: 0,
  },
  {
    id: 'spice',
    label: 'Warm spices',
    amharic: 'ቅመም',
    meaning: 'Cardamom & clove',
    detail: 'Aromatic warmth',
    priceDelta: 10,
  },
];

export const HOUSE_ORIGIN = {
  id: 'house' as const,
  name: 'House Blend',
  amharic: 'የቤቱ ምርጫ',
  region: 'Yirgacheffe & Sidamo',
  altitude: '2,000m',
  process: 'Washed & Natural',
  tasting: 'Cocoa · Blossom · Honey',
  priceDelta: 0,
  liquidColor: '#2a1207',
  cremaColor: '#c07a39',
  moodColor: 'rgba(232, 138, 64, 0.16)',
  stats: { body: 76, sweetness: 72, brightness: 76, aroma: 82 },
};

export const DRINKS: Record<DrinkId, DrinkSpec> = {
  buna: {
    id: 'buna',
    name: 'Traditional Buna',
    amharic: 'ጀበና ቡና',
    tagline: 'Clay pot ritual',
    description: 'Ember-roasted beans poured high from black clay into warm porcelain.',
    image: '/images/buna-ceremony.jpg',
    basePrice: 35,
    baseCaffeineMg: 95,
    baseIntensity: 4,
    cremaColor: '#b87237',
    liquidColor: '#240f06',
    brewLabel: 'Jebena ceremony',
    notes: ['Incense', 'Dark cacao', 'Jasmine'],
    hasSize: false,
    hasShots: false,
    hasMilk: false,
    hasTemp: false,
    hasIce: false,
    isTraditional: true,
    stats: { body: 84, sweetness: 46, brightness: 74, aroma: 96 },
  },
  mac: {
    id: 'mac',
    name: 'Macchiato',
    amharic: 'ማኪያቶ',
    tagline: 'Bold & velvety',
    description: 'Syrupy Ethiopian espresso beneath a tight crown of steamed milk.',
    image: '/images/macchiato.jpg',
    basePrice: 65,
    baseCaffeineMg: 75,
    baseIntensity: 5,
    cremaColor: '#d9a46d',
    liquidColor: '#8d4f22',
    brewLabel: 'Addis classic',
    notes: ['Hazelnut', 'Caramel', 'Bold finish'],
    hasSize: true,
    hasShots: true,
    hasMilk: true,
    hasTemp: true,
    hasIce: false,
    isTraditional: false,
    stats: { body: 88, sweetness: 58, brightness: 60, aroma: 84 },
  },
  latte: {
    id: 'latte',
    name: 'Latte',
    amharic: 'ላቴ',
    tagline: 'Silky microfoam',
    description: 'Rounded espresso folded slowly into glossy steamed milk.',
    image: '/images/latte.jpg',
    basePrice: 95,
    baseCaffeineMg: 75,
    baseIntensity: 3,
    cremaColor: '#f6ebd7',
    liquidColor: '#ba8858',
    brewLabel: 'Smooth pour',
    notes: ['Sweet cream', 'Milk cocoa', 'Soft spice'],
    hasSize: true,
    hasShots: true,
    hasMilk: true,
    hasTemp: true,
    hasIce: false,
    isTraditional: false,
    stats: { body: 62, sweetness: 82, brightness: 44, aroma: 72 },
  },
  iced: {
    id: 'iced',
    name: 'Iced Coffee',
    amharic: 'ቀዝቃዛ ቡና',
    tagline: 'Crisp over ice',
    description: 'Chilled single-origin concentrate swirled with milk over clear ice.',
    image: '/images/iced-buna.jpg',
    basePrice: 105,
    baseCaffeineMg: 110,
    baseIntensity: 3,
    cremaColor: '#e9cfa7',
    liquidColor: '#6f3b18',
    brewLabel: 'Highland chill',
    notes: ['Citrus snap', 'Brown sugar', 'Clean finish'],
    hasSize: true,
    hasShots: true,
    hasMilk: true,
    hasTemp: false,
    hasIce: true,
    isTraditional: false,
    stats: { body: 54, sweetness: 66, brightness: 90, aroma: 78 },
  },
};

export const DRINK_LIST: DrinkSpec[] = [DRINKS.buna, DRINKS.mac, DRINKS.latte, DRINKS.iced];

export const ORIGINS: Record<OriginId, OriginSpec> = {
  yirgacheffe: {
    id: 'yirgacheffe',
    name: 'Yirgacheffe',
    amharic: 'ይርጋጨፌ',
    region: 'Gedeb Highlands',
    altitude: '2,100m',
    process: 'Washed',
    tasting: 'Jasmine · Bergamot · Lemon',
    priceDelta: 0,
    liquidColor: '#2d1308',
    cremaColor: '#c9823c',
    moodColor: 'rgba(240, 196, 98, 0.2)',
    availableFor: ['buna', 'mac', 'latte', 'iced'],
    stats: { body: 66, sweetness: 72, brightness: 96, aroma: 95 },
  },
  sidamo: {
    id: 'sidamo',
    name: 'Sidamo',
    amharic: 'ሲዳሞ',
    region: 'Bensa Valley',
    altitude: '1,950m',
    process: 'Honey Natural',
    tasting: 'Blueberry · Cocoa · Fig',
    priceDelta: 10,
    liquidColor: '#241007',
    cremaColor: '#aa632b',
    moodColor: 'rgba(176, 86, 128, 0.2)',
    availableFor: ['buna', 'mac', 'latte', 'iced'],
    stats: { body: 84, sweetness: 88, brightness: 74, aroma: 88 },
  },
  harar: {
    id: 'harar',
    name: 'Harar',
    amharic: 'ሐረር',
    region: 'Eastern Plateau',
    altitude: '1,850m',
    process: 'Sun-dried Natural',
    tasting: 'Cardamom · Cherry · Wine',
    priceDelta: 15,
    liquidColor: '#1b0b05',
    cremaColor: '#8d4c21',
    moodColor: 'rgba(182, 58, 42, 0.24)',
    availableFor: ['buna', 'iced'],
    stats: { body: 96, sweetness: 74, brightness: 62, aroma: 94 },
  },
  guji: {
    id: 'guji',
    name: 'Guji',
    amharic: 'ጉጂ',
    region: 'Hambela Forest',
    altitude: '2,200m',
    process: 'Natural',
    tasting: 'Peach · Strawberry · Rose',
    priceDelta: 15,
    liquidColor: '#2b1208',
    cremaColor: '#cc823d',
    moodColor: 'rgba(232, 132, 98, 0.22)',
    availableFor: ['buna', 'latte', 'iced'],
    stats: { body: 74, sweetness: 92, brightness: 90, aroma: 97 },
  },
  limu: {
    id: 'limu',
    name: 'Limu',
    amharic: 'ሊሙ',
    region: 'Jimma Highlands',
    altitude: '1,750m',
    process: 'Washed',
    tasting: 'Sweet Spice · Cocoa · Orange',
    priceDelta: 5,
    liquidColor: '#261108',
    cremaColor: '#b56e35',
    moodColor: 'rgba(208, 128, 56, 0.2)',
    availableFor: ['mac', 'latte', 'buna'],
    stats: { body: 82, sweetness: 76, brightness: 72, aroma: 84 },
  },
};

export const ORIGIN_LIST: OriginSpec[] = [
  ORIGINS.yirgacheffe,
  ORIGINS.sidamo,
  ORIGINS.harar,
  ORIGINS.guji,
  ORIGINS.limu,
];

export const SIZE_DELTAS: Record<CupSize, number> = {
  Small: -10,
  Regular: 0,
  Large: 20,
};

export const SIZE_LABELS: Record<CupSize, string> = {
  Small: 'Small',
  Regular: 'Medium',
  Large: 'Large',
};

export interface CupConfig {
  d: DrinkId;
  size: CupSize;
  shots: ShotCount;
  milk: MilkType;
  sugar: SugarLevel;
  iceLevel: IceLevel;
  temp: DrinkTemp;
  salt: boolean;
  herb: boolean;
  spice: boolean;
  origin: OriginSelection;
}

export interface Line extends CupConfig {
  quantity: number;
}

export const DEFAULT_CUP: CupConfig = {
  d: 'buna',
  size: 'Regular',
  shots: 1,
  milk: 'Dairy',
  sugar: 1,
  iceLevel: 'Regular',
  temp: 'Hot',
  salt: false,
  herb: false,
  spice: false,
  origin: 'house',
};

export function getOriginMeta(sel: OriginSelection | undefined) {
  if (!sel || sel === 'house') return HOUSE_ORIGIN;
  return ORIGINS[sel] ?? HOUSE_ORIGIN;
}

export function isOriginAvailable(originId: OriginId, drinkId: DrinkId): boolean {
  return ORIGINS[originId].availableFor.includes(drinkId);
}

export function isLine(o: unknown): o is Line {
  if (!o || typeof o !== 'object') return false;
  const x = o as Record<string, unknown>;
  const dValid = typeof x.d === 'string' && Object.hasOwn(DRINKS, x.d);
  const sizeValid = typeof x.size === 'string' && Object.hasOwn(SIZE_DELTAS, x.size);
  const shotsValid = x.shots === 1 || x.shots === 2 || x.shots === 3;
  const milkValid = x.milk === 'Dairy' || x.milk === 'Oat';
  const sugarValid = x.sugar === 0 || x.sugar === 1 || x.sugar === 2;
  const iceValid = x.iceLevel === undefined || ['Light', 'Regular', 'Extra'].includes(String(x.iceLevel));
  const tempValid = x.temp === undefined || ['Hot', 'Extra hot'].includes(String(x.temp));
  const saltValid = x.salt === undefined || typeof x.salt === 'boolean';
  const herbValid = x.herb === undefined || typeof x.herb === 'boolean';
  const spiceValid = x.spice === undefined || typeof x.spice === 'boolean';
  const originValid =
    x.origin === undefined ||
    x.origin === 'house' ||
    (typeof x.origin === 'string' && Object.hasOwn(ORIGINS, x.origin));
  const qtyValid =
    typeof x.quantity === 'number' &&
    Number.isInteger(x.quantity) &&
    x.quantity >= 1 &&
    x.quantity <= 20;
  return (
    dValid &&
    sizeValid &&
    shotsValid &&
    milkValid &&
    sugarValid &&
    iceValid &&
    tempValid &&
    saltValid &&
    herbValid &&
    spiceValid &&
    originValid &&
    qtyValid
  );
}

export function normalizeLine(input: Line): Line {
  const drink = DRINKS[input.d];
  const origin: OriginSelection =
    input.origin && input.origin !== 'house' && isOriginAvailable(input.origin, input.d)
      ? input.origin
      : 'house';
  return {
    d: input.d,
    size: drink.hasSize ? input.size : 'Regular',
    shots: drink.hasShots ? input.shots : 1,
    milk: drink.hasMilk ? input.milk : 'Dairy',
    sugar: input.sugar,
    iceLevel: drink.hasIce ? input.iceLevel ?? 'Regular' : 'Regular',
    temp: drink.hasTemp ? input.temp ?? 'Hot' : 'Hot',
    salt: drink.isTraditional ? Boolean(input.salt) : false,
    herb: drink.isTraditional ? Boolean(input.herb) : false,
    spice: Boolean(input.spice),
    origin,
    quantity: input.quantity,
  };
}

export interface BreakdownItem {
  label: string;
  amount: number;
}

export function priceBreakdown(c: CupConfig): BreakdownItem[] {
  const drink = DRINKS[c.d];
  const items: BreakdownItem[] = [{ label: drink.name, amount: drink.basePrice }];
  const origin = getOriginMeta(c.origin);
  if (origin.priceDelta > 0) {
    items.push({ label: origin.name, amount: origin.priceDelta });
  }
  if (!drink.isTraditional) {
    if (SIZE_DELTAS[c.size] !== 0) {
      items.push({ label: `${SIZE_LABELS[c.size]} size`, amount: SIZE_DELTAS[c.size] });
    }
    if (c.shots > 1) {
      items.push({
        label: `${c.shots - 1} extra shot${c.shots > 2 ? 's' : ''}`,
        amount: (c.shots - 1) * 20,
      });
    }
    if (c.milk === 'Oat') {
      items.push({ label: 'Oat milk', amount: 25 });
    }
  }
  if (c.spice) {
    items.push({ label: 'Warm spices (ቅመም)', amount: 10 });
  }
  return items;
}

export function unitPrice(c: CupConfig): number {
  return priceBreakdown(c).reduce((sum, item) => sum + item.amount, 0);
}

export function price(l: Line): number {
  return unitPrice(l) * l.quantity;
}

export function formatBirr(amount: number): string {
  return `${Math.round(amount)} ETB`;
}

export function calculateCaffeine(c: CupConfig): number {
  const drink = DRINKS[c.d];
  if (drink.isTraditional) return drink.baseCaffeineMg;
  return drink.baseCaffeineMg + (c.shots - 1) * 65 + (c.size === 'Large' ? 15 : 0);
}

export function calculateIntensity(c: CupConfig): 1 | 2 | 3 | 4 | 5 {
  const drink = DRINKS[c.d];
  let score = drink.baseIntensity;
  if (!drink.isTraditional) {
    if (c.shots === 2) score += 1;
    if (c.shots === 3) score += 2;
    if (c.size === 'Large' && c.d === 'latte') score -= 1;
  } else if (c.origin === 'harar') {
    score += 1;
  }
  return Math.max(1, Math.min(5, score)) as 1 | 2 | 3 | 4 | 5;
}

export function formatDrinkLabel(c: CupConfig): { title: string; details: string; key: string } {
  const drink = DRINKS[c.d];
  const origin = getOriginMeta(c.origin);
  const sugarLabel = c.sugar === 0 ? 'Unsweetened' : c.sugar === 1 ? '1 sugar' : '2 sugars';
  const parts: string[] = [];
  if (c.origin && c.origin !== 'house') parts.push(origin.name);
  if (drink.isTraditional) {
    if (c.salt) parts.push('Salt');
    if (c.herb) parts.push('Tena Adam');
  } else {
    parts.push(SIZE_LABELS[c.size], `${c.shots} shot${c.shots > 1 ? 's' : ''}`, c.milk);
    if (drink.hasTemp && c.temp === 'Extra hot') parts.push('Extra hot');
    if (drink.hasIce && c.iceLevel !== 'Regular') parts.push(`${c.iceLevel} ice`);
  }
  if (c.spice) parts.push('Spiced');
  parts.push(sugarLabel);
  const title = drink.name;
  const details = parts.join(' · ');
  return { title, details, key: `${c.d}|${c.origin}|${details}` };
}

export type PersonalityTag = 'Bold' | 'Balanced' | 'Floral' | 'Fruity' | 'Chocolatey';

export function getCoffeePersonality(c: CupConfig): PersonalityTag[] {
  const tags: PersonalityTag[] = [];
  if (c.origin === 'yirgacheffe') tags.push('Floral');
  if (c.origin === 'guji' || c.origin === 'sidamo') tags.push('Fruity');
  if (c.origin === 'harar') tags.push('Bold');
  if (c.origin === 'limu' || c.origin === 'house') tags.push('Chocolatey');

  const intensity = calculateIntensity(c);
  if (intensity >= 4 && !tags.includes('Bold')) tags.unshift('Bold');
  if (intensity <= 3 && !tags.includes('Balanced')) tags.push('Balanced');
  if (c.d === 'buna' && !tags.includes('Floral')) tags.push('Floral');
  if (c.d === 'latte' && !tags.includes('Chocolatey')) tags.push('Chocolatey');
  return tags.slice(0, 3);
}

export function computeFlavorStats(c: CupConfig) {
  const drink = DRINKS[c.d];
  const origin = getOriginMeta(c.origin);
  const clamp = (n: number) => Math.max(12, Math.min(100, Math.round(n)));
  const shotBoost = drink.isTraditional ? 0 : (c.shots - 1) * 11;
  const milkSweet = drink.isTraditional ? 0 : c.milk === 'Oat' ? 10 : 4;
  const sugarSweet = c.sugar * 12;

  const body = clamp(
    drink.stats.body * 0.65 +
      origin.stats.body * 0.35 +
      shotBoost -
      (c.size === 'Large' && c.d === 'latte' ? 7 : 0),
  );
  const sweetness = clamp(
    drink.stats.sweetness * 0.52 + origin.stats.sweetness * 0.25 + sugarSweet + milkSweet,
  );
  const brightness = clamp(
    drink.stats.brightness * 0.55 +
      origin.stats.brightness * 0.45 -
      (!drink.isTraditional && c.milk === 'Dairy' ? 9 : 0) +
      (c.iceLevel === 'Extra' && drink.hasIce ? 6 : 0),
  );
  const aroma = clamp(
    drink.stats.aroma * 0.58 +
      origin.stats.aroma * 0.42 +
      (c.herb ? 8 : 0) +
      (c.spice ? 10 : 0),
  );
  return { body, sweetness, brightness, aroma };
}
