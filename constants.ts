import { Rarity, Card, RankTier } from './types';

type CatalogItem = Omit<Card, 'catalogId'>;

export const RARITY_BONUS = {
  [Rarity.COMMON]: 0,
  [Rarity.UNCOMMON]: 2,
  [Rarity.RARE]: 3,
  [Rarity.EPIC]: 4,
  [Rarity.LEGENDARY]: 5,
};

// --- MAP SYSTEM LOGIC ---
export interface BattleMap {
    id: string;
    name: string;
    description: string;
    // Returns the modifier value to be added to ALL attributes for this round
    getModifier: (card: Card) => number; 
    color: string;
}

export const BATTLE_MAPS: BattleMap[] = [
    { 
        id: 'mirage', 
        name: 'MIRAGE', 
        description: 'Campo de batalha neutro. Nenhum modificador.', 
        getModifier: (c) => 0,
        color: 'text-gray-400'
    },
    { 
        id: 'train', 
        name: 'TRAIN', 
        description: 'Casa do Professor. "Fallen" recebe +3 em todos os atributos.', 
        getModifier: (c) => c.name.toLowerCase().includes('fallen') ? 3 : 0,
        color: 'text-yellow-400'
    },
    { 
        id: 'cache', 
        name: 'CACHE', 
        description: 'Terreno hostil. "Fallen" recebe -3 em todos os atributos.', 
        getModifier: (c) => c.name.toLowerCase().includes('fallen') ? -3 : 0,
        color: 'text-red-400'
    },
    { 
        id: 'dust2', 
        name: 'DUST II', 
        description: 'Trocação franca. Pro Players recebem +2.', 
        getModifier: (c) => c.type === 'Pro Player' ? 2 : 0,
        color: 'text-orange-400'
    },
    { 
        id: 'inferno', 
        name: 'INFERNO', 
        description: 'Caos tático. Cartas ÉPICAS recebem +2.', 
        getModifier: (c) => c.rarity === Rarity.EPIC ? 2 : 0,
        color: 'text-red-500'
    },
    { 
        id: 'nuke', 
        name: 'NUKE', 
        description: 'Radioativo. Todos recebem -1 de penalidade.', 
        getModifier: (c) => -1,
        color: 'text-green-400'
    },
    { 
        id: 'overpass', 
        name: 'OVERPASS', 
        description: 'Palco de show. Streamers recebem +2.', 
        getModifier: (c) => c.type === 'Streamer' ? 2 : 0,
        color: 'text-cyan-400'
    },
    { 
        id: 'vertigo', 
        name: 'VERTIGO', 
        description: 'Vertigem. Cartas COMUNS surpreendem com +3.', 
        getModifier: (c) => c.rarity === Rarity.COMMON ? 3 : 0,
        color: 'text-purple-400'
    }
];

export const RANK_SYSTEM = {
  [RankTier.SILVER]: { min: 0, max: 199, color: 'text-gray-400', border: 'border-gray-400', bg: 'from-gray-700 to-gray-900', icon: 'Shield' },
  [RankTier.GOLD]: { min: 200, max: 399, color: 'text-yellow-500', border: 'border-yellow-500', bg: 'from-yellow-700 to-yellow-900', icon: 'Award' },
  [RankTier.AK]: { min: 400, max: 599, color: 'text-orange-500', border: 'border-orange-500', bg: 'from-orange-700 to-orange-900', icon: 'Swords' },
  [RankTier.AK_CROSS]: { min: 600, max: 799, color: 'text-red-500', border: 'border-red-500', bg: 'from-red-700 to-red-900', icon: 'Crosshair' },
  [RankTier.SHERIFF]: { min: 800, max: 999, color: 'text-blue-400', border: 'border-blue-400', bg: 'from-blue-700 to-blue-900', icon: 'Star' },
  [RankTier.EAGLE]: { min: 1000, max: 1299, color: 'text-purple-400', border: 'border-purple-400', bg: 'from-purple-700 to-purple-900', icon: 'Feather' },
  [RankTier.SUPREME]: { min: 1300, max: 1599, color: 'text-pink-500', border: 'border-pink-500', bg: 'from-pink-700 to-pink-900', icon: 'Zap' },
  [RankTier.GLOBAL]: { min: 1600, max: 99999, color: 'text-cyan-400', border: 'border-cyan-400', bg: 'from-cyan-600 to-blue-800', icon: 'Globe' },
};

