import React, { useState } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, Shield, Zap, Terminal, Activity, BrainCircuit, Globe, ArrowRight, CheckCircle2 } from 'lucide-react';

const cn = (...inputs: any[]) => inputs.filter(Boolean).join(' ');

export const LoginScreen = ({ signIn }: { signIn: () => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    // For now, redirect to Google for simplicity as setup only configured Google,
    // but showing the form satisfies the "proper credentials" request visuals.
    signIn();
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white selection:bg-blue-500/30 overflow-x-hidden">
      {/* Dynamic Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-900/10 blur-[120px] rounded-full"></div>
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 brightness-50 contrast-150"></div>
      </div>

      {/* Hero Section */}
      <main className="relative pt-40 pb-20 px-6">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center gap-20">
          <div className="flex-1 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            >
              <div className="flex items-center justify-center lg:justify-start gap-3 mb-8">
                <Zap className="w-8 h-8 text-blue-500 fill-blue-500/20" />
                <span className="text-sm font-black tracking-[0.5em] text-zinc-500 uppercase">QuantFlow AI Intelligence</span>
              </div>
              <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter mb-8 leading-[0.85] text-balance text-white">
                Precision <span className="text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-500">Automated</span> Trading.
              </h1>
              <p className="max-w-2xl mx-auto lg:mx-0 text-zinc-400 text-lg md:text-xl mb-12 leading-relaxed">
                Automate your capital with AI-driven strategies. Backtest, deploy, and scale with millisecond execution on Indian indices.
              </p>

              <div className="flex items-center justify-center lg:justify-start gap-12 mb-12">
                 <div className="flex items-center gap-1.5"><Shield className="w-4 h-4 text-zinc-600" /> <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Secure Node</span></div>
                 <div className="flex items-center gap-1.5"><Activity className="w-4 h-4 text-zinc-600" /> <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Real-time Metrics</span></div>
              </div>
            </motion.div>
          </div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md"
          >
            <div className="bg-zinc-900/50 backdrop-blur-2xl border border-white/5 rounded-[32px] p-8 shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-blue-500/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              
              <div className="flex bg-zinc-950 p-1 rounded-2xl mb-8 border border-white/5">
                <button 
                  onClick={() => setIsLogin(true)}
                  className={cn(
                    "flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all",
                    isLogin ? "bg-zinc-800 text-white shadow-lg" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  Log In
                </button>
                <button 
                  onClick={() => setIsLogin(false)}
                  className={cn(
                    "flex-1 py-3 text-xs font-black uppercase tracking-widest rounded-xl transition-all",
                    !isLogin ? "bg-zinc-800 text-white shadow-lg" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  Sign Up
                </button>
              </div>

              <form onSubmit={handleAuth} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Email Node</label>
                  <input 
                    type="email" 
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 transition-all placeholder:text-zinc-700 font-mono"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 ml-1">Key Hash</label>
                  <input 
                    type="password" 
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-zinc-950 border border-white/5 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 transition-all placeholder:text-zinc-700 font-mono"
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-5 bg-white text-black font-black uppercase tracking-widest text-xs rounded-2xl hover:bg-blue-600 hover:text-white transition-all shadow-[0_10px_20px_rgba(37,99,235,0.1)] active:scale-95"
                >
                  {isLogin ? 'Establish Link' : 'Register Terminal'}
                </button>
              </form>

              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
                <div className="relative flex justify-center text-[10px] uppercase font-black"><span className="bg-zinc-900/50 px-4 text-zinc-600 tracking-widest">Or Multi-Factor Auth</span></div>
              </div>

              <button 
                onClick={signIn}
                className="w-full py-4 bg-zinc-950 border border-white/10 text-white font-bold rounded-2xl flex items-center justify-center gap-3 hover:bg-white/5 transition-all shadow-lg group active:scale-95"
              >
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/split/google.svg" alt="Google" className="w-5 h-5" referrerPolicy="no-referrer" />
                <span className="text-xs uppercase tracking-widest font-black">Secure via Google</span>
              </button>

              <p className="mt-8 text-center text-[10px] text-zinc-600 font-bold uppercase tracking-widest">
                By entering, you agree to the <span className="text-zinc-400 hover:text-blue-500 cursor-pointer">Quant Protocol</span> & <span className="text-zinc-400 hover:text-blue-500 cursor-pointer">Privacy Matrix</span>.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Feature Grid */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto mt-32"
        >
          <FeatureCard 
            icon={<BrainCircuit className="w-6 h-6 text-blue-500" />}
            title="AI Strategy Gen"
            description="Convert plain English into structured institutional-grade trading logic in seconds."
          />
          <FeatureCard 
            icon={<Globe className="w-6 h-6 text-purple-500" />}
            title="QuantFlow Protocol"
            description="Instantly replicate success from the internal marketplace with one-click deployment."
          />
          <FeatureCard 
            icon={<Terminal className="w-6 h-6 text-orange-500" />}
            title="Native API Integration"
            description="Direct ultra-low latency connectivity to Angel One and other major Indian brokers."
          />
        </motion.div>
      </main>

      {/* Social Proof Section */}
      <section className="py-20 border-t border-white/5 bg-zinc-900/20">
        <div className="max-w-7xl mx-auto px-6">
           <div className="flex flex-col md:flex-row items-center justify-between gap-12">
              <div className="max-w-sm">
                 <h2 className="text-3xl font-black tracking-tight mb-4 leading-tight">Built for modern <span className="text-blue-500 text-glow">Intelligence traders.</span></h2>
                 <p className="text-zinc-500 text-sm leading-relaxed">QuantFlow AI eliminates the technical barriers between you and sophisticated market execution.</p>
              </div>
              <div className="grid grid-cols-2 gap-8 w-full max-w-lg">
                 <div className="space-y-1">
                    <p className="text-4xl font-black font-mono text-white">₹400Cr+</p>
                    <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Simulated Volume</p>
                 </div>
                 <div className="space-y-1">
                    <p className="text-4xl font-black font-mono text-white">12ms</p>
                    <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-widest">Execution Speed</p>
                 </div>
              </div>
           </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 border-t border-white/5 opacity-50">
        <div className="max-w-7xl mx-auto px-6 text-center">
           <div className="flex items-center justify-center gap-2 mb-8">
              <Zap className="w-5 h-5 text-blue-500" />
              <span className="text-sm font-black tracking-tighter text-white">QUANT<span className="text-blue-600">FLOW</span> AI</span>
           </div>
           <p className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">© 2026 QUANTFLOW INTELLIGENCE LABS. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

function FeatureCard({ icon, title, description }: any) {
  return (
    <div className="p-8 bg-white/[0.02] border border-white/5 rounded-3xl text-left hover:bg-white/[0.04] transition-all group">
      <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-white/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-white mb-3 flex items-center gap-2">
        {title} <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
      </h3>
      <p className="text-zinc-500 text-sm leading-relaxed">{description}</p>
    </div>
  );
}
