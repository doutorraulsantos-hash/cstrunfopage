import React, { useState, useEffect, useMemo, useRef } from 'react';
import { HashRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { Navbar, Button, CardView, Modal, Pack3D, RankBadge } from './components/Components';
import { User, Card, Rarity, RARITY_PROBABILITY, RARITY_COLORS, MarketListing, DailyShopState, RankTier } from './types';
import { RARITY_BONUS, PACK_TYPES, RANK_SYSTEM, BATTLE_MAPS, BattleMap } from './constants';
import { getUser, saveUser, createGuestUser, createGoogleUser, clearUser, generatePromoPack, getMarketListings, listCardForSale, buyCardFromMarket, getDailyShop, buyDailyItem, buyShopPack, updateUserBattleStats, getLeaderboard, getRankFromPR } from './services/storageService';
import { Search, Filter, ShieldCheck, HelpCircle, Swords, Trophy, AlertTriangle, Coins, ShoppingCart, Tag, Zap, Clock, Box, User as UserIcon, TrendingUp, TrendingDown, Globe, Flag, Timer, X, Map as MapIcon, History as HistoryIcon, ScrollText, LogIn, Mail, Lock, UserPlus, Fingerprint, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

// SUPABASE IMPORTS
import { supabase } from './lib/supabaseClient';
import { signInWithGoogle, signOut, onAuthStateChange, signInWithEmail, signUpWithEmail } from './lib/auth';
import { ensureProfile } from './lib/profile';
import { sendDebugPing } from './lib/debugPing';

// --- UTILS ---

const ATTR_LABELS: {[key: string]: string} = {
    aim: 'MIRA',
    impact: 'IMPACTO',
    experience: 'EXPERIÊNCIA',
    popularity: 'POPULARIDADE',
    leadership: 'LIDERANÇA'
};

// Simple Synth Sound Generator (No external files needed)
const playSound = (type: 'hover' | 'select' | 'win' | 'lose') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    
    if (type === 'hover') {
        // Short high blip
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, now);
        gain.gain.setValueAtTime(0.02, now);
        osc.start(now);
        osc.stop(now + 0.03);
    } else if (type === 'select') {
        // Tech confirm sound
        osc.type = 'square';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'win') {
        // Major Arpeggio
        osc.type = 'triangle';
        gain.gain.value = 0.1;
        [523.25, 659.25, 783.99].forEach((freq, i) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'triangle';
            o.connect(g);
            g.connect(ctx.destination);
            o.frequency.value = freq;
            g.gain.setValueAtTime(0.05, now + i*0.08);
            g.gain.exponentialRampToValueAtTime(0.001, now + i*0.08 + 0.3);
            o.start(now + i*0.08);
            o.stop(now + i*0.08 + 0.3);
        });
    } else if (type === 'lose') {
        // Low descending tone
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.linearRampToValueAtTime(50, now + 0.4);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    }
  } catch (e) {
    // Audio context might be blocked or not supported
  }
};

// --- PROFILE PAGE ---
const Profile: React.FC<{ user: User }> = ({ user }) => {
    const totalMatches = user.wins + user.losses;
    const winRate = totalMatches > 0 ? ((user.wins / totalMatches) * 100).toFixed(1) : '0.0';
    
    // Rank Progress Calculation
    const currentRankConfig = RANK_SYSTEM[user.rankTier] || RANK_SYSTEM[RankTier.SILVER];
    const rankKeys = Object.keys(RANK_SYSTEM) as RankTier[];
    const currentRankIndex = rankKeys.indexOf(user.rankTier);
    const nextRank = currentRankIndex < rankKeys.length - 1 ? rankKeys[currentRankIndex + 1] : null;
    const nextRankConfig = nextRank ? RANK_SYSTEM[nextRank] : null;
    
    let progress = 0;
    let progressLabel = "Rank Máximo";
    
    if (nextRankConfig && currentRankConfig) {
        const range = currentRankConfig.max - currentRankConfig.min;
        const currentInRank = user.pr - currentRankConfig.min;
        progress = Math.min(100, Math.max(0, (currentInRank / range) * 100));
        progressLabel = `${user.pr} / ${currentRankConfig.max + 1} PR`;
    } else {
        progress = 100;
        progressLabel = `${user.pr} PR`;
    }

    return (
        <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
            {/* Header */}
            <div className="bg-dark-panel p-8 rounded-lg border border-white/10 flex flex-col md:flex-row items-center gap-8">
                <div className="relative">
                    <div className="w-32 h-32 bg-gray-800 rounded-full flex items-center justify-center border-4 border-cyan-500 overflow-hidden shadow-[0_0_20px_rgba(6,182,212,0.5)]">
                        <UserIcon size={64} className="text-gray-400" />
                    </div>
                    <div className="absolute -bottom-2 -right-2">
                        <RankBadge rank={user.rankTier} size="md" showName={false} />
                    </div>
                </div>
                
                <div className="flex-1 text-center md:text-left space-y-2">
                    <h1 className="text-4xl font-cyber text-white">{user.name}</h1>
                    <div className="flex items-center justify-center md:justify-start gap-2 text-gray-400">
                        <RankBadge rank={user.rankTier} size="sm" showName={true} />
                        <span className="text-sm font-mono">| {user.pr} PR</span>
                    </div>
                    
                    {/* XP Bar */}
                    <div className="mt-4">
                        <div className="flex justify-between text-xs text-gray-400 mb-1">
                            <span>Progresso do Rank</span>
                            <span>{progressLabel}</span>
                        </div>
                        <div className="h-4 bg-gray-900 rounded-full border border-gray-700 overflow-hidden relative">
                            <div 
                                className="h-full bg-gradient-to-r from-cyan-600 to-purple-600 transition-all duration-1000 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                            {/* Stripes overlay */}
                            <div className="absolute inset-0 bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAYAAACp8Z5+AAAAIklEQVQIW2NkQAKrVq36zwjjgzhhYWGMYAEYB8RmROaABADeOQ8CXl/xfgAAAABJRU5ErkJggg==')] opacity-20"></div>
                        </div>
                        {nextRank && <p className="text-[10px] text-right mt-1 text-gray-500">Próximo: {nextRank}</p>}
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-dark-panel p-6 rounded-lg border border-white/5 text-center">
                    <Trophy className="mx-auto text-yellow-400 mb-2" size={24} />
                    <div className="text-3xl font-cyber text-white">{user.wins}</div>
                    <div className="text-xs text-gray-500 uppercase">Vitórias</div>
                </div>
                <div className="bg-dark-panel p-6 rounded-lg border border-white/5 text-center">
                    <AlertTriangle className="mx-auto text-red-400 mb-2" size={24} />
                    <div className="text-3xl font-cyber text-white">{user.losses}</div>
                    <div className="text-xs text-gray-500 uppercase">Derrotas</div>
                </div>
                <div className="bg-dark-panel p-6 rounded-lg border border-white/5 text-center">
                    <Swords className="mx-auto text-blue-400 mb-2" size={24} />
                    <div className="text-3xl font-cyber text-white">{totalMatches}</div>
                    <div className="text-xs text-gray-500 uppercase">Partidas</div>
                </div>
                <div className="bg-dark-panel p-6 rounded-lg border border-white/5 text-center">
                    <TrendingUp className="mx-auto text-green-400 mb-2" size={24} />
                    <div className="text-3xl font-cyber text-white">{winRate}%</div>
                    <div className="text-xs text-gray-500 uppercase">Winrate</div>
                </div>
            </div>
        </div>
    );
};

// ... [Leaderboard, PackReveal, Battle, Shop, Marketplace, Collection, Dashboard kept same] ...
// (Reusing existing components for brevity)

