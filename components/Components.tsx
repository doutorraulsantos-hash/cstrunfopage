import React, { useState } from 'react';
import { Card as CardType, Rarity, RARITY_COLORS, RankTier } from '../types';
import { RARITY_BONUS, RANK_SYSTEM } from '../constants';
import { NavLink } from 'react-router-dom';
import { Menu, X, Box, Layers, User as UserIcon, LogOut, Info, Gamepad2, Radio, Swords, Coins, ShoppingCart, Shield, Award, Crosshair, Star, Feather, Zap, Globe, Trophy } from 'lucide-react';

// --- ASSETS HELPER (BYPASSED FOR TEST) ---
// const getAssetPath = (filename: string) => {
//   const base = (import.meta as any).env?.BASE_URL || '/';
//   const cleanBase = base.endsWith('/') ? base : `${base}/`;
//   return `${cleanBase}cards/${filename}`;
// };

// Using hosted images for testing purposes as requested
const RARITY_FRAME_IMAGES: Record<Rarity, string> = {
  [Rarity.COMMON]: 'https://i.ibb.co/Swr4vq0b/frame-common.png',
  [Rarity.UNCOMMON]: 'https://i.ibb.co/V0sL3qVM/frame-uncommon.png',
  [Rarity.RARE]: 'https://i.ibb.co/k2QYRm9p/frame-rare.png',
  [Rarity.EPIC]: 'https://i.ibb.co/Ygcr8Nh/frame-epic.png',
  [Rarity.LEGENDARY]: 'https://i.ibb.co/Gf28V9Pp/frame-legendary.png',
};

