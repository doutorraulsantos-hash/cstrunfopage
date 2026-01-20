export enum Rarity {
  COMMON = 'COMUM',
  UNCOMMON = 'INCOMUM',
  RARE = 'RARO',
  EPIC = 'ÉPICO',
  LEGENDARY = 'LENDÁRIO',
}

export enum RankTier {
  SILVER = 'PRATA',
  GOLD = 'OURO',
  AK = 'AK',
  AK_CROSS = 'AK CRUZADA',
  SHERIFF = 'XERIFE',
  EAGLE = 'ÁGUIA',
  SUPREME = 'SUPREMO',
  GLOBAL = 'GLOBAL',
}

export interface CardAttributes {
  aim: number;
  impact: number;
  experience: number;
  popularity: number;
  leadership: number;
}

export interface Card {
  id: string; // Unique instance ID
  catalogId: string; // ID referencing the base card type
  name: string;
  type: 'Pro Player' | 'Streamer';
  country: string; // ISO 3166-1 alpha-2 code (e.g., 'BR')
  rarity: Rarity;
  attributes: CardAttributes;
  imageUrl: string;
  description?: string;
}

export interface User {
  id: string;
  name: string;
  isGuest: boolean;
  hasOpenedPromo: boolean;
  credits: number;
  // Stats & Rank
  wins: number;
  losses: number;
  pr: number; // Points of Rank (Elo)
  rankTier: RankTier;
  // Inventory
  collection: Card[];
  packHistory: { date: string; count: number }[];
}

export interface MarketListing {
  id: string;
  card: Card;
  price: number;
  sellerId: string;
  sellerName: string;
  createdAt: number;
}

export interface DailyShopItem {
    id: string;
    card: Card;
    price: number;
    stock: number;
    maxStock: number;
    isSoldOut: boolean;
}

export interface DailyShopState {
    date: string;
    items: DailyShopItem[];
}

export const RARITY_COLORS = {
  [Rarity.COMMON]: { text: 'text-gray-400', border: 'border-gray-600', bg: 'bg-gray-900', glow: 'shadow-gray-500/20' },
  [Rarity.UNCOMMON]: { text: 'text-green-400', border: 'border-green-500', bg: 'bg-green-950', glow: 'shadow-green-500/30' },
  [Rarity.RARE]: { text: 'text-blue-400', border: 'border-blue-500', bg: 'bg-blue-950', glow: 'shadow-blue-500/40' },
  [Rarity.EPIC]: { text: 'text-purple-400', border: 'border-purple-500', bg: 'bg-purple-950', glow: 'shadow-purple-500/50' },
  [Rarity.LEGENDARY]: { text: 'text-yellow-400', border: 'border-yellow-500', bg: 'bg-yellow-950', glow: 'shadow-yellow-500/60' },
};

export const RARITY_PROBABILITY = {
  [Rarity.COMMON]: 70,
  [Rarity.UNCOMMON]: 20,
  [Rarity.RARE]: 8,
  [Rarity.EPIC]: 1.8,
  [Rarity.LEGENDARY]: 0.2,
};
