import { useState, useEffect } from 'react';
import Menu from './components/Menu';
import Game from './components/Game';
import Settings from './components/Settings';

export default function App() {
  const [gameState, setGameState] = useState('menu'); // 'menu', 'game', 'settings'
  const [gameMode, setGameMode] = useState('archer'); // 'archer', 'gunship'
  const [stats, setStats] = useState({
    coins: 0,
    bowDamage: 1,
    drawSpeed: 1, // multiplier
    unlockedBows: ['default'],
    unlockedArrows: ['default'],
    equippedBow: 'default',
    equippedArrow: 'default',
  });

  // Load stats from local storage
  useEffect(() => {
    const saved = localStorage.getItem('archerStats');
    if (saved) {
      setStats(prev => ({ ...prev, ...JSON.parse(saved) }));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('archerStats', JSON.stringify(stats));
  }, [stats]);

  const addCoins = (amount) => {
    setStats(prev => ({ ...prev, coins: prev.coins + amount }));
  };

  const upgradeDamage = () => {
    const cost = stats.bowDamage * 50;
    if (stats.coins >= cost) {
      setStats(prev => ({
        ...prev,
        coins: prev.coins - cost,
        bowDamage: prev.bowDamage + 1
      }));
    }
  };

  const upgradeDrawSpeed = () => {
    const cost = Math.floor(stats.drawSpeed * 100);
    if (stats.coins >= cost && stats.drawSpeed < 3) {
      setStats(prev => ({
        ...prev,
        coins: prev.coins - cost,
        drawSpeed: prev.drawSpeed + 0.2
      }));
    }
  };

  const buySkin = (type, name, price) => {
    if (stats.coins >= price) {
      setStats(prev => ({
        ...prev,
        coins: prev.coins - price,
        [type === 'bow' ? 'unlockedBows' : 'unlockedArrows']: [...prev[type === 'bow' ? 'unlockedBows' : 'unlockedArrows'], name]
      }));
    }
  };

  const equipSkin = (type, name) => {
    setStats(prev => ({
      ...prev,
      [type === 'bow' ? 'equippedBow' : 'equippedArrow']: name
    }));
  };

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#0f0f13] font-sans selection:bg-[#ff4757] selection:text-white">
      {gameState === 'menu' && (
        <Menu 
          onStart={(mode) => {
            setGameMode(mode);
            setGameState('game');
          }} 
          onSettings={() => setGameState('settings')}
          stats={stats}
          upgradeDamage={upgradeDamage}
          upgradeDrawSpeed={upgradeDrawSpeed}
          buySkin={buySkin}
          equipSkin={equipSkin}
        />
      )}
      {gameState === 'game' && (
        <Game 
          onBack={() => setGameState('menu')} 
          stats={stats}
          addCoins={addCoins}
          mode={gameMode}
        />
      )}
      {gameState === 'settings' && (
        <Settings onBack={() => setGameState('menu')} />
      )}
    </div>
  );
}