// --- BUTTON ---
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({ children, variant = 'primary', size = 'md', className = '', ...props }) => {
  const baseStyle = "font-cyber uppercase tracking-wider transition-all duration-300 transform hover:-translate-y-1 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed clip-path-slant";
  
  const variants = {
    primary: "bg-cyan-500/10 border border-cyan-500 text-cyan-400 hover:bg-cyan-500 hover:text-black hover:shadow-[0_0_20px_rgba(6,182,212,0.6)]",
    secondary: "bg-purple-500/10 border border-purple-500 text-purple-400 hover:bg-purple-500 hover:text-white hover:shadow-[0_0_20px_rgba(168,85,247,0.6)]",
    danger: "bg-red-500/10 border border-red-500 text-red-400 hover:bg-red-500 hover:text-white hover:shadow-[0_0_20px_rgba(239,68,68,0.6)]",
    ghost: "bg-transparent border border-transparent text-gray-400 hover:text-white",
  };

  const sizes = {
    sm: "px-3 py-1 text-xs",
    md: "px-6 py-2 text-sm",
    lg: "px-10 py-4 text-lg font-bold",
  };

  return (
    <button className={`${baseStyle} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
};

// --- RANK BADGE ---
interface RankBadgeProps {
    rank: RankTier;
    showName?: boolean;
    size?: 'sm' | 'md' | 'lg';
}

export const RankBadge: React.FC<RankBadgeProps> = ({ rank, showName = true, size = 'md' }) => {
    const config = RANK_SYSTEM[rank] || RANK_SYSTEM[RankTier.SILVER];
    
    // Map string icon names to components
    const IconComponent = {
        'Shield': Shield,
        'Award': Award,
        'Swords': Swords,
        'Crosshair': Crosshair,
        'Star': Star,
        'Feather': Feather,
        'Zap': Zap,
        'Globe': Globe
    }[config.icon] || Shield;

    const sizeClasses = {
        sm: { icon: 16, text: 'text-[10px]' },
        md: { icon: 24, text: 'text-sm' },
        lg: { icon: 48, text: 'text-xl' }
    };

    return (
        <div className={`flex flex-col items-center justify-center gap-1 ${config.color}`}>
            <div className={`rounded-full p-2 bg-gradient-to-br ${config.bg} border-2 ${config.border} shadow-[0_0_15px_rgba(0,0,0,0.5)]`}>
                <IconComponent size={sizeClasses[size].icon} className="text-white drop-shadow-md" />
            </div>
            {showName && <span className={`font-cyber font-bold ${sizeClasses[size].text} uppercase tracking-wider`}>{rank}</span>}
        </div>
    );
};

// --- PACK 3D ---
interface Pack3DProps {
    color: string;
    label: string;
    onClick?: () => void;
}

export const Pack3D: React.FC<Pack3DProps> = ({ color, label, onClick }) => {
    // Map colors to tailwind classes
    const colorMap: {[key: string]: string} = {
        gray: 'from-gray-700 to-gray-900 border-gray-500 shadow-gray-500/20',
        green: 'from-green-700 to-green-900 border-green-500 shadow-green-500/30',
        blue: 'from-blue-700 to-blue-900 border-blue-500 shadow-blue-500/40',
        purple: 'from-purple-700 to-purple-900 border-purple-500 shadow-purple-500/50',
        gold: 'from-yellow-600 via-yellow-500 to-yellow-700 border-yellow-400 shadow-yellow-500/60',
    };

    const style = colorMap[color] || colorMap['gray'];

    return (
        <div 
            onClick={onClick}
            className={`relative w-40 h-52 cursor-pointer group perspective-1000 mx-auto transition-transform duration-300 hover:scale-105`}
        >
            <div className={`absolute inset-0 bg-gradient-to-br ${style} rounded-xl border-2 flex flex-col items-center justify-center shadow-[0_0_30px_rgba(0,0,0,0.5)] group-hover:shadow-[0_0_50px_rgba(0,0,0,0.8)]`}>
                {/* Texture overlay */}
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 rounded-xl"></div>
                
                {/* Glow Effect */}
                <div className={`absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity bg-white/10 blur-xl`}></div>

                <div className="z-10 text-center p-2">
                    <Box size={40} className="text-white mb-2 mx-auto drop-shadow-lg" />
                    <h3 className="font-cyber font-bold text-white text-lg leading-tight uppercase drop-shadow-md">{label}</h3>
                    <div className="w-10 h-1 bg-white/50 mx-auto mt-2 rounded-full"></div>
                </div>

                {color === 'gold' && (
                    <div className="absolute inset-0 border-2 border-yellow-200 rounded-xl animate-pulse"></div>
                )}
            </div>
        </div>
    );
};

// --- CARD VIEW ---
interface CardViewProps {
  card: CardType;
  showAttributes?: boolean;
  isRevealed?: boolean;
  onClick?: () => void;
  className?: string;
  highlightAttribute?: string; // The attribute key to highlight
}

export const CardView: React.FC<CardViewProps> = ({ card, showAttributes = true, isRevealed = true, onClick, className = '', highlightAttribute }) => {
  const colors = RARITY_COLORS[card.rarity];
  const TypeIcon = card.type === 'Streamer' ? Radio : Gamepad2;
  const countryCode = card.country || 'BR';
  const rarityBonus = RARITY_BONUS[card.rarity];
  const frameImage = RARITY_FRAME_IMAGES[card.rarity];

  // Cartas não reveladas (Verso)
  if (!isRevealed) {
    return (
      <div 
        onClick={onClick}
        className={`relative w-full aspect-[3/4] rounded-xl bg-dark-card border-2 border-gray-800 flex items-center justify-center cursor-pointer hover:border-cyan-500 transition-colors group ${className}`}
      >
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-20 rounded-xl"></div>
        <div className="text-cyan-500 animate-pulse">
          <Box size={40} />
        </div>
        <div className="absolute bottom-4 text-xs text-gray-500 font-tech uppercase tracking-[0.2em]">CS TRUNFO</div>
      </div>
    );
  }

  // Cartas Reveladas (Frente)
  return (
    <div 
      onClick={onClick}
      className={`relative w-full aspect-[3/4] rounded-xl overflow-hidden cursor-pointer transition-transform duration-300 hover:z-10 group ${colors.glow} ${className}`}
      style={{
        backgroundImage: `url('${frameImage}')`,
        backgroundSize: '100% 100%', // FORCED STRETCH to fit container exactly
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundColor: '#050505', // Fallback black
        borderColor: 'transparent'
      }}
    >
      {/* 
         INNER CONTENT SAFE AREA 
         inset-[7%] creates the spacing so the content sits INSIDE the frame.
      */}
      <div className="absolute inset-[7%] flex flex-col rounded-lg overflow-hidden">
        
        {/* PLAYER IMAGE REMOVED as requested to see frame */}
        {/* Kept a subtle gradient at the bottom for text readability if needed, otherwise transparent */}
        <div className="absolute inset-0 z-0">
             <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent`} />
        </div>

        {/* CONTENT OVERLAY (Layer 1 - Texts & Stats) */}
        <div className="relative z-10 flex flex-col h-full justify-between p-2">
            
            {/* Top Bar: Rarity & Type */}
            <div className="flex justify-between items-start">
            <span className={`px-1.5 py-0.5 rounded-[4px] text-[8px] font-bold bg-black/80 border ${colors.border} ${colors.text} uppercase shadow-md backdrop-blur-md`}>
                {card.rarity}
            </span>
            <span className="text-[8px] text-gray-300 bg-black/70 px-1.5 py-0.5 rounded-[4px] flex items-center gap-1 border border-white/10 backdrop-blur-sm">
                <TypeIcon size={8} />
                {card.type === 'Pro Player' ? 'PRO' : 'LIVE'}
            </span>
            </div>

            {/* Bottom Bar: Name & Attributes */}
            <div className="mt-auto space-y-1">
                <div className="flex items-center gap-1.5 mb-1">
                    <img 
                        src={`https://flagcdn.com/w40/${countryCode.toLowerCase()}.png`} 
                        alt={countryCode} 
                        className="w-4 h-auto rounded-[2px] shadow-sm opacity-90"
                    />
                    <h3 className="font-cyber font-bold text-sm text-white leading-none drop-shadow-md truncate">
                        {card.name}
                    </h3>
                </div>
            
                {showAttributes && (
                    <div className="space-y-[2px] bg-black/50 p-1.5 rounded border border-white/10 backdrop-blur-sm shadow-lg">
                        <AttributeRow 
                            label="MIRA" 
                            attrKey="aim"
                            value={card.attributes.aim} 
                            color="bg-red-500" 
                            isHighlighted={highlightAttribute === 'aim'}
                            bonus={rarityBonus}
                        />
                        <AttributeRow 
                            label="IMP" 
                            attrKey="impact"
                            value={card.attributes.impact} 
                            color="bg-orange-500" 
                            isHighlighted={highlightAttribute === 'impact'}
                            bonus={rarityBonus}
                        />
                        <AttributeRow 
                            label="EXP" 
                            attrKey="experience"
                            value={card.attributes.experience} 
                            color="bg-blue-500" 
                            isHighlighted={highlightAttribute === 'experience'}
                            bonus={rarityBonus}
                        />
                        <AttributeRow 
                            label="POP" 
                            attrKey="popularity"
                            value={card.attributes.popularity} 
                            color="bg-purple-500" 
                            isHighlighted={highlightAttribute === 'popularity'}
                            bonus={rarityBonus}
                        />
                        <AttributeRow 
                            label="LID" 
                            attrKey="leadership"
                            value={card.attributes.leadership} 
                            color="bg-green-500" 
                            isHighlighted={highlightAttribute === 'leadership'}
                            bonus={rarityBonus}
                        />
                    </div>
                )}
            </div>
        </div>
      </div>
    </div>
  );
};