export const PACK_TYPES = {
  COMMON: {
    id: 'common',
    name: 'Pacote Comum',
    price: 5,
    color: 'gray',
    description: 'Ideal para iniciantes.',
    probs: { [Rarity.COMMON]: 70, [Rarity.UNCOMMON]: 20, [Rarity.RARE]: 8, [Rarity.EPIC]: 2, [Rarity.LEGENDARY]: 0 },
    guarantee: null
  },
  UNCOMMON: {
    id: 'uncommon',
    name: 'Pacote Incomum',
    price: 12,
    color: 'green',
    description: 'Melhores chances de upgrades.',
    probs: { [Rarity.COMMON]: 40, [Rarity.UNCOMMON]: 35, [Rarity.RARE]: 15, [Rarity.EPIC]: 8, [Rarity.LEGENDARY]: 2 },
    guarantee: null
  },
  RARE: {
    id: 'rare',
    name: 'Pacote Raro',
    price: 25,
    color: 'blue',
    description: 'Equilíbrio perfeito.',
    probs: { [Rarity.COMMON]: 0, [Rarity.UNCOMMON]: 35, [Rarity.RARE]: 35, [Rarity.EPIC]: 20, [Rarity.LEGENDARY]: 10 },
    guarantee: null
  },
  EPIC: {
    id: 'epic',
    name: 'Pacote Épico',
    price: 50,
    color: 'purple',
    description: 'Garante 1 Carta Épica.',
    probs: { [Rarity.COMMON]: 0, [Rarity.UNCOMMON]: 0, [Rarity.RARE]: 40, [Rarity.EPIC]: 45, [Rarity.LEGENDARY]: 15 },
    guarantee: Rarity.EPIC
  },
  ELITE: {
    id: 'elite',
    name: 'Pacote Elite',
    price: 100,
    color: 'gold',
    description: 'Maior chance de LENDÁRIO.',
    probs: { [Rarity.COMMON]: 0, [Rarity.UNCOMMON]: 0, [Rarity.RARE]: 25, [Rarity.EPIC]: 50, [Rarity.LEGENDARY]: 25 },
    guarantee: Rarity.EPIC
  }
};

export const DAILY_SHOP_CONFIG = {
    [Rarity.UNCOMMON]: { price: 15, stock: 10 },
    [Rarity.RARE]: { price: 40, stock: 5 },
    [Rarity.EPIC]: { price: 90, stock: 2 },
    [Rarity.LEGENDARY]: { price: 250, stock: 1 },
};

