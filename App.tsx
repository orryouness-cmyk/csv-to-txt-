
import React, { useState, useMemo } from 'react';
import { Config, ColumnMapping } from './types';
import { generatePythonScript, getFileRows, generatePreviewFromRows } from './services/geminiService';

const App: React.FC = () => {
  const [config, setConfig] = useState<Config>({
    inputPath: 'C:\\Automation\\Entree',
    outputPath: 'C:\\Automation\\Sortie',
    checkInterval: 2,
    formatType: 'CSV',
    mapping: { code: 2, nom: 0, cle: 2, type: 4, prix: 7, section: 0 },
    skipHeader: true,
    separator: ';',
    priceWithComma: true
  });

  const [rows, setRows] = useState<any[][]>([]);
  const [activeTab, setActiveTab] = useState<'table' | 'txt' | 'script'>('table');

  const handleMappingChange = (key: keyof ColumnMapping, value: string) => {
    const num = parseInt(value) || 0;
    setConfig({
      ...config,
      mapping: { ...config.mapping, [key]: num }
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const extractedRows = await getFileRows(file);
        setRows(extractedRows);
      } catch (err) {
        alert("Erreur lors de la lecture du fichier Excel.");
      }
    }
  };

  const previewText = useMemo(() => {
    if (rows.length === 0) return null;
    return generatePreviewFromRows(rows, config.mapping, config.skipHeader, config.separator, config.priceWithComma);
  }, [rows, config.mapping, config.skipHeader, config.separator, config.priceWithComma]);

  const pythonCode = useMemo(() => {
    return generatePythonScript(config.inputPath, config.outputPath, config.checkInterval, config.mapping, config.skipHeader, config.separator, config.priceWithComma);
  }, [config]);

  const downloadFile = (content: string, fileName: string) => {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleGenerateAndDownload = () => {
    downloadFile(pythonCode, 'excel_to_txt_lite.py');
    const batContent = `@echo off\ncd /d "%~dp0"\nstart /b pythonw excel_to_txt_lite.py\necho Service Démarré (Prix: ${config.priceWithComma ? ',' : 'No'})!\nexit`;
    downloadFile(batContent, 'LANCER_SERVICE.bat');
    alert(`تم تحميل الملفات بنجاح!\nتنسيق السعر: ${config.priceWithComma ? 'مع فاصلة' : 'بدون فاصلة'}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans p-4 md:p-10" dir="ltr">
      <div className="max-w-6xl mx-auto space-y-10">
        
        <div className="text-center space-y-2 py-4">
          <h1 className="text-5xl font-black text-white italic tracking-tighter uppercase">
            EXCEL <span className="text-blue-500 text-shadow-glow">TO TXT-PRO</span>
          </h1>
          <p className="text-slate-500 text-sm font-medium uppercase tracking-widest">
            PERSONNALISATION DU FORMATAGE | SANS POIDS
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 md:p-12 shadow-2xl space-y-8">
          <div className="grid md:grid-cols-4 gap-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Dossier Source</label>
              <input 
                type="text" 
                value={config.inputPath} 
                onChange={(e) => setConfig({...config, inputPath: e.target.value})} 
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-sm font-mono text-blue-400 outline-none focus:border-blue-500 transition-all shadow-inner"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Dossier Destination</label>
              <input 
                type="text" 
                value={config.outputPath} 
                onChange={(e) => setConfig({...config, outputPath: e.target.value})} 
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-sm font-mono text-blue-400 outline-none focus:border-blue-500 transition-all shadow-inner"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Séparateur</label>
              <input 
                type="text" 
                maxLength={3}
                value={config.separator} 
                onChange={(e) => setConfig({...config, separator: e.target.value})} 
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl px-5 py-4 text-center text-lg font-bold text-white outline-none focus:border-blue-500 transition-all shadow-inner"
              />
            </div>
            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 cursor-pointer bg-slate-950 border border-slate-800 px-4 py-4 rounded-xl hover:border-emerald-500 transition-colors">
                <input 
                  type="checkbox" 
                  checked={config.priceWithComma} 
                  onChange={(e) => setConfig({...config, priceWithComma: e.target.checked})}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-emerald-500"
                />
                <span className="text-[10px] font-bold text-slate-400 uppercase">Prix avec ,</span>
              </label>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-800/50">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xs font-black text-slate-500 uppercase tracking-[0.3em]">Mapping Colonnes Excel</h3>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={config.skipHeader} 
                  onChange={(e) => setConfig({...config, skipHeader: e.target.checked})}
                  className="w-4 h-4 rounded border-slate-700 bg-slate-950 text-blue-500"
                />
                <span className="text-[10px] font-bold text-slate-500 group-hover:text-slate-300 uppercase">Ignorer la ligne 1</span>
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
              {[
                { label: 'CODE', key: 'code', color: 'text-blue-500' },
                { label: 'NAME', key: 'nom', color: 'text-slate-400' },
                { label: 'DIRECT KEY', key: 'cle', color: 'text-blue-400' },
                { label: 'TYPE', key: 'type', color: 'text-slate-400' },
                { label: 'PRICE', key: 'prix', color: 'text-emerald-500' },
                { label: 'SECTION', key: 'section', color: 'text-amber-500' }
              ].map((item) => (
                <div key={item.key} className="space-y-2">
                  <label className={`text-[9px] font-black uppercase tracking-widest ${item.color}`}>{item.label}</label>
                  <input 
                    type="number" 
                    min="0"
                    value={config.mapping[item.key as keyof ColumnMapping]} 
                    onChange={(e) => handleMappingChange(item.key as keyof ColumnMapping, e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-3 text-sm font-mono text-white outline-none focus:border-blue-500 transition-all shadow-inner"
                  />
                </div>
              ))}
            </div>
            <div className="mt-6 p-4 bg-slate-950/50 border border-slate-800 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-4 text-[10px]">
                <p className="text-slate-500 font-bold uppercase tracking-wider">
                  <span className="text-emerald-500">Prix Format:</span> <span className="text-white font-black">{config.priceWithComma ? '10,50' : '1050'}</span>
                </p>
                <p className="text-slate-500 font-bold uppercase tracking-wider">
                  <span className="text-amber-500">Section:</span> <span className="text-white">Vide = 5</span>
                </p>
                <p className="text-slate-500 font-bold uppercase tracking-wider text-right">
                  <span className="text-blue-400">Séparateur:</span> <span className="text-white text-lg">{config.separator}</span>
                </p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <label className="flex-[2] cursor-pointer bg-slate-800 hover:bg-slate-700 text-white px-8 py-5 rounded-2xl text-sm font-bold transition-all flex items-center justify-center gap-3 active:scale-95 shadow-lg border border-slate-700/50">
              Charger Excel pour Tester
              <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={handleFileUpload} />
            </label>
            <button 
              onClick={handleGenerateAndDownload}
              className="flex-[1] bg-blue-600 hover:bg-blue-500 text-white px-8 py-5 rounded-2xl text-sm font-black transition-all shadow-xl shadow-blue-600/30 active:scale-95"
            >
              Générer Script v3.0 (Lite)
            </button>
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-[2.5rem] overflow-hidden flex flex-col shadow-2xl">
          <div className="p-4 bg-slate-900 border-b border-slate-800 flex justify-center">
            <div className="inline-flex bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
              <button onClick={() => setActiveTab('table')} className={`px-8 py-2.5 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all ${activeTab === 'table' ? 'bg-white text-black' : 'text-slate-500 hover:text-slate-300'}`}>Table Source</button>
              <button onClick={() => setActiveTab('txt')} className={`px-8 py-2.5 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all ${activeTab === 'txt' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-300'}`}>Aperçu TXT</button>
              <button onClick={() => setActiveTab('script')} className={`px-8 py-2.5 rounded-xl text-[10px] font-black tracking-widest uppercase transition-all ${activeTab === 'script' ? 'bg-amber-500 text-black' : 'text-slate-500 hover:text-slate-300'}`}>Code Python</button>
            </div>
          </div>

          <div className="min-h-[500px] overflow-auto bg-slate-950">
            {activeTab === 'table' ? (
              rows.length === 0 ? (
                <div className="h-[500px] flex flex-col items-center justify-center text-slate-800 uppercase tracking-[0.5em] text-[10px] font-black italic">Aucune donnée chargée</div>
              ) : (
                <table className="w-full text-left font-mono text-[11px] border-collapse">
                  <thead className="bg-slate-900/50 sticky top-0 text-[9px] uppercase tracking-tighter text-slate-500">
                    <tr>
                      {rows[0].map((_, i) => (
                        <th key={i} className="px-6 py-4 border-b border-slate-800">Col {i}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 50).map((row, rIdx) => (
                      <tr key={rIdx} className={`border-b border-slate-900/30 hover:bg-white/5 transition-colors ${config.skipHeader && rIdx === 0 ? 'opacity-20' : ''}`}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} className="px-6 py-4 whitespace-nowrap text-slate-400 border-r border-slate-900/10">{String(cell || '')}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            ) : activeTab === 'txt' ? (
              <div className="p-10 font-mono text-[11px]">
                <div className="mb-4 text-blue-500/50 uppercase tracking-widest text-[9px] font-bold border-b border-slate-900 pb-2 flex justify-between">
                  <span>Format: Code;Nom;Key;Type;Prix;Section</span>
                  <div className="flex gap-4">
                    <span>Prix: {config.priceWithComma ? '10,00' : '1000'}</span>
                  </div>
                </div>
                <pre className="text-blue-300/90 bg-blue-500/5 p-10 rounded-3xl border border-blue-500/10 overflow-x-auto whitespace-pre leading-relaxed shadow-inner">
                  {previewText || "L'aperçu apparaîtra ici après le chargement d'un fichier."}
                </pre>
              </div>
            ) : (
              <div className="p-10 font-mono text-[11px]">
                <pre className="text-slate-400 bg-slate-900/50 p-10 rounded-3xl border border-slate-800 overflow-x-auto whitespace-pre leading-relaxed shadow-inner">
                  {pythonCode}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