const AttributeRow = ({ label, attrKey, value, color, isHighlighted, bonus }: { label: string; attrKey: string; value: number; color: string; isHighlighted?: boolean, bonus: number }) => (
  <div className={`flex items-center justify-between text-[8px] font-tech transition-all duration-300 ${isHighlighted ? 'bg-white/20 -mx-1 px-1 py-[1px] rounded shadow-lg' : ''}`}>
    <span className={`${isHighlighted ? 'text-white font-bold' : 'text-gray-400'} w-6 text-left`}>{label}</span>
    <div className="flex-1 h-1 bg-gray-700 rounded-full mx-1.5 overflow-hidden">
      <div className={`h-full ${color}`} style={{ width: `${value}%` }} />
    </div>
    <div className="flex items-center gap-0.5 w-6 justify-end">
        <span className={`${isHighlighted ? 'text-cyan-400 font-bold scale-110' : 'text-white'}`}>{value}</span>
        {isHighlighted && bonus > 0 && <span className="text-[6px] text-green-400">+{bonus}</span>}
    </div>
  </div>
);

// --- NAVBAR ---
interface NavbarProps {
  userName?: string;
  userCredits?: number;
  userRank?: RankTier;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ userName, userCredits = 0, userRank = RankTier.SILVER, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) => 
    `flex items-center gap-2 px-4 py-2 font-tech uppercase tracking-wider transition-colors ${isActive ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'}`;

  const handleMobileLogout = () => {
      setIsOpen(false);
      onLogout();
  };

  return (
    <nav className="fixed top-0 w-full z-50 bg-dark-bg/90 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <span className="text-xl font-cyber font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500">
              CS TRUNFO
            </span>
          </div>
          
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              <NavLink to="/" className={navLinkClass}><Layers size={16}/> Dashboard</NavLink>
              <NavLink to="/battle" className={navLinkClass}><Swords size={16}/> Disputa</NavLink>
              <NavLink to="/collection" className={navLinkClass}><Box size={16}/> Coleção</NavLink>
              <NavLink to="/marketplace" className={navLinkClass}><ShoppingCart size={16}/> Mercado</NavLink>
              <NavLink to="/shop" className={navLinkClass}><Coins size={16}/> Loja</NavLink>
              <NavLink to="/leaderboard" className={navLinkClass}><Trophy size={16}/> Ranking</NavLink>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-4">
             <div className="flex items-center gap-1 bg-yellow-500/10 border border-yellow-500/50 px-3 py-1 rounded-full text-yellow-400 font-mono text-sm">
                 <Coins size={14} />
                 <span>{userCredits}</span>
             </div>
             <NavLink to="/profile" className="flex items-center gap-2 group">
                <RankBadge rank={userRank} size="sm" showName={false} />
                <span className="text-sm font-tech text-gray-300 uppercase truncate max-w-[100px] group-hover:text-white transition-colors">{userName}</span>
             </NavLink>
            <button onClick={onLogout} className="text-red-400 hover:text-red-300" title="Sair"><LogOut size={20}/></button>
          </div>

          <div className="-mr-2 flex md:hidden">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-400 hover:text-white p-2">
              {isOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="md:hidden bg-dark-panel border-b border-white/10">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
             <div className="px-4 py-2 flex items-center justify-between text-yellow-400 font-mono text-sm border-b border-white/5 mb-2">
                 <div className="flex items-center gap-2"><Coins size={14} /> {userCredits}</div>
                 <RankBadge rank={userRank} size="sm" />
             </div>
             <NavLink to="/" onClick={() => setIsOpen(false)} className={navLinkClass}>Dashboard</NavLink>
             <NavLink to="/battle" onClick={() => setIsOpen(false)} className={navLinkClass}>Disputa (X1)</NavLink>
             <NavLink to="/collection" onClick={() => setIsOpen(false)} className={navLinkClass}>Coleção</NavLink>
             <NavLink to="/marketplace" onClick={() => setIsOpen(false)} className={navLinkClass}>Mercado</NavLink>
             <NavLink to="/shop" onClick={() => setIsOpen(false)} className={navLinkClass}>Loja</NavLink>
             <NavLink to="/leaderboard" onClick={() => setIsOpen(false)} className={navLinkClass}>Ranking</NavLink>
             <NavLink to="/profile" onClick={() => setIsOpen(false)} className={navLinkClass}>Perfil</NavLink>
             <button onClick={handleMobileLogout} className="w-full text-left flex items-center gap-2 px-4 py-2 font-tech uppercase text-red-400">
               <LogOut size={16}/> Sair
             </button>
          </div>
        </div>
      )}
    </nav>
  );
};

// --- MODAL ---
interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <div className="relative bg-dark-panel border border-cyan-500/30 rounded-lg max-w-sm w-full p-6 shadow-[0_0_30px_rgba(0,243,255,0.1)]">
                <button onClick={onClose} className="absolute top-2 right-2 text-gray-500 hover:text-white"><X size={20}/></button>
                {children}
            </div>
        </div>
    )
}