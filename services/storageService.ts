import { Card, Rarity, User, MarketListing, RARITY_PROBABILITY, DailyShopState, DailyShopItem, RankTier } from '../types';
import { getCatalogCard, PACK_TYPES, DAILY_SHOP_CONFIG, RANK_SYSTEM } from '../constants';
import { v4 as uuidv4 } from 'uuid'; // Simulation

// Simple UUID generator since we don't have external lib
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

const STORAGE_KEY = 'cs_trunfo_user';
const MARKET_KEY = 'cs_trunfo_market';
const DAILY_SHOP_KEY = 'cs_trunfo_daily_shop';

// --- USER MANAGEMENT ---

export const getUser = (): User | null => {
  const data = localStorage.getItem(STORAGE_KEY);
  if (!data) return null;
  const user = JSON.parse(data);
  // Migration: Ensure new stats exist for old users
  if (user.credits === undefined) user.credits = 100;
  if (user.wins === undefined) user.wins = 0;
  if (user.losses === undefined) user.losses = 0;
  if (user.pr === undefined) user.pr = 0;
  if (user.rankTier === undefined) user.rankTier = RankTier.SILVER;
  
  return user;
};

export const saveUser = (user: User) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
};

export const clearUser = () => {
  localStorage.removeItem(STORAGE_KEY);
};

export const createGuestUser = (): User => {
  return {
    id: generateId(),
    name: 'Convidado',
    isGuest: true,
    hasOpenedPromo: false,
    credits: 100,
    collection: [],
    packHistory: [],
    wins: 0,
    losses: 0,
    pr: 0,
    rankTier: RankTier.SILVER
  };
};

export const createGoogleUser = (name: string, email: string): User => {
    // Check if user exists first to restore data
    const existing = getUser();
    if(existing && !existing.isGuest && existing.name === name) return existing;

    return {
        id: generateId(),
        name: name,
        isGuest: false,
        hasOpenedPromo: false,
        credits: 100, 
        collection: [],
        packHistory: [],
        wins: 0,
        losses: 0,
        pr: 0,
        rankTier: RankTier.SILVER
    }
}

// --- RANK SYSTEM LOGIC ---

// Calculate current rank based on PR
export const getRankFromPR = (pr: number): RankTier => {
    for (const [tier, config] of Object.entries(RANK_SYSTEM)) {
        if (pr >= config.min && pr <= config.max) {
            return tier as RankTier;
        }
    }
    return RankTier.GLOBAL; // Fallback for very high PR
};

// Elo Calculation Formula
export const calculateEloChange = (playerPR: number, opponentPR: number, isWin: boolean): number => {
    const K = 32; // Variation factor
    const dif = opponentPR - playerPR;
    
    // Expected probability of winning: 1 / (1 + 10^(dif/400))
    const expected = 1 / (1 + Math.pow(10, dif / 400));
    
    const actual = isWin ? 1 : 0;
    
    let change = Math.round(K * (actual - expected));
    
    // Apply Limits
    if (isWin) {
        change = Math.max(5, Math.min(45, change)); // Min +5, Max +45
    } else {
        change = Math.min(-5, Math.max(-45, change)); // Min -5, Max -45
    }
    
    return change;
};

export const updateUserBattleStats = (user: User, isWin: boolean, opponentPR: number): { user: User, deltaPR: number } => {
    const deltaPR = calculateEloChange(user.pr, opponentPR, isWin);
    let newPR = user.pr + deltaPR;
    if (newPR < 0) newPR = 0; // No negative PR

    const newRank = getRankFromPR(newPR);

    const updatedUser: User = {
        ...user,
        wins: isWin ? user.wins + 1 : user.wins,
        losses: !isWin ? user.losses + 1 : user.losses,
        pr: newPR,
        rankTier: newRank
    };

    saveUser(updatedUser);
    return { user: updatedUser, deltaPR };
};