// --- LEADERBOARD PAGE ---
const Leaderboard: React.FC<{ user: User }> = ({ user }) => {
    const [players, setPlayers] = useState<User[]>([]);

    useEffect(() => {
        setPlayers(getLeaderboard(user));
    }, [user]);

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
            <header className="text-center mb-8">
                <h1 className="text-4xl font-cyber text-white mb-2 flex items-center justify-center gap-3">
                    <Globe className="text-cyan-400" size={40}/> RANKING GLOBAL
                </h1>
                <p className="text-gray-400">Os melhores agentes do servidor.</p>
            </header>

            <div className="bg-dark-panel rounded-lg border border-white/10 overflow-hidden">
                <table className="w-full text-left text-sm">
                    <thead className="bg-black/50 text-gray-400 font-tech uppercase tracking-wider">
                        <tr>
                            <th className="px-6 py-4">#</th>
                            <th className="px-6 py-4">Agente</th>
                            <th className="px-6 py-4 text-center">Rank</th>
                            <th className="px-6 py-4 text-center">PR</th>
                            <th className="px-6 py-4 text-center">W/L</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                        {players.map((player, index) => (
                            <tr 
                                key={player.id} 
                                className={`hover:bg-white/5 transition-colors ${player.id === user.id ? 'bg-cyan-900/20 border-l-2 border-cyan-500' : ''}`}
                            >
                                <td className="px-6 py-4 font-mono text-gray-500">
                                    {index + 1 === 1 ? '🥇' : index + 1 === 2 ? '🥈' : index + 1 === 3 ? '🥉' : index + 1}
                                </td>
                                <td className="px-6 py-4 font-bold text-white flex items-center gap-2">
                                    {player.name}
                                    {player.id === user.id && <span className="text-[10px] bg-cyan-500 text-black px-1 rounded font-bold">VOCÊ</span>}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex justify-center">
                                        <RankBadge rank={player.rankTier} size="sm" showName={false} />
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-center font-mono text-yellow-400">
                                    {player.pr}
                                </td>
                                <td className="px-6 py-4 text-center text-gray-400">
                                    <span className="text-green-400">{player.wins}</span> / <span className="text-red-400">{player.losses}</span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

// --- PACK OPENING SEQUENCE (For Shop Packs) ---
interface PackRevealProps {
    cards: Card[];
    onClose: () => void;
}

const PackReveal: React.FC<PackRevealProps> = ({ cards, onClose }) => {
    const [step, setStep] = useState(0); // 0: Start, 1..5: Cards
    
    // Auto advance first step
    useEffect(() => {
        const timer = setTimeout(() => setStep(1), 1000);
        return () => clearTimeout(timer);
    }, []);

    const nextCard = () => {
        if (step < cards.length) {
            playSound('select');
            setStep(s => s + 1);
        } else {
            onClose();
        }
    };

    const currentCard = cards[step - 1];

    useEffect(() => {
        if(currentCard) playSound('hover'); // Simple sound on reveal
    }, [currentCard])

    return (
        <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col items-center justify-center p-4">
             {step === 0 && (
                 <div className="animate-pulse text-cyan-500 font-cyber text-2xl">ABRINDO PACOTE...</div>
             )}

             {step > 0 && currentCard && (
                 <div className="flex flex-col items-center animate-scale-in">
                     <div className="relative mb-6 transform hover:scale-105 transition-transform duration-300">
                         {/* Particle effects for Epic/Legendary */}
                         {(currentCard.rarity === Rarity.LEGENDARY || currentCard.rarity === Rarity.EPIC) && (
                             <div className="absolute inset-0 -m-20 bg-gradient-radial from-yellow-500/30 to-transparent animate-pulse-fast rounded-full blur-2xl pointer-events-none"></div>
                         )}
                         
                         <CardView card={currentCard} className="w-64 sm:w-80 shadow-2xl" />
                     </div>
                     
                     <h2 className={`text-3xl font-cyber mb-2 ${RARITY_COLORS[currentCard.rarity].text} drop-shadow-lg`}>
                         {currentCard.rarity}
                     </h2>
                     <p className="text-gray-400 mb-8">{step} / {cards.length}</p>

                     <Button onClick={nextCard} size="lg" className="px-12">
                         {step < cards.length ? 'PRÓXIMA' : 'FINALIZAR'}
                     </Button>
                 </div>
             )}
        </div>
    );
};

// --- BATTLE PAGE (X1 System) ---

// Interface for Round History
interface RoundLog {
    roundNumber: number;
    mapName: string;
    playerCardName: string;
    playerCardRarity: Rarity;
    cpuCardName: string;
    cpuCardRarity: Rarity;
    attribute: string;
    playerValue: number;
    cpuValue: number;
    winner: 'player' | 'cpu' | 'draw';
}

const Battle: React.FC<{ user: User, updateUser: (u: User) => void }> = ({ user, updateUser }) => {
  const navigate = useNavigate();
  const [gameState, setGameState] = useState<'lobby' | 'shuffling' | 'playing' | 'gameOver'>('lobby');
  const [playerDeck, setPlayerDeck] = useState<Card[]>([]);
  const [cpuDeck, setCpuDeck] = useState<Card[]>([]);
  
  // Score state
  const [playerScore, setPlayerScore] = useState(0);
  const [cpuScore, setCpuScore] = useState(0);

  // Timers and AFK logic
  const MATCH_DURATION = 300; // 5 minutes
  const TURN_DURATION = 10; // 10 seconds
  const [matchTimeLeft, setMatchTimeLeft] = useState(MATCH_DURATION);
  const [turnTimeLeft, setTurnTimeLeft] = useState(TURN_DURATION);
  const [afkCount, setAfkCount] = useState(0);

  const [turn, setTurn] = useState<'player' | 'cpu'>('player');
  const [selectedAttribute, setSelectedAttribute] = useState<string | null>(null);
  const [roundWinner, setRoundWinner] = useState<'player' | 'cpu' | 'draw' | null>(null);
  const [log, setLog] = useState<string>("Escolha um atributo para duelar.");
  
  // Map System State
  const [currentMap, setCurrentMap] = useState<BattleMap>(BATTLE_MAPS[0]);

  // Round History
  const [roundHistory, setRoundHistory] = useState<RoundLog[]>([]);
  const historyEndRef = useRef<HTMLDivElement>(null);

  // Rank Result State
  const [battleResult, setBattleResult] = useState<{deltaPR: number, newPR: number, oldPR: number} | null>(null);
  
  // Current visible cards (top of the deck)
  const playerCard = playerDeck[0];
  const cpuCard = cpuDeck[0];

  // Auto-scroll history
  useEffect(() => {
      if (historyEndRef.current) {
          historyEndRef.current.scrollIntoView({ behavior: 'smooth' });
      }
  }, [roundHistory]);

  // --- MAP BUFF LOGIC ---
  const applyMapBuffs = (card: Card | undefined, map: BattleMap): Card | undefined => {
      if (!card) return undefined;
      const modifier = map.getModifier(card);
      
      if (modifier === 0) return card;

      // Apply modifier to ALL attributes
      return {
          ...card,
          attributes: {
              aim: Math.max(0, card.attributes.aim + modifier),
              impact: Math.max(0, card.attributes.impact + modifier),
              experience: Math.max(0, card.attributes.experience + modifier),
              popularity: Math.max(0, card.attributes.popularity + modifier),
              leadership: Math.max(0, card.attributes.leadership + modifier),
          }
      };
  };

  // Create temporary display cards with buffs applied
  const playerCardDisplay = useMemo(() => applyMapBuffs(playerCard, currentMap), [playerCard, currentMap]);
  const cpuCardDisplay = useMemo(() => applyMapBuffs(cpuCard, currentMap), [cpuCard, currentMap]);

  // Helper to check if a specific card has an active buff/debuff
  const getActiveEffectDescription = (card: Card | undefined) => {
      if (!card) return null;
      const mod = currentMap.getModifier(card);
      if (mod === 0) return null;
      const sign = mod > 0 ? '+' : '';
      return `${sign}${mod} em tudo`;
  };

  const canPlay = user.collection.length >= 30;

  const startGame = () => {
    if (!canPlay) return;
    playSound('select');
    setGameState('shuffling');
    setLog("Embaralhando decks...");
    setBattleResult(null);
    setPlayerScore(0);
    setCpuScore(0);
    setMatchTimeLeft(MATCH_DURATION);
    setTurnTimeLeft(TURN_DURATION);
    setAfkCount(0);
    setRoundHistory([]);
    
    // Pick random map for first round
    const randomMapIndex = Math.floor(Math.random() * BATTLE_MAPS.length);
    setCurrentMap(BATTLE_MAPS[randomMapIndex]);

    setTimeout(() => {
        // 1. Pick 30 cards from user, shuffle, take 20
        const shuffledCollection = [...user.collection].sort(() => Math.random() - 0.5);
        const userGameDeck = shuffledCollection.slice(0, 20);

        // 2. Generate CPU Deck (20 cards)
        const cpuGameDeck = generatePromoPack().slice(0, 20).map(c => ({...c, id: `cpu-${c.id}`})); 

        setPlayerDeck(userGameDeck);
        setCpuDeck(cpuGameDeck);
        setTurn(Math.random() > 0.5 ? 'player' : 'cpu');
        setGameState('playing');
        setLog("A partida começou! O mapa foi definido.");
    }, 2000);
  };

  // Match Timer Logic
  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = setInterval(() => {
        setMatchTimeLeft(prev => {
            if (prev <= 1) {
                clearInterval(timer);
                finishGame({ reason: 'time' }); // Time limit reached
                return 0;
            }
            return prev - 1;
        });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState]);

  // Turn Timer Logic
  useEffect(() => {
      if (gameState !== 'playing' || turn !== 'player' || selectedAttribute || roundWinner) return;

      const timer = setInterval(() => {
          setTurnTimeLeft(prev => {
              if (prev <= 1) {
                  // Time's up for turn
                  clearInterval(timer);
                  handleAutoPick();
                  return 0;
              }
              return prev - 1;
          });
      }, 1000);

      return () => clearInterval(timer);
  }, [gameState, turn, selectedAttribute, roundWinner]);

  // Reset turn timer when turn changes to player
  useEffect(() => {
      if (turn === 'player' && !selectedAttribute) {
          setTurnTimeLeft(TURN_DURATION);
      }
  }, [turn, playerDeck.length]);


  // Check Game Over conditions (Deck Empty)
  useEffect(() => {
    if (gameState === 'playing') {
        // Since we shift cards every round, we just check if empty
        if (playerDeck.length === 0) {
            finishGame();
        }
    }
  }, [playerDeck, gameState]);

  const handleAutoPick = () => {
      if (afkCount >= 2) {
          // This is the 3rd strike (0, 1, 2)
          finishGame({ reason: 'afk' });
          return;
      }
      
      setAfkCount(prev => prev + 1);
      
      // Pick random attribute
      if (playerCardDisplay) {
          const attrs = Object.keys(playerCardDisplay.attributes);
          const randomAttr = attrs[Math.floor(Math.random() * attrs.length)];
          setLog(`Tempo esgotado! Atributo ${ATTR_LABELS[randomAttr]} escolhido automaticamente.`);
          handleDuel(randomAttr, true);
      }
  };

  const handleSurrender = () => {
      if (confirm("Tem certeza que deseja desistir? Isso contará como derrota.")) {
          finishGame({ reason: 'surrender' });
      }
  };

  const finishGame = (options?: { reason?: 'time' | 'afk' | 'surrender' }) => {
      let isWin = playerScore > cpuScore;
      
      if (options?.reason === 'surrender' || options?.reason === 'afk') {
          isWin = false;
      }

      setGameState('gameOver');
      
      const variance = Math.floor(Math.random() * 400) - 200;
      let opponentPR = user.pr + variance;
      if (opponentPR < 0) opponentPR = 0;

      const { user: updatedUser, deltaPR } = updateUserBattleStats(user, isWin, opponentPR);
      
      setBattleResult({
          deltaPR,
          newPR: updatedUser.pr,
          oldPR: user.pr
      });
      
      updateUser(updatedUser);
      playSound(isWin ? 'win' : 'lose');
      
      if (options?.reason === 'surrender') setLog("Você desistiu da partida.");
      if (options?.reason === 'afk') setLog("Derrota por inatividade (AFK).");
      if (options?.reason === 'time') setLog("Tempo de partida esgotado!");
  };

  // CPU Turn Logic
  useEffect(() => {
    if (gameState === 'playing' && turn === 'cpu' && !selectedAttribute && !roundWinner) {
       setLog("Vez do Oponente...");
       setTimeout(() => {
           if(!cpuCardDisplay) return;
           // CPU Simple AI - Uses BUFFED Stats
           const bonus = RARITY_BONUS[cpuCardDisplay.rarity];
           const attrs = cpuCardDisplay.attributes;
           const bestAttr = Object.keys(attrs).reduce((a, b) => 
               (attrs[a as keyof typeof attrs] + bonus) > (attrs[b as keyof typeof attrs] + bonus) ? a : b
           );
           handleDuel(bestAttr);
       }, 2000);
    }
  }, [gameState, turn, selectedAttribute, roundWinner, cpuCardDisplay]);


  const handleDuel = (attr: string, isAuto: boolean = false) => {
    if (!playerCardDisplay || !cpuCardDisplay) return;
    
    if (!isAuto) {
        setAfkCount(0);
    }
    
    setSelectedAttribute(attr);
    playSound('select');
    
    // Calculate Scores using BUFFED Stats
    const playerBonus = RARITY_BONUS[playerCardDisplay.rarity];
    const cpuBonus = RARITY_BONUS[cpuCardDisplay.rarity];
    
    const playerVal = playerCardDisplay.attributes[attr as keyof typeof playerCardDisplay.attributes] + playerBonus;
    const cpuVal = cpuCardDisplay.attributes[attr as keyof typeof cpuCardDisplay.attributes] + cpuBonus;

    let winner: 'player' | 'cpu' | 'draw' = 'draw';
    if (playerVal > cpuVal) winner = 'player';
    else if (cpuVal > playerVal) winner = 'cpu';

    setRoundWinner(winner);
    
    // LOG ROUND HISTORY
    const newLog: RoundLog = {
        roundNumber: 20 - playerDeck.length + 1,
        mapName: currentMap.name,
        playerCardName: playerCardDisplay.name,
        playerCardRarity: playerCardDisplay.rarity,
        cpuCardName: cpuCardDisplay.name,
        cpuCardRarity: cpuCardDisplay.rarity,
        attribute: ATTR_LABELS[attr],
        playerValue: playerVal,
        cpuValue: cpuVal,
        winner: winner
    };
    
    setRoundHistory(prev => [...prev, newLog]);

    if (winner === 'player') {
        setLog(`VOCÊ VENCEU A RODADA! +1 Ponto`);
        setTimeout(() => playSound('win'), 200);
    } else if (winner === 'cpu') {
        setLog(`OPONENTE VENCEU A RODADA! +1 Ponto`);
        setTimeout(() => playSound('lose'), 200);
    } else {
        setLog(`EMPATE! Nenhum ponto atribuído.`);
    }

    setTimeout(() => {
        resolveRound(winner);
    }, 2500);
  };

  const resolveRound = (winner: 'player' | 'cpu' | 'draw') => {
      if (winner === 'player') {
          setPlayerScore(s => s + 1);
          setTurn('player');
      } else if (winner === 'cpu') {
          setCpuScore(s => s + 1);
          setTurn('cpu');
      }

      const newPlayerDeck = [...playerDeck];
      const newCpuDeck = [...cpuDeck];
      newPlayerDeck.shift();
      newCpuDeck.shift();

      setPlayerDeck(newPlayerDeck);
      setCpuDeck(newCpuDeck);
      setSelectedAttribute(null);
      setRoundWinner(null);

      // CHANGE MAP FOR NEXT ROUND
      const randomMapIndex = Math.floor(Math.random() * BATTLE_MAPS.length);
      const newMap = BATTLE_MAPS[randomMapIndex];
      setCurrentMap(newMap);
      
      if (newPlayerDeck.length > 0) {
        setLog(winner === 'player' ? "Sua vez de escolher." : winner === 'cpu' ? "Vez do Oponente." : "Empate. Tente novamente.");
      }
  };

  const formatTime = (seconds: number) => {
      const m = Math.floor(seconds / 60);
      const s = seconds % 60;
      return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (gameState === 'lobby') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-6 animate-fade-in">
         <Swords size={64} className="text-cyan-400 animate-pulse" />
         <h1 className="text-4xl font-cyber text-white">ARENA DE DUELO (X1)</h1>
         <div className="max-w-md bg-dark-panel p-6 rounded-lg border border-white/10">
            <h3 className="text-xl font-bold mb-4 text-cyan-400">REGRAS DO COMBATE</h3>
            <ul className="text-left space-y-2 text-sm text-gray-300 mb-6">
                <li>• Deck de 20 cartas aleatórias da sua coleção.</li>
                <li>• <strong>Tempo Máximo:</strong> 5 minutos por partida.</li>
                <li>• <strong>Turno:</strong> 10 segundos para escolher.</li>
                <li>• <strong>Mapas:</strong> Mudam a cada rodada, afetando atributos!</li>
                <li>• Quem vencer a rodada ganha <strong>1 Ponto</strong>.</li>
            </ul>
            
            {canPlay ? (
                <Button size="lg" onClick={startGame} className="w-full">ENCONTRAR OPONENTE</Button>
            ) : (
                <div className="bg-red-500/10 border border-red-500 p-4 rounded text-red-400 flex items-center gap-2 text-sm">
                    <AlertTriangle size={20} />
                    <span>Você precisa de pelo menos 30 cartas. Abra mais pacotes! ({user.collection.length}/30)</span>
                </div>
            )}
         </div>
      </div>
    );
  }

  if (gameState === 'shuffling') {
      return (
          <div className="flex flex-col items-center justify-center min-h-[70vh]">
              <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-6"></div>
              <h2 className="text-2xl font-cyber animate-pulse">PREPARANDO DECK...</h2>
              <p className="text-gray-500">O sistema está selecionando seus melhores agentes.</p>
          </div>
      )
  }

  if (gameState === 'gameOver') {
      const isVictory = playerScore > cpuScore;
      const isDraw = playerScore === cpuScore;

      return (
          <div className="flex flex-col items-center justify-center min-h-[70vh] animate-fade-in relative z-10">
              <div className={`absolute inset-0 bg-gradient-radial ${isVictory ? 'from-yellow-500/10' : 'from-red-500/10'} to-transparent blur-2xl pointer-events-none`}></div>

              {isVictory ? (
                  <div className="text-center animate-bounce-slight">
                    <Trophy size={80} className="text-yellow-400 mb-4 mx-auto drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]" />
                    <h1 className="text-6xl font-cyber text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-600 mb-2 drop-shadow-sm">VITÓRIA</h1>
                    <p className="text-gray-300 text-xl font-mono">Placar Final: <span className="text-cyan-400">{playerScore}</span> x <span className="text-red-400">{cpuScore}</span></p>
                  </div>
              ) : isDraw ? (
                  <div className="text-center">
                    <ShieldCheck size={80} className="text-gray-400 mb-4 mx-auto" />
                    <h1 className="text-6xl font-cyber text-gray-400 mb-2">EMPATE</h1>
                    <p className="text-gray-300 text-xl font-mono">Placar Final: {playerScore} x {cpuScore}</p>
                  </div>
              ) : (
                  <div className="text-center">
                    <AlertTriangle size={80} className="text-red-500 mb-4 mx-auto drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]" />
                    <h1 className="text-6xl font-cyber text-red-600 mb-2">DERROTA</h1>
                    <p className="text-gray-300 text-xl font-mono">Placar Final: <span className="text-cyan-400">{playerScore}</span> x <span className="text-red-400">{cpuScore}</span></p>
                  </div>
              )}
              
              {log && <p className="text-gray-500 mt-2 text-sm">{log}</p>}
              
              {battleResult && (
                  <div className="bg-dark-panel p-8 rounded-xl border border-white/10 mt-8 text-center w-full max-w-sm backdrop-blur-md shadow-2xl relative overflow-hidden">
                      <div className={`absolute top-0 left-0 w-full h-1 ${battleResult.deltaPR >= 0 ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      
                      <h3 className="text-gray-400 text-sm uppercase tracking-widest mb-6">Atualização de Patente</h3>
                      
                      <div className="flex items-center justify-between px-4 mb-6">
                          <div className="flex flex-col items-center">
                              <span className="text-xs text-gray-500 mb-1">ANTERIOR</span>
                              <span className="text-2xl font-bold text-gray-300">{battleResult.oldPR}</span>
                          </div>
                          
                          <div className={`flex flex-col items-center ${battleResult.deltaPR >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              <span className="text-2xl font-bold">{battleResult.deltaPR >= 0 ? '+' : ''}{battleResult.deltaPR}</span>
                              <span className="text-[10px] uppercase">PTS</span>
                          </div>

                          <div className="flex flex-col items-center">
                              <span className="text-xs text-gray-500 mb-1">ATUAL</span>
                              <span className="text-3xl font-cyber text-white drop-shadow-md">{battleResult.newPR}</span>
                          </div>
                      </div>

                       <div className="flex justify-center mb-2">
                           <RankBadge rank={getRankFromPR(battleResult.newPR)} size="md" />
                       </div>
                  </div>
              )}

              <div className="mt-10 flex flex-col sm:flex-row gap-4 w-full max-w-md px-4">
                  <Button onClick={() => setGameState('lobby')} className="flex-1 py-4">
                     JOGAR NOVAMENTE
                  </Button>
                  <Button variant="secondary" onClick={() => navigate('/')} className="flex-1 py-4 border-white/20 hover:bg-white/10">
                     PÁGINA INICIAL
                  </Button>
              </div>
          </div>
      )
  }

  // --- PLAYING STATE UI ---
  const playerEffect = getActiveEffectDescription(playerCard);
  const cpuEffect = getActiveEffectDescription(cpuCard);

  return (
    <div className="max-w-7xl mx-auto pb-10 min-h-[80vh] flex flex-col relative animate-fade-in">
        
        {/* LAYOUT GRID: GAME + HISTORY */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            
            {/* --- LEFT: MAIN GAME AREA (3 cols) --- */}
            <div className="lg:col-span-3 flex flex-col relative">
                
                {/* TOP BAR: TIMER & SURRENDER */}
                <div className="flex justify-between items-center mb-2 px-2">
                    <div className={`flex items-center gap-2 font-mono text-xl font-bold ${matchTimeLeft < 60 ? 'text-red-500 animate-pulse' : 'text-gray-400'}`}>
                        <Clock size={20} />
                        {formatTime(matchTimeLeft)}
                    </div>
                    
                    <button 
                        onClick={handleSurrender}
                        className="flex items-center gap-2 text-xs text-red-500 hover:text-red-400 uppercase font-bold border border-red-900 bg-red-500/10 px-3 py-1.5 rounded transition-colors"
                    >
                        <Flag size={14} /> Desistir
                    </button>
                </div>

                {/* SCOREBOARD */}
                <div className="flex justify-between items-center bg-dark-panel p-4 rounded-lg border border-white/10 shadow-md mb-4 relative z-20">
                    <div className="text-center w-24">
                        <p className="text-xs text-gray-500 uppercase">Você</p>
                        <p className="text-4xl font-cyber text-cyan-400 leading-none">{playerScore}</p>
                        <p className="text-[10px] text-gray-600 mt-1">{playerDeck.length} cards</p>
                    </div>
                    <div className="flex-1 text-center px-4 relative">
                        <div className={`text-sm font-bold py-1 px-4 rounded-full inline-block transition-colors duration-300 ${turn === 'player' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500' : 'bg-red-500/20 text-red-400 border border-red-500'}`}>
                            {turn === 'player' ? 'SUA VEZ' : 'VEZ DO OPONENTE'}
                        </div>
                        <p className="text-xs text-gray-400 mt-2 min-h-[1.5em]">{log}</p>

                        {/* TURN TIMER BAR */}
                        {turn === 'player' && !selectedAttribute && (
                            <div className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-1/2 h-1 bg-gray-800 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full transition-all duration-1000 linear ${turnTimeLeft < 3 ? 'bg-red-500' : 'bg-cyan-500'}`}
                                    style={{ width: `${(turnTimeLeft / TURN_DURATION) * 100}%` }}
                                ></div>
                            </div>
                        )}
                    </div>
                    <div className="text-center w-24">
                        <p className="text-xs text-gray-500 uppercase">CPU</p>
                        <p className="text-4xl font-cyber text-red-400 leading-none">{cpuScore}</p>
                        <p className="text-[10px] text-gray-600 mt-1">{cpuDeck.length} cards</p>
                    </div>
                </div>

                {/* MAP TACTICAL PANEL */}
                <div className={`flex flex-col md:flex-row items-center justify-between p-4 mb-4 bg-black/80 border-2 rounded-lg backdrop-blur-md animate-fade-in transition-all duration-500 shadow-lg relative overflow-hidden ${currentMap.color === 'text-gray-400' ? 'border-gray-600' : currentMap.color.replace('text-', 'border-')}`}>
                     {/* Decorative BG pattern */}
                     <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] pointer-events-none"></div>
                     
                     <div className="flex items-center gap-4 z-10 w-full md:w-auto mb-3 md:mb-0">
                         <div className={`p-3 rounded-full bg-black/50 border ${currentMap.color === 'text-gray-400' ? 'border-gray-500' : currentMap.color.replace('text-', 'border-')}`}>
                             <MapIcon size={32} className={currentMap.color} />
                         </div>
                         <div className="text-left">
                             <h4 className={`font-cyber text-2xl font-bold leading-none ${currentMap.color} uppercase tracking-widest`}>{currentMap.name}</h4>
                             <p className="text-xs text-gray-300 mt-1 max-w-xs leading-tight">{currentMap.description}</p>
                         </div>
                     </div>

                     {/* ACTIVE BUFFS VISUALIZATION */}
                     <div className="flex flex-col items-end gap-2 z-10 w-full md:w-auto">
                         {playerEffect && (
                             <div className="flex items-center gap-2 bg-cyan-900/30 px-3 py-1 rounded border border-cyan-500/30">
                                 <span className="text-[10px] uppercase text-cyan-200 font-bold">VOCÊ:</span>
                                 <span className="text-xs text-white font-mono">{playerEffect}</span>
                                 <TrendingUp size={14} className="text-green-400" />
                             </div>
                         )}
                         {cpuEffect && (
                             <div className="flex items-center gap-2 bg-red-900/30 px-3 py-1 rounded border border-red-500/30">
                                 <span className="text-[10px] uppercase text-red-200 font-bold">CPU:</span>
                                 <span className="text-xs text-white font-mono">{cpuEffect}</span>
                                 <TrendingUp size={14} className="text-red-400" />
                             </div>
                         )}
                         {!playerEffect && !cpuEffect && (
                             <div className="text-xs text-gray-500 uppercase tracking-widest px-2">Nenhum efeito ativo</div>
                         )}
                     </div>
                </div>

                {/* ARENA */}
                <div className="flex-1 flex flex-col justify-between relative min-h-[450px]">
                    
                    {/* CPU CARD AREA (Top) */}
                    <div className="flex justify-center mb-4 perspective-1000">
                        {cpuCardDisplay && (
                            <div className={`relative transform transition-transform duration-500 ${roundWinner ? 'translate-y-10 scale-110' : ''}`}>
                                 {/* BUFF INDICATOR BADGE CPU */}
                                 {cpuEffect && (
                                     <div className="absolute -top-3 -right-3 z-30 bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg border border-white animate-bounce">
                                         {cpuEffect}
                                     </div>
                                 )}

                                 {/* Show card back unless round is resolved or revealed */}
                                 {selectedAttribute || roundWinner ? (
                                     <CardView 
                                        card={cpuCardDisplay} 
                                        showAttributes={true} 
                                        isRevealed={true}
                                        highlightAttribute={selectedAttribute || undefined}
                                        className={`w-48 shadow-[0_0_30px_rgba(239,68,68,0.3)] ${roundWinner === 'cpu' ? 'border-green-500' : roundWinner === 'player' ? 'opacity-50 grayscale' : ''}`} 
                                     />
                                 ) : (
                                     <div className="w-48 aspect-[3/4] bg-dark-card border-2 border-red-900 rounded-lg flex items-center justify-center relative overflow-hidden shadow-xl">
                                        <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,#330000_10px,#330000_20px)] opacity-20"></div>
                                        <div className="text-red-900 font-cyber text-4xl">CPU</div>
                                     </div>
                                 )}
                            </div>
                        )}
                    </div>

                    {/* VS BADGE */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
                        {roundWinner ? (
                            <div className={`text-4xl font-black font-cyber px-6 py-2 rounded transform scale-150 transition-all ${roundWinner === 'player' ? 'bg-cyan-500 text-black rotate-[-12deg] shadow-[0_0_30px_rgba(6,182,212,0.8)]' : roundWinner === 'cpu' ? 'bg-red-500 text-white rotate-[12deg] shadow-[0_0_30px_rgba(239,68,68,0.8)]' : 'bg-gray-500 text-white'}`}>
                                {roundWinner === 'player' ? 'WIN' : roundWinner === 'cpu' ? 'LOSE' : 'DRAW'}
                            </div>
                        ) : (
                            <div className="bg-black/80 border border-white/20 px-4 py-1 rounded-full text-xl font-cyber text-white">VS</div>
                        )}
                    </div>

                    {/* PLAYER AREA */}
                    <div className="flex items-end justify-center mt-4 pb-8 z-10 gap-4 sm:gap-8 min-h-[350px]">
                        
                        {/* PLAYER CARD */}
                        <div className="perspective-1000 relative w-56 aspect-[3/4]"> 
                             {playerCardDisplay && (
                                <div className={`w-full h-full relative transform transition-transform duration-500 ${roundWinner ? '-translate-y-10 scale-110' : ''}`}>
                                     {/* BUFF INDICATOR BADGE PLAYER */}
                                     {playerEffect && (
                                         <div className="absolute -top-3 -right-3 z-30 bg-green-500 text-black text-[10px] font-bold px-2 py-1 rounded-full shadow-lg border border-white animate-bounce">
                                             {playerEffect}
                                         </div>
                                     )}

                                     <CardView 
                                        card={playerCardDisplay} 
                                        showAttributes={true}
                                        highlightAttribute={selectedAttribute || undefined}
                                        className={`shadow-[0_0_30px_rgba(6,182,212,0.3)] ${roundWinner === 'player' ? 'border-green-500' : roundWinner === 'cpu' ? 'opacity-50 grayscale' : ''}`}
                                     />
                                </div>
                            )}
                        </div>

                        {/* CONTROLS (Vertical sidebar) */}
                        {!selectedAttribute && turn === 'player' && playerCardDisplay && (
                            <div className="flex flex-col gap-2 animate-slide-in-right bg-black/60 p-4 rounded-xl border border-cyan-500/30 backdrop-blur-sm shadow-[0_0_20px_rgba(6,182,212,0.2)]">
                                <div className="text-cyan-400 font-cyber text-xs mb-2 text-center uppercase tracking-widest animate-pulse flex justify-between items-center">
                                    <span>Selecione Atributo</span>
                                    <span className={`text-[10px] font-mono ${turnTimeLeft < 4 ? 'text-red-500' : 'text-gray-400'}`}><Timer size={10} className="inline mr-1"/>{turnTimeLeft}s</span>
                                </div>
                                {['aim', 'impact', 'experience', 'popularity', 'leadership'].map(attr => (
                                    <button
                                        key={attr}
                                        onClick={() => handleDuel(attr)}
                                        onMouseEnter={() => playSound('hover')}
                                        className="group relative flex items-center justify-between w-48 px-4 py-3 bg-dark-panel border border-gray-700 rounded hover:bg-cyan-500/20 hover:border-cyan-400 transition-all overflow-hidden"
                                    >
                                        {/* Hover Effect Background */}
                                        <div className="absolute inset-0 bg-cyan-400/10 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300"></div>
                                        
                                        <div className="relative z-10 flex flex-col items-start">
                                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider group-hover:text-cyan-300">
                                                {ATTR_LABELS[attr]}
                                            </span>
                                        </div>
                                        
                                        <div className="relative z-10 flex items-center gap-2">
                                            <span className="text-lg font-mono font-bold text-white group-hover:text-cyan-400 group-hover:scale-110 transition-transform">
                                                {playerCardDisplay.attributes[attr as keyof typeof playerCardDisplay.attributes] + RARITY_BONUS[playerCardDisplay.rarity]}
                                            </span>
                                            {/* Small bar chart visualization */}
                                            <div className="w-12 h-1 bg-gray-800 rounded-full overflow-hidden">
                                                <div 
                                                    className="h-full bg-cyan-500" 
                                                    style={{ width: `${(playerCardDisplay.attributes[attr as keyof typeof playerCardDisplay.attributes] / 100) * 100}%` }}
                                                ></div>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* --- RIGHT: ROUND HISTORY SIDEBAR (1 col) --- */}
            <div className="lg:col-span-1 bg-dark-panel border-l border-white/10 lg:h-[80vh] flex flex-col rounded-lg overflow-hidden shadow-xl">
                <div className="p-4 bg-black/50 border-b border-white/5 flex items-center gap-2">
                    <HistoryIcon size={18} className="text-cyan-400" />
                    <h3 className="font-cyber text-white text-sm uppercase tracking-widest">Histórico da Partida</h3>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-black/20">
                    {roundHistory.length === 0 ? (
                        <div className="text-center text-gray-600 text-xs py-10 flex flex-col items-center">
                            <ScrollText size={32} className="mb-2 opacity-50" />
                            <p>A batalha ainda não começou.</p>
                        </div>
                    ) : (
                        roundHistory.map((log, index) => (
                            <div key={index} className="bg-white/5 border border-white/5 rounded p-3 text-xs animate-fade-in hover:bg-white/10 transition-colors">
                                <div className="flex justify-between items-center mb-2 border-b border-white/5 pb-1">
                                    <span className="text-gray-500 font-mono">#{log.roundNumber}</span>
                                    <span className="text-[10px] text-gray-400 uppercase tracking-wide bg-white/5 px-2 rounded">{log.mapName}</span>
                                </div>
                                
                                <div className="space-y-1 mb-2">
                                    <div className="flex justify-between items-center">
                                        <span className={`font-bold ${RARITY_COLORS[log.playerCardRarity].text}`}>
                                            {log.playerCardName}
                                        </span>
                                        <span className={`font-mono ${log.winner === 'player' ? 'text-green-400 font-bold' : 'text-gray-400'}`}>
                                            {log.playerValue}
                                        </span>
                                    </div>
                                    <div className="flex justify-center text-[10px] text-gray-600 uppercase font-bold tracking-widest">VS</div>
                                    <div className="flex justify-between items-center">
                                        <span className={`font-bold ${RARITY_COLORS[log.cpuCardRarity].text}`}>
                                            {log.cpuCardName}
                                        </span>
                                        <span className={`font-mono ${log.winner === 'cpu' ? 'text-red-400 font-bold' : 'text-gray-400'}`}>
                                            {log.cpuValue}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex justify-between items-center pt-1 border-t border-white/5 text-[10px]">
                                    <span className="text-gray-400 uppercase">{log.attribute}</span>
                                    {log.winner === 'player' && <span className="text-cyan-400 font-bold uppercase">VITÓRIA</span>}
                                    {log.winner === 'cpu' && <span className="text-red-400 font-bold uppercase">DERROTA</span>}
                                    {log.winner === 'draw' && <span className="text-gray-400 font-bold uppercase">EMPATE</span>}
                                </div>
                            </div>
                        ))
                    )}
                    <div ref={historyEndRef} />
                </div>
            </div>

        </div>
    </div>
  );
};

// --- SHOP PAGE ---
const Shop: React.FC<{ user: User, updateUser: (u: User) => void }> = ({ user, updateUser }) => {
    const [dailyShop, setDailyShop] = useState<DailyShopState | null>(null);
    const [openedCards, setOpenedCards] = useState<Card[] | null>(null);

    useEffect(() => {
        setDailyShop(getDailyShop());
    }, []);

    const handleBuyDaily = (itemId: string) => {
        const result = buyDailyItem(user, itemId);
        if (result.success && result.updatedUser && result.updatedShop) {
            updateUser(result.updatedUser);
            setDailyShop(result.updatedShop);
            playSound('select');
            alert(result.message);
        } else {
            alert(result.message);
        }
    };

    const handleBuyPack = (packId: string) => {
        const result = buyShopPack(user, packId);
        if (result.success && result.updatedUser && result.cards) {
            updateUser(result.updatedUser);
            setOpenedCards(result.cards);
            playSound('win');
        } else {
            alert(result.message);
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-12 animate-fade-in pb-20">
            {openedCards && <PackReveal cards={openedCards} onClose={() => setOpenedCards(null)} />}

            {/* Daily Section */}
            <section>
                <div className="flex items-center gap-2 mb-6">
                    <Clock className="text-cyan-400" />
                    <h2 className="text-2xl font-cyber text-white">LOJA DIÁRIA</h2>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                    {dailyShop?.items.map(item => (
                        <div key={item.id} className="bg-dark-panel p-4 rounded-lg border border-white/10 flex flex-col items-center gap-4 relative">
                            {item.isSoldOut && (
                                <div className="absolute inset-0 z-20 bg-black/80 flex items-center justify-center rounded-lg">
                                    <span className="text-red-500 font-cyber text-xl rotate-[-15deg] border-4 border-red-500 px-4 py-1">ESGOTADO</span>
                                </div>
                            )}
                            <div className="w-full transform scale-90 origin-top">
                                <CardView card={item.card} />
                            </div>
                            <div className="w-full text-center">
                                <div className="flex items-center justify-center gap-1 text-yellow-400 font-bold text-xl mb-2">
                                    <Coins size={18} /> {item.price}
                                </div>
                                <Button 
                                    onClick={() => handleBuyDaily(item.id)} 
                                    disabled={item.isSoldOut || user.credits < item.price}
                                    className="w-full"
                                    variant={user.credits >= item.price ? 'primary' : 'ghost'}
                                >
                                    COMPRAR
                                </Button>
                                <p className="text-[10px] text-gray-500 mt-2">Estoque: {item.stock}/{item.maxStock}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Packs Section */}
            <section>
                <div className="flex items-center gap-2 mb-8">
                    <Box className="text-purple-400" />
                    <h2 className="text-2xl font-cyber text-white">PACOTES</h2>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8">
                    {Object.values(PACK_TYPES).map((pack: any) => (
                        <div key={pack.id} className="flex flex-col items-center gap-4">
                            <Pack3D 
                                color={pack.color} 
                                label={pack.name} 
                                onClick={() => handleBuyPack(pack.id)}
                            />
                            <div className="text-center">
                                <div className="text-yellow-400 font-bold mb-1 flex items-center justify-center gap-1">
                                    <Coins size={14}/> {pack.price}
                                </div>
                                <p className="text-xs text-gray-400 max-w-[150px]">{pack.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
};

// --- MARKETPLACE PAGE ---
const Marketplace: React.FC<{ user: User, updateUser: (u: User) => void }> = ({ user, updateUser }) => {
    const [listings, setListings] = useState<MarketListing[]>([]);

    useEffect(() => {
        setListings(getMarketListings());
    }, []);

    const handleBuy = (listingId: string) => {
        const result = buyCardFromMarket(user, listingId);
        if (result.success && result.updatedUser) {
            updateUser(result.updatedUser);
            setListings(getMarketListings()); // Refresh
            alert(result.message);
        } else {
            alert(result.message);
        }
    };

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
             <header className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-cyber text-white flex items-center gap-3">
                    <ShoppingCart className="text-green-400" /> MERCADO DA COMUNIDADE
                </h1>
                <div className="text-sm text-gray-400">
                    Taxa de venda: <span className="text-white">10%</span>
                </div>
            </header>

            {listings.length === 0 ? (
                <div className="text-center py-20 bg-dark-panel rounded-lg border border-white/5">
                    <ShoppingCart size={48} className="text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400">Nenhuma oferta disponível no momento.</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {listings.map(listing => (
                        <div key={listing.id} className="bg-dark-panel rounded-lg border border-white/10 overflow-hidden group hover:border-cyan-500 transition-colors">
                            <div className="p-2">
                                <CardView card={listing.card} showAttributes={false} className="w-full" />
                            </div>
                            <div className="p-3 bg-black/40">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-xs text-gray-400 truncate w-20">{listing.sellerName}</span>
                                    <div className="flex items-center gap-1 text-yellow-400 font-bold">
                                        <Coins size={12} /> {listing.price}
                                    </div>
                                </div>
                                {listing.sellerId === user.id ? (
                                    <Button onClick={() => handleBuy(listing.id)} variant="danger" size="sm" className="w-full text-[10px]">
                                        CANCELAR
                                    </Button>
                                ) : (
                                    <Button onClick={() => handleBuy(listing.id)} size="sm" className="w-full text-[10px]">
                                        COMPRAR
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

// --- COLLECTION PAGE ---
const Collection: React.FC<{ user: User, updateUser: (u: User) => void }> = ({ user, updateUser }) => {
    const [filterRarity, setFilterRarity] = useState<string>('ALL');
    const [selectedCard, setSelectedCard] = useState<Card | null>(null);
    const [sellPrice, setSellPrice] = useState<string>('10');

    const filteredCards = user.collection.filter(c => filterRarity === 'ALL' || c.rarity === filterRarity);

    const handleSell = () => {
        if (!selectedCard) return;
        const price = parseInt(sellPrice);
        if (isNaN(price) || price < 5) {
            alert("Preço mínimo é 5 créditos.");
            return;
        }

        const result = listCardForSale(user, selectedCard.id, price);
        if (result.success && result.updatedUser) {
            updateUser(result.updatedUser);
            setSelectedCard(null);
            alert("Carta anunciada!");
        } else {
            alert(result.message);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
             <header className="flex flex-col md:flex-row justify-between items-center gap-4">
                <h1 className="text-3xl font-cyber text-white flex items-center gap-3">
                    <Box className="text-blue-400" /> COLEÇÃO ({user.collection.length})
                </h1>
                
                <div className="flex gap-2 bg-dark-panel p-1 rounded-lg">
                    {['ALL', ...Object.values(Rarity)].map((r: any) => (
                        <button
                            key={r}
                            onClick={() => setFilterRarity(r)}
                            className={`px-3 py-1 rounded text-xs font-bold transition-colors ${filterRarity === r ? 'bg-cyan-500 text-black' : 'text-gray-400 hover:text-white'}`}
                        >
                            {r === 'ALL' ? 'TODAS' : r}
                        </button>
                    ))}
                </div>
            </header>

            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {filteredCards.map(card => (
                    <div key={card.id} onClick={() => setSelectedCard(card)} className="cursor-pointer transform hover:scale-105 transition-transform">
                        <CardView card={card} showAttributes={true} />
                    </div>
                ))}
            </div>

            {/* Card Detail / Sell Modal */}
            <Modal isOpen={!!selectedCard} onClose={() => setSelectedCard(null)}>
                {selectedCard && (
                    <div className="text-center">
                        <h3 className="text-xl font-cyber text-white mb-4">Gerenciar Carta</h3>
                        <div className="w-48 mx-auto mb-6">
                            <CardView card={selectedCard} />
                        </div>
                        
                        <div className="bg-black/30 p-4 rounded-lg mb-4">
                            <label className="block text-xs text-gray-400 mb-2">VENDER NO MERCADO</label>
                            <div className="flex gap-2">
                                <div className="relative flex-1">
                                    <Coins size={16} className="absolute left-3 top-2.5 text-yellow-400" />
                                    <input 
                                        type="number" 
                                        value={sellPrice}
                                        onChange={(e) => setSellPrice(e.target.value)}
                                        className="w-full bg-black border border-gray-700 rounded py-2 pl-9 text-white focus:border-cyan-500 outline-none"
                                        placeholder="Preço"
                                    />
                                </div>
                                <Button onClick={handleSell}>VENDER</Button>
                            </div>
                            <p className="text-[10px] text-gray-500 mt-2">Taxa de listagem: 1 Crédito</p>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

// --- DASHBOARD (HOME) ---
const Dashboard: React.FC<{ user: User }> = ({ user }) => {
    const navigate = useNavigate();
    
    // Calculate best attribute average
    const totalStats = user.collection.reduce((acc, card) => {
        acc.aim += card.attributes.aim;
        acc.impact += card.attributes.impact;
        return acc;
    }, { aim: 0, impact: 0 });
    
    const count = user.collection.length || 1;
    const avgAim = Math.round(totalStats.aim / count);
    const avgImpact = Math.round(totalStats.impact / count);

    return (
        <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
            {/* Hero Section */}
            <div className="bg-gradient-to-r from-gray-900 to-black border border-cyan-500/30 rounded-2xl p-8 md:p-12 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
                
                <div className="relative z-10">
                    <h1 className="text-4xl md:text-6xl font-cyber text-white mb-2">
                        OLÁ, <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">{user.name}</span>
                    </h1>
                    <p className="text-gray-400 text-lg mb-8 max-w-xl">
                        Sua jornada para o Global começa aqui. Gerencie seus cards, monte estratégias e domine o servidor.
                    </p>
                    
                    <div className="flex flex-wrap gap-4">
                        <Button size="lg" onClick={() => navigate('/battle')} className="shadow-[0_0_20px_rgba(6,182,212,0.4)]">
                            <Swords size={20} className="inline mr-2" /> IR PARA BATALHA
                        </Button>
                        <Button variant="secondary" size="lg" onClick={() => navigate('/shop')}>
                            <Box size={20} className="inline mr-2" /> ABRIR PACOTES
                        </Button>
                    </div>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-dark-panel p-6 rounded-xl border border-white/5 hover:border-cyan-500/50 transition-colors group">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-yellow-500/10 rounded-lg text-yellow-400 group-hover:scale-110 transition-transform">
                            <Coins size={24} />
                        </div>
                        <span className="text-xs text-gray-500 uppercase tracking-widest">Saldo</span>
                    </div>
                    <div className="text-3xl font-mono text-white font-bold">{user.credits}</div>
                    <div className="text-sm text-gray-400 mt-1">Créditos Disponíveis</div>
                </div>

                <div className="bg-dark-panel p-6 rounded-xl border border-white/5 hover:border-purple-500/50 transition-colors group">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-purple-500/10 rounded-lg text-purple-400 group-hover:scale-110 transition-transform">
                            <Trophy size={24} />
                        </div>
                        <span className="text-xs text-gray-500 uppercase tracking-widest">Rank Atual</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <RankBadge rank={user.rankTier} size="sm" showName={false} />
                        <div className="text-2xl font-cyber text-white">{user.rankTier}</div>
                    </div>
                    <div className="text-sm text-gray-400 mt-1">{user.pr} PR Points</div>
                </div>

                <div className="bg-dark-panel p-6 rounded-xl border border-white/5 hover:border-blue-500/50 transition-colors group">
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-blue-500/10 rounded-lg text-blue-400 group-hover:scale-110 transition-transform">
                            <Box size={24} />
                        </div>
                        <span className="text-xs text-gray-500 uppercase tracking-widest">Coleção</span>
                    </div>
                    <div className="text-3xl font-mono text-white font-bold">{user.collection.length}</div>
                    <div className="text-sm text-gray-400 mt-1">Cartas Totais</div>
                </div>
            </div>

            {/* Recent Activity / Mini Chart Placeholder */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div className="bg-dark-panel p-6 rounded-xl border border-white/5">
                     <h3 className="text-lg font-cyber text-white mb-4">MÉDIA DO ELENCO</h3>
                     <div className="space-y-4">
                         <div>
                             <div className="flex justify-between text-xs text-gray-400 mb-1">
                                 <span>MIRA MÉDIA</span>
                                 <span>{avgAim}/100</span>
                             </div>
                             <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                                 <div className="h-full bg-red-500" style={{ width: `${avgAim}%` }}></div>
                             </div>
                         </div>
                         <div>
                             <div className="flex justify-between text-xs text-gray-400 mb-1">
                                 <span>IMPACTO MÉDIO</span>
                                 <span>{avgImpact}/100</span>
                             </div>
                             <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                                 <div className="h-full bg-orange-500" style={{ width: `${avgImpact}%` }}></div>
                             </div>
                         </div>
                     </div>
                 </div>

                 <div className="bg-dark-panel p-6 rounded-xl border border-white/5 flex flex-col justify-center items-center text-center">
                     <h3 className="text-lg font-cyber text-white mb-2">NOVIDADES</h3>
                     <p className="text-gray-400 text-sm mb-4">Novos pacotes 'Elite' disponíveis na loja por tempo limitado!</p>
                     <Button variant="ghost" size="sm" onClick={() => navigate('/shop')}>VER LOJA</Button>
                 </div>
            </div>
        </div>
    );
};

// --- APP ROOT ---

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
        // Timeout para evitar loading infinito (3 segundos)
        const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve({ timeout: true }), 3000));
        
        try {
            // Tenta obter sessão Supabase
            const authPromise = supabase.auth.getSession();
            
            // Race: O que terminar primeiro ganha
            const result: any = await Promise.race([authPromise, timeoutPromise]);
            
            if (result.timeout) {
                console.warn("Supabase Auth timed out. Fallback to local storage.");
            } else if (result.error) {
                console.warn("Supabase Auth error:", result.error);
            } else if (result.data?.session?.user) {
                // Sessão encontrada
                try {
                    const profile = await ensureProfile(result.data.session.user);
                    if (profile && isMounted) {
                         const storedLocal = getUser();
                         let safeRank: RankTier = RankTier.SILVER;
                         if (Object.values(RankTier).includes(profile.rank_tier as RankTier)) {
                             safeRank = profile.rank_tier as RankTier;
                         }

                         const appUser: User = {
                            id: profile.id,
                            name: profile.nickname,
                            isGuest: false,
                            hasOpenedPromo: storedLocal?.hasOpenedPromo || false, 
                            credits: storedLocal?.credits || 100, 
                            collection: storedLocal?.collection || generatePromoPack(),
                            packHistory: [],
                            wins: 0, 
                            losses: 0,
                            pr: profile.rank_xp,
                            rankTier: safeRank
                        };
                        setUser(appUser);
                        // Sucesso, sai da função
                        return;
                    }
                } catch (pError) {
                    console.error("Profile load failed", pError);
                }
            }

            // Fallback: Se não tem sessão, ou deu erro, ou timeout
            const localUser = getUser();
            if (localUser && isMounted) {
                console.log("Loading local user");
                setUser(localUser);
            }

        } catch (err) {
            console.error("Auth init fatal error:", err);
            // Último recurso
            const localUser = getUser();
            if (localUser && isMounted) setUser(localUser);
        } finally {
            if (isMounted) setLoading(false);
        }
    };

    initializeAuth();

    // Subscribe to changes (apenas se auth funcionar)
    const { data: authListener } = onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
             const profile = await ensureProfile(session.user);
             if(profile) {
                 const storedLocal = getUser();
                 let safeRank: RankTier = RankTier.SILVER;
                 if (Object.values(RankTier).includes(profile.rank_tier as RankTier)) {
                     safeRank = profile.rank_tier as RankTier;
                 }
                 const appUser: User = {
                    id: profile.id,
                    name: profile.nickname,
                    isGuest: false,
                    hasOpenedPromo: storedLocal?.hasOpenedPromo || false, 
                    credits: storedLocal?.credits || 100, 
                    collection: storedLocal?.collection || generatePromoPack(),
                    packHistory: [],
                    wins: 0, 
                    losses: 0,
                    pr: profile.rank_xp,
                    rankTier: safeRank
                };
                setUser(appUser);
             }
        } else if (event === 'SIGNED_OUT') {
            setUser(null);
        }
    });

    return () => {
        isMounted = false;
        authListener.subscription.unsubscribe();
    };
  }, []);

  const handleUpdateUser = (updated: User) => {
      setUser(updated);
      saveUser(updated);
  };

  const handleLogout = async () => {
      await signOut();
      clearUser();
      setUser(null);
      window.location.hash = '/';
  };
  
  const handleGuestLogin = () => {
      const guest = createGuestUser();
      const promoCards = generatePromoPack();
      guest.collection = promoCards;
      guest.hasOpenedPromo = true;
      
      setUser(guest);
      saveUser(guest);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthError(null);
      setAuthLoading(true);

      try {
          if (authMode === 'login') {
              const { error } = await signInWithEmail(email, password);
              if (error) throw error;
          } else {
              const { error } = await signUpWithEmail(email, password, nickname);
              if (error) throw error;
              
              setAuthError("Cadastro realizado! Verifique seu email para confirmar ou faça login.");
              setAuthMode('login');
          }
      } catch (err: any) {
          setAuthError(err.message || "Ocorreu um erro. Tente novamente.");
      } finally {
          setAuthLoading(false);
      }
  };

  if (loading) return <div className="min-h-screen bg-black text-cyan-500 flex items-center justify-center font-cyber animate-pulse">CARREGANDO SISTEMA...</div>;

  return (
    <HashRouter>
      <div className="min-h-screen bg-dark-bg text-gray-100 font-sans selection:bg-cyan-500/30 selection:text-cyan-200 overflow-x-hidden">
        
        {!user ? (
          // LOGIN / REGISTER SCREEN
          <div className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=2670&auto=format&fit=crop')] bg-cover bg-center opacity-20"></div>
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 to-transparent"></div>
            
            <div className="z-10 text-center space-y-8 p-8 animate-fade-in w-full max-w-md">
                <div className="mb-4">
                   <h1 className="text-5xl md:text-7xl font-black font-cyber text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 drop-shadow-[0_0_20px_rgba(6,182,212,0.5)]">
                       CS TRUNFO
                   </h1>
                   <p className="text-gray-400 text-sm tracking-[0.5em] uppercase mt-2">Tactical Card Game</p>
                </div>

                <div className="bg-black/60 p-8 rounded-2xl border border-white/10 backdrop-blur-md shadow-[0_0_40px_rgba(0,0,0,0.8)]">
                    <h2 className="text-2xl font-cyber text-white mb-6 flex items-center justify-center gap-2">
                        {authMode === 'login' ? <LogIn className="text-cyan-400"/> : <UserPlus className="text-purple-400"/>}
                        {authMode === 'login' ? 'ACESSO AO SISTEMA' : 'NOVO AGENTE'}
                    </h2>
                    
                    {authError && (
                        <div className={`border text-xs p-3 rounded mb-4 ${authError.includes('realizado') ? 'bg-green-500/20 border-green-500 text-green-200' : 'bg-red-500/20 border-red-500 text-red-200'}`}>
                            {authError}
                        </div>
                    )}

                    <form onSubmit={handleAuthSubmit} className="space-y-4">
                        {authMode === 'register' && (
                            <div className="relative">
                                <UserIcon className="absolute left-3 top-3 text-gray-500" size={18} />
                                <input 
                                    type="text" 
                                    placeholder="Nome de Agente"
                                    value={nickname}
                                    onChange={(e) => setNickname(e.target.value)}
                                    className="w-full bg-black/50 border border-gray-700 rounded py-2.5 pl-10 text-white focus:border-cyan-500 outline-none transition-colors"
                                    required
                                />
                            </div>
                        )}
                        <div className="relative">
                            <Mail className="absolute left-3 top-3 text-gray-500" size={18} />
                            <input 
                                type="email" 
                                placeholder="Email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-black/50 border border-gray-700 rounded py-2.5 pl-10 text-white focus:border-cyan-500 outline-none transition-colors"
                                required
                            />
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-3 text-gray-500" size={18} />
                            <input 
                                type="password" 
                                placeholder="Senha" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-black/50 border border-gray-700 rounded py-2.5 pl-10 text-white focus:border-cyan-500 outline-none transition-colors"
                                required
                            />
                        </div>

                        <Button 
                            type="submit" 
                            size="lg" 
                            className="w-full py-3 mt-2" 
                            variant={authMode === 'login' ? 'primary' : 'secondary'}
                            disabled={authLoading}
                        >
                            {authLoading ? 'PROCESSANDO...' : authMode === 'login' ? 'ENTRAR' : 'CRIAR CONTA'}
                        </Button>
                    </form>

                    <div className="mt-6 pt-6 border-t border-white/10">
                        <p className="text-gray-400 text-sm mb-2">
                            {authMode === 'login' ? 'Ainda não tem cadastro?' : 'Já possui uma conta?'}
                        </p>
                        <button 
                            onClick={() => { setAuthMode(authMode === 'login' ? 'register' : 'login'); setAuthError(null); }}
                            className="text-cyan-400 hover:text-cyan-300 text-sm font-bold uppercase tracking-wider hover:underline"
                        >
                            {authMode === 'login' ? 'REGISTRAR-SE' : 'FAZER LOGIN'}
                        </button>
                    </div>

                    <div className="mt-4 pt-4 border-t border-white/10">
                         <button 
                            onClick={handleGuestLogin}
                            className="text-gray-500 hover:text-white text-xs font-mono uppercase tracking-widest hover:underline"
                        >
                            Entrar como Convidado
                        </button>
                    </div>
                </div>
            </div>
          </div>
        ) : (
          // APP LAYOUT
          <>
            <Navbar userName={user.name} userCredits={user.credits} userRank={user.rankTier} onLogout={handleLogout} />
            
            <main className="pt-24 px-4 pb-12">
              <Routes>
                <Route path="/" element={<Dashboard user={user} />} />
                <Route path="/collection" element={<Collection user={user} updateUser={handleUpdateUser} />} />
                <Route path="/shop" element={<Shop user={user} updateUser={handleUpdateUser} />} />
                <Route path="/marketplace" element={<Marketplace user={user} updateUser={handleUpdateUser} />} />
                <Route path="/battle" element={<Battle user={user} updateUser={handleUpdateUser} />} />
                <Route path="/leaderboard" element={<Leaderboard user={user} />} />
                <Route path="/profile" element={<Profile user={user} />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </main>
          </>
        )}
      </div>
    </HashRouter>
  );
};

export default App;