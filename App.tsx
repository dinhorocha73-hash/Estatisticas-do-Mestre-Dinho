
import React, { useState, useEffect, useCallback } from 'react';
import { BancaType, DrawResult, PredictionResponse, SearchSource, DailyDrawResult } from './types';
import { generatePrediction, fetchDailyResults } from './services/geminiService';
import { CloverIcon, SparklesIcon, DiceIcon, SearchIcon } from './components/Icons';

// Helper to get local date string YYYY-MM-DD
const getTodayStr = () => {
  const local = new Date();
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().split('T')[0];
};

const App: React.FC = () => {
  const [selectedBanca, setSelectedBanca] = useState<BancaType>(BancaType.RIO);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayStr());
  
  // List of draws for the day
  const [dailyDraws, setDailyDraws] = useState<DrawResult[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingDraws, setIsFetchingDraws] = useState(false);
  
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetchedInfo, setFetchedInfo] = useState<{ date: string, sources: SearchSource[] } | null>(null);
  
  // Cache to store results
  // Key now includes date: "RIO-2023-10-27"
  const [drawCache, setDrawCache] = useState<Record<string, DailyDrawResult>>({});
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Helper to create a new empty draw
  const createEmptyDraw = (): DrawResult => ({
    id: Math.random().toString(36).substr(2, 9),
    schedule: '',
    numbers: ['', '', '', '', '']
  });

  const handleDrawChange = (id: string, index: number, value: string) => {
    if (!/^\d{0,4}$/.test(value)) return;
    
    setDailyDraws(prev => prev.map(d => {
      if (d.id !== id) return d;
      const newNumbers = [...d.numbers] as [string, string, string, string, string];
      newNumbers[index] = value;
      return { ...d, numbers: newNumbers };
    }));
  };

  const handleScheduleChange = (id: string, value: string) => {
    setDailyDraws(prev => prev.map(d => d.id === id ? { ...d, schedule: value } : d));
  };

  const addDraw = () => {
    setDailyDraws(prev => [...prev, createEmptyDraw()]);
  };

  const removeDraw = (id: string) => {
    setDailyDraws(prev => prev.filter(d => d.id !== id));
  };

  const fetchDrawData = useCallback(async (banca: BancaType, date: string, isAuto: boolean = false) => {
    if (isAuto && quotaExceeded) return;

    const cacheKey = `${banca}-${date}`;
    if (drawCache[cacheKey]) {
      const cached = drawCache[cacheKey]!;
      setDailyDraws(cached.draws);
      setFetchedInfo({ date: cached.date, sources: cached.sources });
      if (!isAuto) setError(null);
      return;
    }

    setIsFetchingDraws(true);
    if (!isAuto) setError(null);
    setFetchedInfo(null);
    
    try {
      const result = await fetchDailyResults(banca, date);
      // If we got results, use them. If empty array (no results yet), maybe add one empty row for user to start.
      const drawsToSet = result.draws.length > 0 ? result.draws : [createEmptyDraw()];
      
      setDailyDraws(drawsToSet);
      setFetchedInfo({
        date: result.date,
        sources: result.sources
      });
      setDrawCache(prev => ({ ...prev, [cacheKey]: result }));
      setQuotaExceeded(false);
    } catch (err: any) {
      if (err.message && err.message.includes("429")) {
        setQuotaExceeded(true);
        if (!isAuto) setError("Daily AI limit reached. Please input numbers manually.");
      } else {
        if (!isAuto) setError(err.message || "Could not find results for this date. Please enter manually.");
        // If error, ensure we have at least one empty draw
        setDailyDraws(prev => prev.length === 0 ? [createEmptyDraw()] : prev);
      }
    } finally {
      setIsFetchingDraws(false);
    }
  }, [drawCache, quotaExceeded]);

  // Main screen auto-fetch
  useEffect(() => {
    setDailyDraws([]);
    setResult(null);
    setFetchedInfo(null);
    setError(null);
    fetchDrawData(selectedBanca, selectedDate, true);
  }, [selectedBanca, selectedDate, fetchDrawData]);

  const isFormValid = dailyDraws.length > 0 && dailyDraws.every(d => 
    d.schedule.length > 0 && d.numbers.every(n => n.length >= 2)
  );

  const handleGenerate = async () => {
    if (!isFormValid) return;
    
    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await generatePrediction(selectedBanca, dailyDraws);
      setResult(data);
    } catch (err: any) {
      if (err.message && err.message.includes("429")) {
        setQuotaExceeded(true);
        setError("Daily AI limit reached. Please try again later.");
      } else {
        setError(err.message || "Unable to generate prediction. Please verify your connection.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate Cruz do Dia based on selectedDate
  const getCrossOfDay = () => {
    // Default to selectedDate
    let dateToUse = selectedDate;
    
    const [y, m, d] = dateToUse.split('-').map(Number);
    // Be careful with JS dates (month is 0-indexed), but we just need the day.
    const day = d || new Date().getDate();

    const n1 = (day + 3) % 10;
    const n2 = (n1 + 3) % 10;
    const n3 = (n2 + 3) % 10;
    const n4 = (n3 + 3) % 10;

    return { 
      top: n1, 
      right: n2, 
      bottom: n3, 
      left: n4,
      baseDay: day
    };
  };

  const cross = getCrossOfDay();

  return (
    <div className="min-h-screen bg-slate-900 pb-12 selection:bg-gold-500 selection:text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-20">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-center">
          <div className="flex items-center gap-2">
             <CloverIcon className="w-6 h-6 text-gold-400" />
             <h1 className="text-lg font-bold bg-gradient-to-r from-gold-300 via-gold-500 to-gold-300 bg-clip-text text-transparent truncate max-w-[200px] sm:max-w-none">
              Estatísticas do Bicho Mestre Dinho
             </h1>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-8">
        
        {/* Banca Selection */}
        <section>
          <h2 className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-3 ml-1">
            1. Select Banca
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {Object.values(BancaType).map((banca) => (
              <button
                key={banca}
                onClick={() => setSelectedBanca(banca)}
                className={`
                  relative px-4 py-3 rounded-xl border font-medium transition-all duration-200 text-sm sm:text-base
                  ${selectedBanca === banca 
                    ? 'bg-gold-500 text-slate-900 border-gold-400 shadow-[0_0_15px_rgba(234,179,8,0.3)]' 
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500 hover:bg-slate-750'
                  }
                `}
              >
                {banca}
                {selectedBanca === banca && (
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-white rounded-full animate-pulse shadow-sm" />
                )}
              </button>
            ))}
          </div>
        </section>

        {/* Input Form */}
        <section>
          <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
             <div className="flex items-center gap-3">
                <h2 className="text-slate-400 text-xs font-bold uppercase tracking-widest ml-1 whitespace-nowrap">
                  2. Results
                </h2>
                <input 
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white text-xs rounded px-2 py-1 focus:outline-none focus:border-gold-500"
                />
             </div>
             
            <button 
              onClick={() => fetchDrawData(selectedBanca, selectedDate, false)}
              disabled={isFetchingDraws || isLoading}
              className="text-xs flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-gold-500 transition-colors disabled:opacity-50 w-full sm:w-auto"
            >
              {isFetchingDraws ? (
                <span className="animate-spin block w-3 h-3 border-2 border-gold-500 border-t-transparent rounded-full"></span>
              ) : (
                <SearchIcon className="w-3 h-3" />
              )}
              {isFetchingDraws ? 'Searching...' : 'Search'}
            </button>
          </div>
          
          <div className="space-y-4">
            {dailyDraws.map((draw, drawIdx) => (
              <div key={draw.id} className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50 backdrop-blur-sm shadow-inner relative group">
                <div className="flex items-center justify-between mb-3">
                  <input
                     type="text"
                     placeholder="Schedule (e.g. PTM 11:30)"
                     value={draw.schedule}
                     onChange={(e) => handleScheduleChange(draw.id, e.target.value)}
                     className="bg-transparent text-gold-500 font-bold text-sm placeholder-slate-600 focus:outline-none focus:border-b focus:border-gold-500 w-2/3"
                  />
                  {dailyDraws.length > 1 && (
                    <button 
                      onClick={() => removeDraw(draw.id)}
                      className="text-slate-600 hover:text-red-400 transition-colors p-1"
                      aria-label="Remove draw"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                        <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                      </svg>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                   {draw.numbers.map((num, idx) => (
                      <div key={idx} className="flex items-center gap-3">
                        <span className="text-slate-500 font-mono font-bold w-4 text-xs text-right">{idx + 1}º</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0000"
                          maxLength={4}
                          value={num}
                          onChange={(e) => handleDrawChange(draw.id, idx, e.target.value)}
                          className="flex-1 bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-white placeholder-slate-700 focus:outline-none focus:border-gold-500 focus:ring-1 focus:ring-gold-500 transition-colors font-mono tracking-widest text-base shadow-sm"
                        />
                      </div>
                   ))}
                </div>
              </div>
            ))}
            
            <button 
              onClick={addDraw}
              className="w-full py-2 border border-dashed border-slate-700 rounded-xl text-slate-500 hover:text-gold-400 hover:border-gold-400/50 hover:bg-slate-800/50 transition-all text-sm font-medium flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
              </svg>
              Add Draw Manually
            </button>
          </div>
          
          {/* Quota warning */}
          {quotaExceeded && !fetchedInfo && (
            <div className="mt-2 text-xs text-orange-400/80 flex items-center gap-1 px-2">
              <span>⚠ Auto-search limit reached. Please enter numbers manually.</span>
            </div>
          )}

          {/* Sources Display */}
          {fetchedInfo && (
            <div className="mt-4 animate-fade-in bg-slate-900/50 p-3 rounded-lg border border-slate-800">
              <div className="flex flex-col gap-1 text-xs text-slate-500">
                <div className="flex items-center gap-2 mb-1">
                   <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                   <span className="text-emerald-400 font-medium">Results from {fetchedInfo.date}</span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {fetchedInfo.sources.slice(0, 3).map((source, idx) => (
                    <a 
                      key={idx} 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-gold-400 underline decoration-slate-700 hover:decoration-gold-400 transition-colors truncate max-w-[200px]"
                    >
                      {source.title.length > 20 ? source.title.substring(0, 20) + '...' : source.title}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Action Button */}
        <button
          onClick={handleGenerate}
          disabled={!isFormValid || isLoading || isFetchingDraws}
          className={`
            w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all duration-300 transform active:scale-[0.98]
            ${!isFormValid || isLoading || isFetchingDraws
              ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-[0_0_20px_rgba(5,150,105,0.4)] border border-emerald-500/50 hover:border-emerald-400'
            }
          `}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Analyzing patterns...
            </>
          ) : (
            <>
              <SparklesIcon className="w-5 h-5" />
              Predict Next Result
            </>
          )}
        </button>

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-950/40 border border-red-900/50 rounded-xl text-red-200 text-sm text-center animate-fade-in backdrop-blur-sm">
            {error}
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="space-y-6 animate-fade-in pb-8">
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="bg-slate-900 px-4 text-xs text-gold-500 font-bold uppercase tracking-widest border border-slate-800 rounded-full py-1">
                  Prediction for {result.nextSchedule || 'Next Draw'}
                </span>
              </div>
            </div>

            {/* Lucky Tip */}
            <div className="bg-gradient-to-br from-indigo-950 to-slate-900 p-6 rounded-2xl border border-indigo-500/20 text-center shadow-lg relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <SparklesIcon className="w-24 h-24 text-indigo-400" />
              </div>
              <p className="text-indigo-200 italic font-medium relative z-10 text-lg leading-relaxed">
                "{result.luckyTip}"
              </p>
            </div>

            {/* Prediction Cards */}
            <div className="space-y-4">
              {result.predictions.map((pred, idx) => (
                <div 
                  key={idx} 
                  className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-xl hover:border-gold-500/50 transition-all duration-300 group hover:shadow-[0_0_20px_rgba(234,179,8,0.1)] hover:-translate-y-1"
                >
                  <div className="p-4 flex items-center justify-between border-b border-slate-700/50 bg-slate-800/80">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 flex items-center justify-center border border-slate-600 text-gold-500 font-bold font-mono text-xl group-hover:border-gold-500 group-hover:bg-gold-500/10 transition-colors shadow-inner">
                        {pred.group}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white leading-tight">{pred.animal}</h3>
                        <span className="text-xs text-slate-400 font-medium tracking-wide uppercase">Grupo {pred.group}</span>
                      </div>
                    </div>
                    <DiceIcon className="w-6 h-6 text-emerald-500 opacity-50 group-hover:opacity-100 transition-opacity group-hover:rotate-12 duration-300" />
                  </div>
                  
                  <div className="p-5 space-y-4">
                    <div>
                      <span className="text-xs text-slate-500 font-bold uppercase tracking-widest block mb-2">Tens (Dezenas)</span>
                      <div className="text-gold-400 font-mono text-lg tracking-widest bg-slate-950/50 p-2 rounded-lg text-center border border-slate-800">
                        {pred.tens}
                      </div>
                    </div>
                    
                    <div className="bg-slate-900/30 rounded-lg p-3 border border-slate-800/50">
                      <p className="text-sm text-slate-300 leading-relaxed">
                        <span className="text-emerald-500 font-semibold mr-1">Analysis:</span>
                        {pred.reasoning}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cruz do Dia Section */}
        <section className="pt-8 border-t border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-slate-400 text-xs font-bold uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 bg-gold-500 rounded-full"></span>
              Cruz do Dia ({cross.baseDay})
            </h2>
          </div>
          
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl border border-slate-700/50 p-6 relative overflow-hidden flex flex-col items-center justify-center gap-6">
            {/* Background decoration */}
            <div className="absolute inset-0 opacity-5">
              <CloverIcon className="w-full h-full text-gold-500 transform rotate-12 scale-150" />
            </div>

            <div className="relative z-10 grid grid-cols-3 grid-rows-3 gap-2 w-48 h-48 mx-auto">
              {/* Top */}
              <div className="col-start-2 row-start-1 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-slate-950 border-2 border-gold-500 flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                  <span className="text-2xl font-bold text-gold-400 font-mono">{cross.top}</span>
                </div>
              </div>
              
              {/* Left */}
              <div className="col-start-1 row-start-2 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-slate-950 border-2 border-gold-500 flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                  <span className="text-2xl font-bold text-gold-400 font-mono">{cross.left}</span>
                </div>
              </div>

              {/* Center decoration (empty or logo) */}
              <div className="col-start-2 row-start-2 flex items-center justify-center opacity-20">
                <CloverIcon className="w-8 h-8 text-white" />
              </div>

              {/* Right */}
              <div className="col-start-3 row-start-2 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-slate-950 border-2 border-gold-500 flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                  <span className="text-2xl font-bold text-gold-400 font-mono">{cross.right}</span>
                </div>
              </div>

              {/* Bottom */}
              <div className="col-start-2 row-start-3 flex items-center justify-center">
                <div className="w-14 h-14 rounded-full bg-slate-950 border-2 border-gold-500 flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.2)]">
                  <span className="text-2xl font-bold text-gold-400 font-mono">{cross.bottom}</span>
                </div>
              </div>
            </div>

            <div className="text-center space-y-1 relative z-10">
              <p className="text-slate-400 text-sm">
                Base Day: <span className="text-white font-bold">{cross.baseDay}</span>
              </p>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                (Day + 3) Sequence
              </p>
            </div>
          </div>
        </section>

        <p className="text-center text-[10px] text-slate-600 mt-8 uppercase tracking-wider">
          For entertainment purposes only.<br/>Gambling involves risk. Play responsibly.
        </p>

      </main>
    </div>
  );
};

export default App;