// Mock Leaderboard Generator
export const getLeaderboard = (currentUser: User): User[] => {
    // Generate some fake players around the leaderboard
    const fakePlayers = [
        { name: 's1mple_fake', pr: 2100, wins: 150, losses: 40, rank: RankTier.GLOBAL },
        { name: 'zywoo_fan', pr: 1800, wins: 120, losses: 50, rank: RankTier.GLOBAL },
        { name: 'fallen_teacher', pr: 1450, wins: 90, losses: 60, rank: RankTier.SUPREME },
        { name: 'boltz_hung', pr: 1100, wins: 80, losses: 70, rank: RankTier.EAGLE },
        { name: 'gaules_tribe', pr: 850, wins: 60, losses: 60, rank: RankTier.SHERIFF },
        { name: 'noob_master', pr: 150, wins: 10, losses: 20, rank: RankTier.SILVER },
    ];

    const leaderboard: User[] = fakePlayers.map((p, i) => ({
        id: `bot-${i}`,
        name: p.name,
        isGuest: true,
        hasOpenedPromo: true,
        credits: 0,
        collection: [],
        packHistory: [],
        wins: p.wins,
        losses: p.losses,
        pr: p.pr,
        rankTier: p.rank
    }));

    // Add current user
    leaderboard.push(currentUser);

    // Sort by PR descending
    return leaderboard.sort((a, b) => b.pr - a.pr);
};


// --- PACK GENERATION ---

// Helper for weighted random
const getRandomRarity = (probabilities: {[key: string]: number}): Rarity => {
    const rand = Math.random() * 100;
    let sum = 0;
    for (const [rarity, prob] of Object.entries(probabilities)) {
        sum += prob;
        if (rand < sum) return rarity as Rarity;
    }
    return Rarity.COMMON;
};

// Generate cards for the Shop Packs
export const generateShopPack = (packTypeId: string): Card[] => {
    // Find pack config
    const packConfig = Object.values(PACK_TYPES).find(p => p.id === packTypeId);
    if (!packConfig) return [];

    const pack: Card[] = [];
    const PACK_SIZE = 5;
    let hasGuaranteed = false;

    for (let i = 0; i < PACK_SIZE; i++) {
        let rarity = getRandomRarity(packConfig.probs);
        
        // Check Guarantee logic (Last card only)
        if (i === PACK_SIZE - 1 && packConfig.guarantee && !hasGuaranteed) {
             const currentHighest = pack.some(c => c.rarity === Rarity.LEGENDARY || c.rarity === Rarity.EPIC);
             
             if (!currentHighest) {
                 if (packTypeId === 'elite') {
                     rarity = Math.random() > 0.33 ? Rarity.EPIC : Rarity.LEGENDARY; // Roughly keeping ratio
                 } else {
                     rarity = Rarity.EPIC;
                 }
             }
        }

        const baseCard = getCatalogCard(rarity);
        pack.push({
            ...baseCard,
            id: generateId(),
            catalogId: baseCard.id
        });
        
        if (rarity === Rarity.EPIC || rarity === Rarity.LEGENDARY) hasGuaranteed = true;
    }

    return pack;
};


// Original Promo Pack Logic (Kept for compatibility)
export const generatePromoPack = (): Card[] => {
  const pack: Card[] = [];
  const packSize = 30;

  // Rarity thresholds
  const pCommon = RARITY_PROBABILITY[Rarity.COMMON];
  const pUncommon = pCommon + RARITY_PROBABILITY[Rarity.UNCOMMON];
  const pRare = pUncommon + RARITY_PROBABILITY[Rarity.RARE];
  const pEpic = pRare + RARITY_PROBABILITY[Rarity.EPIC];

  let hasGuaranteedRare = false;

  for (let i = 0; i < packSize; i++) {
    const roll = Math.random() * 100;
    let selectedRarity = Rarity.COMMON;

    if (roll < pCommon) selectedRarity = Rarity.COMMON;
    else if (roll < pUncommon) selectedRarity = Rarity.UNCOMMON;
    else if (roll < pRare) selectedRarity = Rarity.RARE;
    else if (roll < pEpic) selectedRarity = Rarity.EPIC;
    else selectedRarity = Rarity.LEGENDARY;

    // Force guarantee on last card if not met
    if (i === packSize - 1 && !hasGuaranteedRare) {
        const pityRoll = Math.random() * 100;
        if(pityRoll > 90) selectedRarity = Rarity.LEGENDARY;
        else if (pityRoll > 70) selectedRarity = Rarity.EPIC;
        else selectedRarity = Rarity.RARE;
    }

    if ([Rarity.RARE, Rarity.EPIC, Rarity.LEGENDARY].includes(selectedRarity)) {
        hasGuaranteedRare = true;
    }

    const baseCard = getCatalogCard(selectedRarity);
    
    const cardInstance: Card = {
      ...baseCard,
      id: generateId(),
      catalogId: baseCard.id,
    };

    pack.push(cardInstance);
  }

  return pack;
};