export const CATALOG: CatalogItem[] = [
  // LENDÁRIOS (0.2%)
  { id: 'c1', name: 'FalleN', type: 'Pro Player', country: 'BR', rarity: Rarity.LEGENDARY, attributes: { aim: 92, impact: 90, experience: 99, popularity: 98, leadership: 99 }, imageUrl: 'https://picsum.photos/300/400?grayscale' },
  { id: 'c2', name: 'Coldzera', type: 'Pro Player', country: 'BR', rarity: Rarity.LEGENDARY, attributes: { aim: 98, impact: 96, experience: 95, popularity: 94, leadership: 85 }, imageUrl: 'https://picsum.photos/300/401?grayscale' },
  { id: 'c3', name: 'Gaules', type: 'Streamer', country: 'BR', rarity: Rarity.LEGENDARY, attributes: { aim: 70, impact: 85, experience: 95, popularity: 100, leadership: 95 }, imageUrl: 'https://picsum.photos/300/402?grayscale' },

  // ÉPICOS (1.8%)
  { id: 'c4', name: 'fer', type: 'Pro Player', country: 'BR', rarity: Rarity.EPIC, attributes: { aim: 94, impact: 95, experience: 94, popularity: 90, leadership: 80 }, imageUrl: 'https://picsum.photos/300/403?grayscale' },
  { id: 'c5', name: 'fnx', type: 'Pro Player', country: 'BR', rarity: Rarity.EPIC, attributes: { aim: 88, impact: 92, experience: 93, popularity: 95, leadership: 75 }, imageUrl: 'https://picsum.photos/300/404?grayscale' },
  { id: 'c6', name: 'KSCERATO', type: 'Pro Player', country: 'BR', rarity: Rarity.EPIC, attributes: { aim: 96, impact: 93, experience: 85, popularity: 88, leadership: 82 }, imageUrl: 'https://picsum.photos/300/405?grayscale' },
  { id: 'c7', name: 'mch', type: 'Streamer', country: 'BR', rarity: Rarity.EPIC, attributes: { aim: 65, impact: 70, experience: 90, popularity: 92, leadership: 88 }, imageUrl: 'https://picsum.photos/300/406?grayscale' },

  // RAROS (8%)
  { id: 'c8', name: 'yuurih', type: 'Pro Player', country: 'BR', rarity: Rarity.RARE, attributes: { aim: 90, impact: 88, experience: 85, popularity: 82, leadership: 70 }, imageUrl: 'https://picsum.photos/300/407?grayscale' },
  { id: 'c9', name: 'arT', type: 'Pro Player', country: 'BR', rarity: Rarity.RARE, attributes: { aim: 85, impact: 95, experience: 88, popularity: 85, leadership: 90 }, imageUrl: 'https://picsum.photos/300/408?grayscale' },
  { id: 'c10', name: 'chelo', type: 'Pro Player', country: 'BR', rarity: Rarity.RARE, attributes: { aim: 91, impact: 89, experience: 82, popularity: 80, leadership: 60 }, imageUrl: 'https://picsum.photos/300/409?grayscale' },
  { id: 'c11', name: 'Apoka', type: 'Streamer', country: 'BR', rarity: Rarity.RARE, attributes: { aim: 50, impact: 60, experience: 98, popularity: 88, leadership: 95 }, imageUrl: 'https://picsum.photos/300/410?grayscale' },
  { id: 'c12', name: 'bt0', type: 'Streamer', country: 'BR', rarity: Rarity.RARE, attributes: { aim: 55, impact: 65, experience: 88, popularity: 89, leadership: 80 }, imageUrl: 'https://picsum.photos/300/411?grayscale' },

  // INCOMUM (20%) - 10 Examples
  { id: 'c13', name: 'VINI', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 84, impact: 80, experience: 86, popularity: 85, leadership: 85 }, imageUrl: 'https://picsum.photos/300/412?grayscale' },
  { id: 'c14', name: 'boltz', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 82, impact: 78, experience: 90, popularity: 84, leadership: 75 }, imageUrl: 'https://picsum.photos/300/413?grayscale' },
  { id: 'c15', name: 'biguzera', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 85, impact: 88, experience: 80, popularity: 75, leadership: 88 }, imageUrl: 'https://picsum.photos/300/414?grayscale' },
  { id: 'c16', name: 'saffee', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 86, impact: 75, experience: 82, popularity: 78, leadership: 60 }, imageUrl: 'https://picsum.photos/300/415?grayscale' },
  { id: 'c17', name: 'drop', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 83, impact: 81, experience: 75, popularity: 70, leadership: 65 }, imageUrl: 'https://picsum.photos/300/416?grayscale' },
  { id: 'c18', name: 'dumau', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 87, impact: 85, experience: 70, popularity: 65, leadership: 50 }, imageUrl: 'https://picsum.photos/300/417?grayscale' },
  { id: 'c19', name: 'latto', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 82, impact: 80, experience: 75, popularity: 68, leadership: 60 }, imageUrl: 'https://picsum.photos/300/418?grayscale' },
  { id: 'c20', name: 'skullz', type: 'Pro Player', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 84, impact: 82, experience: 78, popularity: 72, leadership: 65 }, imageUrl: 'https://picsum.photos/300/419?grayscale' },
  { id: 'c21', name: 'Liminha', type: 'Streamer', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 60, impact: 75, experience: 70, popularity: 85, leadership: 60 }, imageUrl: 'https://picsum.photos/300/420?grayscale' },
  { id: 'c22', name: 'Velho Vamp', type: 'Streamer', country: 'BR', rarity: Rarity.UNCOMMON, attributes: { aim: 40, impact: 50, experience: 80, popularity: 86, leadership: 60 }, imageUrl: 'https://picsum.photos/300/421?grayscale' },

  // COMUM (70%) - Filling with generic names/placeholders to ensure volume
  { id: 'c23', name: 'insani', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 85, impact: 82, experience: 60, popularity: 65, leadership: 50 }, imageUrl: 'https://picsum.photos/300/422?grayscale' },
  { id: 'c24', name: 'noway', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 86, impact: 80, experience: 50, popularity: 70, leadership: 40 }, imageUrl: 'https://picsum.photos/300/423?grayscale' },
  { id: 'c25', name: 'Lucaozy', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 84, impact: 83, experience: 75, popularity: 72, leadership: 55 }, imageUrl: 'https://picsum.photos/300/424?grayscale' },
  { id: 'c26', name: 'zevy', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 82, impact: 78, experience: 70, popularity: 65, leadership: 50 }, imageUrl: 'https://picsum.photos/300/425?grayscale' },
  { id: 'c27', name: 'hardzao', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 81, impact: 79, experience: 76, popularity: 68, leadership: 55 }, imageUrl: 'https://picsum.photos/300/426?grayscale' },
  { id: 'c28', name: 'n1ssim', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 80, impact: 78, experience: 65, popularity: 75, leadership: 50 }, imageUrl: 'https://picsum.photos/300/427?grayscale' },
  { id: 'c29', name: 'decenty', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 79, impact: 75, experience: 60, popularity: 50, leadership: 45 }, imageUrl: 'https://picsum.photos/300/428?grayscale' },
  { id: 'c30', name: 'lux', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 82, impact: 80, experience: 62, popularity: 55, leadership: 48 }, imageUrl: 'https://picsum.photos/300/429?grayscale' },
  { id: 'c31', name: 'history', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 84, impact: 78, experience: 64, popularity: 60, leadership: 40 }, imageUrl: 'https://picsum.photos/300/430?grayscale' },
  { id: 'c32', name: 'brnz4n', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 78, impact: 76, experience: 68, popularity: 58, leadership: 52 }, imageUrl: 'https://picsum.photos/300/431?grayscale' },
  { id: 'c33', name: 'nqz', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 83, impact: 77, experience: 66, popularity: 62, leadership: 45 }, imageUrl: 'https://picsum.photos/300/432?grayscale' },
  { id: 'c34', name: 't9rnay', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 77, impact: 75, experience: 60, popularity: 40, leadership: 40 }, imageUrl: 'https://picsum.photos/300/433?grayscale' },
  { id: 'c35', name: 'venomzera', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 76, impact: 74, experience: 55, popularity: 45, leadership: 35 }, imageUrl: 'https://picsum.photos/300/434?grayscale' },
  { id: 'c36', name: 'f4stzin', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 80, impact: 75, experience: 50, popularity: 42, leadership: 30 }, imageUrl: 'https://picsum.photos/300/435?grayscale' },
  { id: 'c37', name: 'snowzin', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 85, impact: 80, experience: 40, popularity: 75, leadership: 30 }, imageUrl: 'https://picsum.photos/300/436?grayscale' },
  { id: 'c38', name: 'togs', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 75, impact: 70, experience: 55, popularity: 30, leadership: 40 }, imageUrl: 'https://picsum.photos/300/437?grayscale' },
  { id: 'c39', name: 'kye', type: 'Pro Player', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 78, impact: 72, experience: 50, popularity: 35, leadership: 35 }, imageUrl: 'https://picsum.photos/300/438?grayscale' },
  { id: 'c40', name: 'vinaabeast', type: 'Streamer', country: 'BR', rarity: Rarity.COMMON, attributes: { aim: 50, impact: 40, experience: 40, popularity: 60, leadership: 30 }, imageUrl: 'https://picsum.photos/300/439?grayscale' },
];

export const getCatalogCard = (rarity: Rarity): CatalogItem => {
  const possible = CATALOG.filter(c => c.rarity === rarity);
  if (possible.length === 0) return CATALOG.filter(c => c.rarity === Rarity.COMMON)[0]; // Fallback
  return possible[Math.floor(Math.random() * possible.length)];
};