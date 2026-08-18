import { useState } from 'react';
import { Play, Settings as SettingsIcon, Zap, Target, Coins, Paintbrush, Shield, Rocket } from 'lucide-react';

export default function Menu({ onStart, onSettings, stats, upgradeDamage, upgradeDrawSpeed, buySkin, equipSkin }) {
  const [activeTab, setActiveTab] = useState('upgrades'); // 'upgrades', 'customize'
  
  const damageCost = stats.bowDamage * 50;
  const speedCost = Math.floor(stats.drawSpeed * 100);
  const maxSpeed = stats.drawSpeed >= 3;

  const bows = [
    { id: 'default', name: 'Standard Compound', price: 0, color: 'text-gray-300' },
    { id: 'neon', name: 'Neon String', price: 200, color: 'text-pink-400' },
    { id: 'void', name: 'Void Caller', price: 500, color: 'text-purple-500' },
  ];

  const arrows = [
    { id: 'default', name: 'Steel Head', price: 0, color: 'text-gray-300' },
    { id: 'plasma', name: 'Plasma Shaft', price: 200, color: 'text-green-400' },
    { id: 'laser', name: 'Laser Beam', price: 500, color: 'text-red-500' },
  ];

  const renderSkinItem = (type, item) => {
    const isUnlocked = type === 'bow' ? stats.unlockedBows.includes(item.id) : stats.unlockedArrows.includes(item.id);
    const isEquipped = type === 'bow' ? stats.equippedBow === item.id : stats.equippedArrow === item.id;

    return (
      <div key={item.id} className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
        isEquipped ? 'bg-white/10 border-white/40 shadow-[0_0_15px_rgba(255,255,255,0.1)]' : 'bg-black/40 border-white/5 hover:bg-black/60'
      }`}>
        <div className="flex flex-col">
          <span className={`font-bold text-lg ${item.color} drop-shadow-md`}>{item.name}</span>
          {!isUnlocked && <span className="text-gray-500 text-sm font-medium flex items-center gap-1"><Coins size={14}/> {item.price}</span>}
        </div>
        
        {isEquipped ? (
          <span className="px-4 py-2 bg-green-500/20 text-green-400 font-bold rounded-xl text-sm border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.2)]">EQUIPPED</span>
        ) : isUnlocked ? (
          <button 
            onClick={() => equipSkin(type, item.id)}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-sm transition-all"
          >
            EQUIP
          </button>
        ) : (
          <button 
            onClick={() => buySkin(type, item.id, item.price)}
            disabled={stats.coins < item.price}
            className={`px-4 py-2 font-bold rounded-xl text-sm transition-all flex items-center gap-1 ${
              stats.coins >= item.price ? 'bg-yellow-400/20 text-yellow-400 hover:bg-yellow-400/30' : 'bg-white/5 text-gray-600 cursor-not-allowed'
            }`}
          >
            BUY
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center h-full relative overflow-y-auto">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-10" style={{
        backgroundImage: 'radial-gradient(circle at center, #ff4757 0%, transparent 60%)'
      }}></div>

      <h1 className="text-6xl md:text-8xl font-black text-white mb-2 tracking-tighter text-glow flex items-center gap-4 drop-shadow-2xl mt-10">
        INDIE ARCADE
      </h1>
      <p className="text-gray-400 mb-12 tracking-[0.3em] text-sm uppercase">Defend the Base</p>

      <div className="flex gap-4 mb-8 z-10 flex-col md:flex-row items-center">
        <button 
          onClick={() => onStart('archer')}
          className="group relative px-8 py-4 bg-[#ff4757] text-white rounded-2xl font-black text-xl hover:scale-105 transition-all shadow-[0_0_40px_rgba(255,71,87,0.4)] flex items-center gap-3 border border-red-400/50"
        >
          <Target className="group-hover:scale-110 transition-transform" size={24} />
          ARCHER MODE
        </button>
        <button 
          onClick={() => onStart('gunship')}
          className="group relative px-8 py-4 bg-[#00d2d3] text-white rounded-2xl font-black text-xl hover:scale-105 transition-all shadow-[0_0_40px_rgba(0,210,211,0.4)] flex items-center gap-3 border border-cyan-400/50"
        >
          <Rocket className="group-hover:scale-110 transition-transform" size={24} />
          GUNSHIP MODE
        </button>
        <button 
          onClick={onSettings}
          className="px-6 py-4 bg-white/5 text-white rounded-2xl font-bold text-xl hover:bg-white/10 transition-all border border-white/10 flex items-center gap-2 backdrop-blur-sm"
        >
          <SettingsIcon size={24} />
        </button>
      </div>

      <div className="w-full max-w-2xl bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden z-10 shadow-2xl flex flex-col mb-10">
        {/* Header / Tabs */}
        <div className="flex border-b border-white/10 bg-black/20">
          <button 
            onClick={() => setActiveTab('upgrades')}
            className={`flex-1 py-4 font-bold text-lg flex items-center justify-center gap-2 transition-all ${activeTab === 'upgrades' ? 'bg-white/10 text-white shadow-inner' : 'text-gray-500 hover:bg-white/5'}`}
          >
            <Shield size={20} /> UPGRADES
          </button>
          <button 
            onClick={() => setActiveTab('customize')}
            className={`flex-1 py-4 font-bold text-lg flex items-center justify-center gap-2 transition-all ${activeTab === 'customize' ? 'bg-white/10 text-white shadow-inner' : 'text-gray-500 hover:bg-white/5'}`}
          >
            <Paintbrush size={20} /> CUSTOMIZE
          </button>
        </div>

        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-3xl font-black text-white flex items-center gap-2">
              {activeTab === 'upgrades' ? 'Armory' : 'Skins'}
            </h2>
            <div className="flex items-center gap-3 text-yellow-400 font-bold bg-yellow-400/10 px-5 py-2.5 rounded-full text-xl shadow-[0_0_20px_rgba(250,204,21,0.2)] border border-yellow-400/20">
              <Coins size={24} />
              {stats.coins}
            </div>
          </div>

          {activeTab === 'upgrades' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-5 bg-black/40 rounded-2xl border border-white/5 transition-all hover:bg-black/60 shadow-inner">
                <div className="flex items-center gap-5">
                  <div className="p-4 bg-red-500/20 rounded-xl text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.2)]"><Target size={28}/></div>
                  <div>
                    <h3 className="text-white font-bold text-xl">Weapon Damage</h3>
                    <p className="text-gray-400 text-sm font-medium mt-1">Level {stats.bowDamage}</p>
                  </div>
                </div>
                <button 
                  onClick={upgradeDamage}
                  disabled={stats.coins < damageCost}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 text-lg ${
                    stats.coins >= damageCost ? 'bg-white/10 hover:bg-white/20 text-white shadow-lg' : 'bg-white/5 text-gray-600 cursor-not-allowed'
                  }`}
                >
                  <Coins size={20} /> {damageCost}
                </button>
              </div>

              <div className="flex items-center justify-between p-5 bg-black/40 rounded-2xl border border-white/5 transition-all hover:bg-black/60 shadow-inner">
                <div className="flex items-center gap-5">
                  <div className="p-4 bg-blue-500/20 rounded-xl text-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.2)]"><Zap size={28}/></div>
                  <div>
                    <h3 className="text-white font-bold text-xl">Fire/Draw Speed</h3>
                    <p className="text-gray-400 text-sm font-medium mt-1">Speed x{stats.drawSpeed.toFixed(1)}</p>
                  </div>
                </div>
                <button 
                  onClick={upgradeDrawSpeed}
                  disabled={stats.coins < speedCost || maxSpeed}
                  className={`px-6 py-3 rounded-xl font-bold transition-all flex items-center gap-2 text-lg ${
                    maxSpeed ? 'bg-green-500/20 text-green-400' :
                    stats.coins >= speedCost ? 'bg-white/10 hover:bg-white/20 text-white shadow-lg' : 'bg-white/5 text-gray-600 cursor-not-allowed'
                  }`}
                >
                  {maxSpeed ? 'MAXED' : <><Coins size={20} /> {speedCost}</>}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'customize' && (
            <div className="grid grid-cols-2 gap-8">
              <div>
                <h3 className="text-gray-400 font-bold mb-4 flex items-center gap-2 uppercase tracking-wider text-sm"><Target size={16}/> Bow Skins</h3>
                <div className="space-y-3">
                  {bows.map(bow => renderSkinItem('bow', bow))}
                </div>
              </div>
              <div>
                <h3 className="text-gray-400 font-bold mb-4 flex items-center gap-2 uppercase tracking-wider text-sm"><Zap size={16}/> Arrow Skins</h3>
                <div className="space-y-3">
                  {arrows.map(arrow => renderSkinItem('arrow', arrow))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