// --- DAILY SHOP LOGIC ---

export const getDailyShop = (): DailyShopState => {
    const today = new Date().toDateString(); // "Fri Oct 27 2023"
    const stored = localStorage.getItem(DAILY_SHOP_KEY);
    
    if (stored) {
        const parsed: DailyShopState = JSON.parse(stored);
        if (parsed.date === today) {
            return parsed;
        }
    }

    // Generate New Shop
    const items: DailyShopItem[] = [];
    
    // 1. Uncommon
    const r1 = getCatalogCard(Rarity.UNCOMMON);
    items.push({ id: generateId(), card: { ...r1, id: generateId(), catalogId: r1.id }, price: DAILY_SHOP_CONFIG[Rarity.UNCOMMON].price, stock: DAILY_SHOP_CONFIG[Rarity.UNCOMMON].stock, maxStock: DAILY_SHOP_CONFIG[Rarity.UNCOMMON].stock, isSoldOut: false });

    // 2. Rare
    const r2 = getCatalogCard(Rarity.RARE);
    items.push({ id: generateId(), card: { ...r2, id: generateId(), catalogId: r2.id }, price: DAILY_SHOP_CONFIG[Rarity.RARE].price, stock: DAILY_SHOP_CONFIG[Rarity.RARE].stock, maxStock: DAILY_SHOP_CONFIG[Rarity.RARE].stock, isSoldOut: false });

    // 3. Epic
    const r3 = getCatalogCard(Rarity.EPIC);
    items.push({ id: generateId(), card: { ...r3, id: generateId(), catalogId: r3.id }, price: DAILY_SHOP_CONFIG[Rarity.EPIC].price, stock: DAILY_SHOP_CONFIG[Rarity.EPIC].stock, maxStock: DAILY_SHOP_CONFIG[Rarity.EPIC].stock, isSoldOut: false });

    // 4. Legendary (10% chance)
    if (Math.random() < 0.1) {
        const r4 = getCatalogCard(Rarity.LEGENDARY);
        items.push({ id: generateId(), card: { ...r4, id: generateId(), catalogId: r4.id }, price: DAILY_SHOP_CONFIG[Rarity.LEGENDARY].price, stock: DAILY_SHOP_CONFIG[Rarity.LEGENDARY].stock, maxStock: DAILY_SHOP_CONFIG[Rarity.LEGENDARY].stock, isSoldOut: false });
    }

    const newState: DailyShopState = { date: today, items };
    localStorage.setItem(DAILY_SHOP_KEY, JSON.stringify(newState));
    return newState;
};

export const buyDailyItem = (user: User, itemId: string): { success: boolean, message: string, updatedUser?: User, updatedShop?: DailyShopState } => {
    const shop = getDailyShop();
    const itemIndex = shop.items.findIndex(i => i.id === itemId);
    
    if (itemIndex === -1) return { success: false, message: "Item não encontrado." };
    
    const item = shop.items[itemIndex];

    if (item.isSoldOut || item.stock <= 0) return { success: false, message: "Esgotado!" };
    if (user.credits < item.price) return { success: false, message: "Créditos insuficientes." };

    // Update Shop State
    item.stock--;
    if (item.stock === 0) item.isSoldOut = true;
    shop.items[itemIndex] = item;
    localStorage.setItem(DAILY_SHOP_KEY, JSON.stringify(shop));

    // Update User
    // Create a NEW instance of the card for the user
    const newCard: Card = { ...item.card, id: generateId() };
    
    const updatedUser = {
        ...user,
        credits: user.credits - item.price,
        collection: [...user.collection, newCard]
    };
    saveUser(updatedUser);

    return { success: true, message: "Compra realizada!", updatedUser, updatedShop: shop };
};

