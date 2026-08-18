import { ArrowLeft } from 'lucide-react';

export default function Settings({ onBack }) {
  return (
    <div className="flex flex-col items-center justify-center h-full relative">
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-5" style={{
        backgroundImage: 'radial-gradient(circle at center, #ffffff 0%, transparent 60%)'
      }}></div>

      <div className="w-full max-w-xl bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-10 relative shadow-2xl z-10">
        <button 
          onClick={onBack}
          className="absolute top-8 left-8 text-gray-400 hover:text-white transition-colors bg-white/5 p-3 rounded-full hover:bg-white/10"
        >
          <ArrowLeft size={24} />
        </button>
        <h2 className="text-4xl font-black text-white mb-10 text-center tracking-tight">Settings</h2>
        
        <div className="space-y-6">
          <div className="flex items-center justify-between p-5 bg-black/40 rounded-2xl border border-white/5">
            <span className="text-xl text-white font-bold">Master Volume</span>
            <input type="range" className="accent-[#ff4757] w-40 cursor-pointer" />
          </div>
          <div className="flex items-center justify-between p-5 bg-black/40 rounded-2xl border border-white/5">
            <span className="text-xl text-white font-bold">Particles</span>
            <input type="checkbox" defaultChecked className="w-6 h-6 accent-[#ff4757] cursor-pointer" />
          </div>
          <div className="flex items-center justify-between p-5 bg-black/40 rounded-2xl border border-white/5">
            <span className="text-xl text-white font-bold">Screen Shake</span>
            <input type="checkbox" defaultChecked className="w-6 h-6 accent-[#ff4757] cursor-pointer" />
          </div>
        </div>

        <button 
          onClick={() => {
            if(confirm('Are you sure you want to reset all your progress?')) {
              localStorage.removeItem('archerStats');
              window.location.reload();
            }
          }}
          className="w-full mt-10 py-5 bg-red-500/10 text-red-400 border border-red-500/20 rounded-2xl font-bold text-xl hover:bg-red-500/20 transition-all shadow-[0_0_20px_rgba(239,68,68,0.1)] hover:shadow-[0_0_30px_rgba(239,68,68,0.2)]"
        >
          Reset All Progress
        </button>
      </div>
    </div>
  );
}
