
import React, { useState, useEffect } from 'react';
import { 
  Car, 
  Link as LinkIcon, 
  ArrowRight, 
  Loader2, 
  CheckCircle2, 
  Copy, 
  Share2, 
  RefreshCcw,
  Layout,
  Instagram,
  Send,
  Info,
  Calculator,
  Wallet,
  Globe,
  Download
} from 'lucide-react';
import { analyzeCarListing, generateMarketingPost, generateCarImage, calculateCosts } from './services/geminiService';
import { AppState } from './types';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    isLoading: false,
    status: '',
    url: '',
    carData: null,
    post: null,
    error: null,
  });

  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') setDeferredPrompt(null);
    }
  };

  const handleProcess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.url) return;

    setState(prev => ({ ...prev, isLoading: true, error: null, status: 'Анализируем сайт...' }));

    try {
      const carDetails = await analyzeCarListing(state.url);
      setState(prev => ({ ...prev, carData: carDetails, status: 'Считаем пошлину и курсы ЦБ...' }));

      const calcResults = await calculateCosts(carDetails);
      setState(prev => ({ ...prev, status: 'Пишем продающий текст...' }));

      const postText = await generateMarketingPost(carDetails, calcResults);
      setState(prev => ({ ...prev, status: 'Создаем визуализацию...' }));

      const imageUrl = await generateCarImage(carDetails);

      setState(prev => ({
        ...prev,
        isLoading: false,
        post: { text: postText, imageUrl, calc: calcResults },
        status: 'Готово!',
      }));
    } catch (err: any) {
      console.error(err);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: err.message || 'Ошибка обработки. Проверьте ссылку.',
        status: '',
      }));
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert('Текст скопирован!');
  };

  const shareContent = async () => {
    if (navigator.share && state.post) {
      try {
        await navigator.share({
          title: `${state.carData?.make} ${state.carData?.model}`,
          text: state.post.text,
          url: state.url
        });
      } catch (err) {
        console.error("Error sharing:", err);
      }
    } else {
      copyToClipboard(state.post?.text || '');
    }
  };

  const reset = () => {
    setState({
      isLoading: false,
      status: '',
      url: '',
      carData: null,
      post: null,
      error: null,
    });
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 flex flex-col selection:bg-blue-500/30">
      <header className="sticky top-0 z-50 glass-panel border-b border-white/5 px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 rounded-lg">
            <Car size={20} className="text-white" />
          </div>
          <h1 className="font-orbitron text-base font-bold tracking-tight text-blue-400">AUTOPREMIUM AI</h1>
        </div>
        
        <div className="flex gap-2">
          {deferredPrompt && (
            <button 
              onClick={handleInstallClick}
              className="px-3 py-1.5 bg-blue-600/20 text-blue-400 text-xs font-bold rounded-full border border-blue-500/30 flex items-center gap-1"
            >
              <Download size={14} /> Установить
            </button>
          )}
          <button onClick={reset} className="p-2 hover:bg-white/5 rounded-full">
            <RefreshCcw size={18} className="text-slate-400" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 space-y-8">
        {!state.post && !state.isLoading && (
          <section className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2">
              <h2 className="text-3xl font-bold leading-tight">
                Превратите ссылку <br/><span className="text-blue-500">в готовый пост</span>
              </h2>
              <p className="text-slate-400 text-sm">
                Мы сами найдем курс валют, посчитаем таможню и подготовим контент для ваших соцсетей.
              </p>
            </div>

            <form onSubmit={handleProcess} className="space-y-4">
              <div className="glass-panel rounded-2xl p-2 flex flex-col gap-2">
                <div className="flex items-center px-4 gap-3 bg-slate-900/50 rounded-xl">
                  <LinkIcon className="text-blue-500 shrink-0" size={18} />
                  <input
                    type="url"
                    value={state.url}
                    onChange={(e) => setState(prev => ({ ...prev, url: e.target.value }))}
                    placeholder="Ссылка на Mobile.de, Auto.ru, Encar..."
                    className="bg-transparent border-none focus:ring-0 w-full py-5 text-base placeholder:text-slate-600 outline-none"
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={!state.url}
                  className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-bold py-5 rounded-xl transition-all flex items-center justify-center gap-2 btn-pulse"
                >
                  Рассчитать авто <ArrowRight size={18} />
                </button>
              </div>
            </form>

            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: <Calculator />, title: "Таможня 2025", desc: "Утиль и пошлины" },
                { icon: <Globe />, title: "Курсы ЦБ", desc: "Обновлено сейчас" },
                { icon: <Send />, title: "Для Telegram", desc: "Готовый текст" },
                { icon: <Instagram />, title: "AI Дизайн", desc: "Фото в 8K" },
              ].map((feature, i) => (
                <div key={i} className="glass-panel p-4 rounded-2xl border-white/5">
                  <div className="text-blue-500 mb-2">{feature.icon}</div>
                  <h3 className="font-semibold text-sm">{feature.title}</h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest">{feature.desc}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {state.isLoading && (
          <div className="flex flex-col items-center justify-center min-h-[40vh] space-y-6">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full animate-pulse"></div>
              <Loader2 size={64} className="text-blue-500 animate-spin relative z-10" />
            </div>
            <div className="text-center">
              <h3 className="text-xl font-medium text-slate-200">{state.status}</h3>
              <p className="text-slate-500 text-sm mt-1 italic">Gemini AI анализирует рынок...</p>
            </div>
          </div>
        )}

        {state.error && (
          <div className="bg-red-500/10 border border-red-500/20 p-5 rounded-3xl text-red-400">
            <p className="text-sm font-bold flex items-center gap-2 mb-1"><Info size={16}/> Ошибка</p>
            <p className="text-xs opacity-80">{state.error}</p>
            <button onClick={reset} className="mt-4 text-xs font-bold bg-white/5 px-4 py-2 rounded-full">Попробовать снова</button>
          </div>
        )}

        {state.post && state.carData && (
          <div className="space-y-6 pb-24 animate-in fade-in zoom-in-95 duration-500">
            
            <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-3xl p-6 shadow-2xl car-glow">
              <div className="flex justify-between items-start mb-6">
                <div className="bg-white/20 p-2.5 rounded-2xl">
                  <Wallet className="text-white" size={28} />
                </div>
                <div className="text-right">
                  <p className="text-blue-100/60 text-[10px] uppercase font-black tracking-[0.2em]">Итог в России</p>
                  <p className="text-white font-orbitron text-3xl font-bold">
                    {state.post.calc?.totalRub.toLocaleString('ru-RU')} ₽
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-4">
                <div>
                  <p className="text-blue-200/50 text-[10px] uppercase">Курс {state.carData.originalCurrency}</p>
                  <p className="text-white font-bold text-lg">{state.post.calc?.exchangeRate} ₽</p>
                </div>
                <div className="text-right">
                  <p className="text-blue-200/50 text-[10px] uppercase">Пошлина</p>
                  <p className="text-white font-bold text-lg">{state.post.calc?.customsDutyRub.toLocaleString('ru-RU')} ₽</p>
                </div>
              </div>
            </div>

            <div className="relative rounded-3xl overflow-hidden aspect-video shadow-2xl border border-white/10">
              {state.post.imageUrl ? (
                <img src={state.post.imageUrl} className="w-full h-full object-cover" alt="Car" />
              ) : (
                <div className="w-full h-full bg-slate-900 animate-pulse" />
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-orbitron text-[10px] text-blue-400 tracking-widest uppercase font-bold">Контент для поста</h3>
                <div className="flex gap-2">
                  <button 
                    onClick={() => copyToClipboard(state.post?.text || '')}
                    className="p-3 bg-white/5 rounded-2xl active:scale-90 transition-all"
                  >
                    <Copy size={20} className="text-slate-400" />
                  </button>
                  <button 
                    onClick={shareContent}
                    className="p-3 bg-blue-600/20 rounded-2xl active:scale-90 transition-all border border-blue-500/20"
                  >
                    <Share2 size={20} className="text-blue-400" />
                  </button>
                </div>
              </div>
              <div className="glass-panel rounded-3xl p-6 text-sm leading-relaxed text-slate-300">
                {state.post.text}
              </div>
            </div>

            <button
              onClick={reset}
              className="w-full py-5 bg-slate-900 border border-white/5 rounded-3xl font-bold flex items-center justify-center gap-2"
            >
              <RefreshCcw size={18} /> Сделать новый расчет
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