export const buyShopPack = (user: User, packTypeId: string): { success: boolean, message: string, cards?: Card[], updatedUser?: User } => {
    const packConfig = Object.values(PACK_TYPES).find(p => p.id === packTypeId);
    if (!packConfig) return { success: false, message: "Pacote inválido." };

    if (user.credits < packConfig.price) return { success: false, message: "Créditos insuficientes." };

    const newCards = generateShopPack(packTypeId);
    
    const updatedUser = {
        ...user,
        credits: user.credits - packConfig.price,
        collection: [...user.collection, ...newCards]
    };
    saveUser(updatedUser);

    return { success: true, message: "Pacote aberto!", cards: newCards, updatedUser };
};


// --- MARKETPLACE LOGIC ---

export const getMarketListings = (): MarketListing[] => {
    const data = localStorage.getItem(MARKET_KEY);
    return data ? JSON.parse(data) : [];
};

const saveMarketListings = (listings: MarketListing[]) => {
    localStorage.setItem(MARKET_KEY, JSON.stringify(listings));
};

export const listCardForSale = (user: User, cardId: string, price: number): { success: boolean, message: string, updatedUser?: User } => {
    if (user.credits < 1) {
        return { success: false, message: "Créditos insuficientes para pagar a taxa de anúncio (1 Crédito)." };
    }

    const cardIndex = user.collection.findIndex(c => c.id === cardId);
    if (cardIndex === -1) {
        return { success: false, message: "Carta não encontrada na coleção." };
    }

    const card = user.collection[cardIndex];
    
    // Create Listing
    const listing: MarketListing = {
        id: generateId(),
        card: card,
        price: Math.floor(price), // Ensure integer
        sellerId: user.id,
        sellerName: user.name,
        createdAt: Date.now()
    };

    // Update Market
    const listings = getMarketListings();
    listings.push(listing);
    saveMarketListings(listings);

    // Update User (Remove card, Deduct 1 credit)
    const updatedCollection = [...user.collection];
    updatedCollection.splice(cardIndex, 1);
    
    const updatedUser = {
        ...user,
        credits: user.credits - 1,
        collection: updatedCollection
    };
    saveUser(updatedUser);

    return { success: true, message: "Carta anunciada com sucesso!", updatedUser };
};

export const buyCardFromMarket = (buyer: User, listingId: string): { success: boolean, message: string, updatedUser?: User } => {
    const listings = getMarketListings();
    const listingIndex = listings.findIndex(l => l.id === listingId);

    if (listingIndex === -1) {
        return { success: false, message: "Anúncio não encontrado ou já vendido." };
    }

    const listing = listings[listingIndex];

    if (listing.sellerId === buyer.id) {
        // Cancel Listing (Return card to owner)
        listings.splice(listingIndex, 1);
        saveMarketListings(listings);
        
        const updatedUser = {
            ...buyer,
            collection: [...buyer.collection, listing.card]
        };
        saveUser(updatedUser);
        return { success: true, message: "Anúncio cancelado. Carta devolvida.", updatedUser };
    }

    if (buyer.credits < listing.price) {
        return { success: false, message: "Créditos insuficientes." };
    }

    // Process Transaction
    // 1. Remove listing
    listings.splice(listingIndex, 1);
    saveMarketListings(listings);

    // 2. Calculate seller revenue (90%)
    const sellerRevenue = Math.floor(listing.price * 0.9);

    // 3. Update Buyer (Add card, Remove Credits)
    const updatedBuyer = {
        ...buyer,
        credits: buyer.credits - listing.price,
        collection: [...buyer.collection, listing.card]
    };
    saveUser(updatedBuyer);
    
    return { success: true, message: `Compra realizada! Custou ${listing.price} créditos.`, updatedUser: updatedBuyer };
};
