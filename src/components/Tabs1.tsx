import React, { useMemo, useState } from 'react';
import { 
  Download, Video, Link, Plus, Search, CreditCard, TrendingUp, 
  ChevronDown, ArrowRight 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Bar, Line, ComposedChart, Legend
} from 'recharts';
import { fmt, fmtInt, formatInt } from '../constants';
import { parseDecimal, exportToCSV, getMonthStr, uid, copyWithTimeout } from '../utils';
import { EmptyState, SelectDark } from './HelperComponents';
import { MONTH_NAMES } from '../constants';

const PUBLISH_RPM = 3.823;

const computeAccMonthlyStats = (acc: any, countries: any[], month: string, accountVideos: any) => {
  let totalViews = 0;
  countries.forEach(c => {
    totalViews += parseDecimal(acc.views?.[month]?.[c.id]);
  });
  const totalVideos = parseDecimal(accountVideos?.[acc.id]?.[month]);
  return {
    views: totalViews,
    videos: totalVideos,
    earnings: (totalViews / 1000) * PUBLISH_RPM
  };
};

const computeTotalStats = (accounts: any[], countries: any[], month: string, accountVideos: any) => {
  let totalViews = 0;
  let totalVideos = 0;
  accounts.forEach(acc => {
    const stats = computeAccMonthlyStats(acc, countries, month, accountVideos);
    totalViews += stats.views;
    totalVideos += stats.videos;
  });
  return {
    views: totalViews,
    videos: totalVideos,
    earnings: (totalViews / 1000) * PUBLISH_RPM
  };
};

export function TabResumo({ state, accounts, totalEstimado, nextPayStr, selectedMonth, currentShowDate, privacyMode }: any) {
  const [chartFilter, setChartFilter] = useState('6m');
  const [customRange, setCustomRange] = useState({ start: 0, end: currentShowDate.getMonth() });
  const [expandArtists, setExpandArtists] = useState(false);
  const [expandCountries, setExpandCountries] = useState(false);
  const [showMoreArtists, setShowMoreArtists] = useState(false);
  const [showMoreCountries, setShowMoreCountries] = useState(false);

  const chartData = useMemo(() => {
    const data = [];
    let startMonth = 0;
    let endMonth = 11;
    const year = currentShowDate.getFullYear();

    if (chartFilter === 'all') {
      startMonth = 0;
      endMonth = currentShowDate.getMonth();
    } else if (chartFilter === '6m') {
      // Last 6 months of current year (or up to current month)
      endMonth = currentShowDate.getMonth();
      startMonth = Math.max(0, endMonth - 5);
    } else if (chartFilter === '3m') {
      // Last 3 months of current year
      endMonth = currentShowDate.getMonth();
      startMonth = Math.max(0, endMonth - 2);
    } else if (chartFilter === 'custom') {
      startMonth = customRange.start;
      endMonth = customRange.end;
    }

    for (let m = startMonth; m <= endMonth; m++) {
      const date = new Date(year, m, 1);
      const stats = computeTotalStats(accounts, state.countries, getMonthStr(date), state.accountVideos);
      data.push({
        name: MONTH_NAMES[m].substring(0, 3).toUpperCase(),
        earnings: Math.round(stats.earnings),
        views: stats.views,
        videos: stats.videos,
        isPrediction: date > new Date()
      });
    }

    return data;
  }, [accounts, state.countries, currentShowDate, state.accountVideos, chartFilter, customRange]);

  const filtered = useMemo(() => accounts.map((acc: any) => ({
    ...acc,
    total: computeAccMonthlyStats(acc, state.countries, selectedMonth, state.accountVideos).earnings
  })).sort((a: any, b: any) => b.total - a.total), [accounts, state.countries, selectedMonth, state.accountVideos]);

  const totalVisible = filtered.reduce((s: number, a: any) => s + a.total, 0);

  const lastMonthDate = new Date(currentShowDate.getFullYear(), currentShowDate.getMonth() - 1, 1);
  const statsLastMonth = useMemo(() => computeTotalStats(accounts, state.countries, getMonthStr(lastMonthDate), state.accountVideos), [accounts, state.countries, lastMonthDate, state.accountVideos]);
  const diff = totalVisible - statsLastMonth.earnings;
  const percDiff = statsLastMonth.earnings > 0 ? (diff / statsLastMonth.earnings) * 100 : 0;
  
  const pGoal = state.publishGoal || 50000;
  const totalPublishAccumulated = useMemo(() => {
    let total = 0;
    accounts.forEach((acc: any) => {
      if (acc.views) {
        Object.keys(acc.views).forEach(month => {
          total += computeAccMonthlyStats(acc, state.countries, month, state.accountVideos).earnings;
        });
      }
    });
    return total;
  }, [accounts, state.countries, state.accountVideos]);

  const pProgress = Math.min((totalPublishAccumulated / pGoal) * 100, 100);
  const avgRpm = PUBLISH_RPM;
  const videosLeft = avgRpm > 0 ? Math.max(0, (pGoal - totalPublishAccumulated) / (avgRpm / 1000)) : 0;

  const filterOptions = [
    { value: '3m', label: 'Trimestre' },
    { value: '6m', label: 'Semestre' },
    { value: '12m', label: 'Anual' },
    { value: 'all', label: 'Todo Período' }
  ];

  const countryRanking = useMemo(() => {
    const ranking: { [key: string]: { name: string, total: number } } = {};
    accounts.forEach((acc: any) => {
      if (acc.views && acc.views[selectedMonth]) {
        Object.keys(acc.views[selectedMonth]).forEach(countryId => {
          const country = state.countries.find((c: any) => c.id === countryId);
          if (country) {
            if (!ranking[countryId]) ranking[countryId] = { name: country.name, total: 0 };
            ranking[countryId].total += parseDecimal(acc.views[selectedMonth][countryId]) * (PUBLISH_RPM / 1000);
          }
        });
      }
    });
    return Object.values(ranking).sort((a, b) => b.total - a.total);
  }, [accounts, state.countries, selectedMonth]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isPred = payload[0].payload.isPrediction;
      return (
        <div style={{ background: 'rgba(15,18,28,0.98)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)', padding: '16px', borderRadius: 12, boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: 10, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 800 }}>
            {label} {isPred && <span style={{ color: 'var(--accent-gold)', marginLeft: 8 }}>• PREVISÃO</span>}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 30, alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-cyan)' }} />
                <span style={{ color: 'var(--text-sub)', fontSize: 11, fontWeight: 600 }}>Ganhos:</span>
              </div>
              <span style={{ color: 'var(--accent-cyan)', fontSize: 15, fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{fmt(payload.find((p: any) => p.dataKey === 'earnings')?.value)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 30, alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-gold)' }} />
                <span style={{ color: 'var(--text-sub)', fontSize: 11, fontWeight: 600 }}>Visualizações:</span>
              </div>
              <span style={{ color: 'var(--accent-gold)', fontSize: 15, fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{formatInt(payload.find((p: any) => p.dataKey === 'views')?.value)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 30, alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-pink)' }} />
                <span style={{ color: 'var(--text-sub)', fontSize: 11, fontWeight: 600 }}>Vídeos:</span>
              </div>
              <span style={{ color: 'var(--accent-pink)', fontSize: 15, fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{formatInt(payload.find((p: any) => p.dataKey === 'videos')?.value)}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
        <button className="btn-outline-cyan" onClick={() => exportToCSV(filtered, `faturamento_${selectedMonth}.csv`)} title="Baixar relatório em formato Excel/CSV">
          <Download size={14} style={{ marginRight: 6 }}/> EXPORTAR RELATÓRIO
        </button>
      </div>

      <div className="grid-4">
        <div className="card" style={{ borderLeft: '4px solid var(--accent-pink)' }}>
          <div className="card-label">VALOR DE PUBLISH ({MONTH_NAMES[currentShowDate.getMonth()].toUpperCase()})</div>
          <div className={`card-value-gold ${privacyMode ? 'privacy-blur' : ''}`} style={{ fontSize: 32, marginTop: 10 }}>{fmt(totalVisible)}</div>
          <div className="card-sub" style={{ marginTop: 12 }}>Pagamento: {nextPayStr}</div>
        </div>
        <div className="card" style={{ borderLeft: '4px solid var(--accent-cyan)' }}>
          <div className="card-label">TOTAL ACUMULADO (PUBLISH)</div>
          <div className={`${privacyMode ? 'privacy-blur' : ''}`} style={{ color: 'var(--accent-cyan)', fontSize: 32, fontWeight: 800, marginTop: 10, fontFamily: 'JetBrains Mono, monospace' }}>{fmt(totalPublishAccumulated)}</div>
          <div className="card-sub" style={{ marginTop: 12 }}>Soma de todos os meses registrados</div>
        </div>
        <div className="card" style={{ borderLeft: '4px solid var(--accent-green)' }}>
          <div className="card-label">DESEMPENHO VS MÊS ANT.</div>
          <div className={`${privacyMode ? 'privacy-blur' : ''}`} style={{ color: 'var(--accent-green)', fontSize: 32, fontWeight: 800, marginTop: 10, fontFamily: 'JetBrains Mono, monospace' }}>
            {diff >= 0 ? '+' : ''}{fmt(diff)}
          </div>
          <div style={{ marginTop: 12 }}>
            <span style={{ 
              background: 'rgba(16, 185, 129, 0.1)', 
              color: 'var(--accent-green)', 
              padding: '4px 10px', 
              borderRadius: 6, 
              fontSize: 10, 
              fontWeight: 800,
              border: '1px solid rgba(16, 185, 129, 0.2)'
            }}>
              {diff >= 0 ? '▲' : '▼'} {Math.abs(percDiff).toFixed(1)}% VS MÊS ANT.
            </span>
          </div>
        </div>
        <div className="card" style={{ borderLeft: '4px solid var(--accent-gold)' }}>
          <div className="card-label">PROGRESSO DA META TRIMESTRAL</div>
          <div style={{ display: 'flex', alignItems: 'end', gap: 8, marginTop: 10 }}>
            <span className={`${privacyMode ? 'privacy-blur' : ''}`} style={{ color: 'var(--accent-gold)', fontSize: 32, fontWeight: 800, fontFamily: 'JetBrains Mono, monospace' }}>{fmt(totalPublishAccumulated)}</span>
            <span className="card-sub" style={{ marginBottom: 6, fontSize: 12 }}>/ {fmt(pGoal)}</span>
          </div>
          <div className="progress-bar-track" style={{ marginTop: 15, height: 8, background: 'rgba(255,255,255,0.05)' }}>
            <div className="progress-bar-fill" style={{ width: `${pProgress}%`, background: 'var(--accent-gold)', height: '100%', borderRadius: 4 }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12 }}>
            <span className="card-sub" style={{ fontSize: 10 }}>{pProgress.toFixed(1)}% da meta</span>
            <span className="card-sub" style={{ fontSize: 10 }}>Faltam ~{formatInt(videosLeft)} visualizações</span>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card collapsible-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: 20, borderBottom: '1px solid var(--border-dim)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-blue)' }}/>
              <span className="card-label" style={{ marginBottom: 0 }}>DETALHAMENTO POR ARTISTA</span>
            </div>
            {!expandArtists && (
              <div className={privacyMode ? 'privacy-blur' : ''} style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent-gold)', fontWeight: 800, fontSize: 14 }}>
                {fmt(totalVisible)}
              </div>
            )}
          </div>
          
          <AnimatePresence>
            {expandArtists && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }} 
                animate={{ height: 'auto', opacity: 1 }} 
                exit={{ height: 0, opacity: 0 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ padding: 20 }}>
                  <table className="data-table">
                    <thead><tr><th>ARTISTA</th><th style={{ textAlign: 'right' }}>VALOR</th><th style={{ textAlign: 'right' }}>%</th></tr></thead>
                    <tbody>
                      {filtered.slice(0, showMoreArtists ? filtered.length : 5).map((acc: any) => (
                        <tr key={acc.id} className={acc.total === 0 ? 'zero-earning' : ''}>
                          <td style={{ fontWeight: 600, fontSize: 13 }}>{acc.name}</td>
                          <td className={privacyMode ? 'privacy-blur' : ''} style={{ textAlign: 'right', fontFamily: 'JetBrains Mono, monospace', color: acc.total === 0 ? 'var(--accent-red)' : 'var(--accent-gold)', fontSize: 13 }}>{fmt(acc.total)}</td>
                          <td style={{ textAlign: 'right', color: 'var(--text-muted)', fontSize: 11 }}>{totalVisible > 0 ? ((acc.total / totalVisible) * 100).toFixed(1) : 0}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  
                  {filtered.length > 5 && (
                    <button className="expand-btn" style={{ marginTop: 15, border: '1px solid var(--border-dim)', borderRadius: 8 }} onClick={() => setShowMoreArtists(!showMoreArtists)}>
                      {showMoreArtists ? 'VER MENOS' : `VER MAIS ${filtered.length - 5} ARTISTAS`}
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <button className="expand-btn" onClick={() => setExpandArtists(!expandArtists)}>
            {expandArtists ? 'RECOLHER DETALHES' : 'EXPANDIR ARTISTAS'}
          </button>
        </div>

        <div className="card collapsible-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: 20, borderBottom: '1px solid var(--border-dim)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-gold)' }}/>
              <span className="card-label" style={{ marginBottom: 0 }}>RANKING POR PAÍS</span>
            </div>
            {!expandCountries && (
              <div style={{ fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent-green)', fontWeight: 800, fontSize: 14 }}>
                {countryRanking.length} PAÍSES
              </div>
            )}
          </div>

          <AnimatePresence>
            {expandCountries && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }} 
                animate={{ height: 'auto', opacity: 1 }} 
                exit={{ height: 0, opacity: 0 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ padding: 20 }}>
                  <table className="data-table">
                    <thead><tr><th>PAÍS</th><th style={{ textAlign: 'right' }}>VALOR</th></tr></thead>
                    <tbody>
                      {countryRanking.slice(0, showMoreCountries ? countryRanking.length : 10).map((c: any) => (
                        <tr key={c.name}>
                          <td style={{ fontWeight: 600, fontSize: 13 }}>{c.name}</td>
                          <td className={privacyMode ? 'privacy-blur' : ''} style={{ textAlign: 'right', fontFamily: 'JetBrains Mono, monospace', color: 'var(--accent-green)', fontSize: 13 }}>{fmt(c.total)}</td>
                        </tr>
                      ))}
                      {countryRanking.length === 0 && (
                        <tr><td colSpan={2} style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)' }}>Sem dados para este período</td></tr>
                      )}
                    </tbody>
                  </table>

                  {countryRanking.length > 10 && (
                    <button className="expand-btn" style={{ marginTop: 15, border: '1px solid var(--border-dim)', borderRadius: 8 }} onClick={() => setShowMoreCountries(!showMoreCountries)}>
                      {showMoreCountries ? 'VER MENOS' : `VER MAIS ${countryRanking.length - 10} PAÍSES`}
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button className="expand-btn" onClick={() => setExpandCountries(!expandCountries)}>
            {expandCountries ? 'RECOLHER DETALHES' : 'EXPANDIR PAÍSES'}
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24, position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 30, flexWrap: 'wrap', gap: 20 }}>
          <div>
            <div className="card-label">Análise de Performance e Preditiva</div>
            <div className="card-sub">Relação mensal entre Vídeos, Visualizações e Ganhos</div>
          </div>
          
          <div className="date-range-selector">
            <button className={`range-btn ${chartFilter === 'all' ? 'active' : ''}`} onClick={() => setChartFilter('all')}>ESTE ANO</button>
            <button className={`range-btn ${chartFilter === '6m' ? 'active' : ''}`} onClick={() => setChartFilter('6m')}>6 MESES</button>
            <button className={`range-btn ${chartFilter === '3m' ? 'active' : ''}`} onClick={() => setChartFilter('3m')}>3 MESES</button>
            <div className="range-separator" />
            
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <SelectDark 
                value={customRange.start} 
                onChange={(v: number) => { setCustomRange(r => ({ ...r, start: v })); setChartFilter('custom'); }} 
                options={MONTH_NAMES.map((m, i) => ({ val: i, label: m.substring(0, 3).toUpperCase() }))}
                style={{ minWidth: 80 }}
              />
              <ArrowRight size={12} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
              <SelectDark 
                value={customRange.end} 
                onChange={(v: number) => { setCustomRange(r => ({ ...r, end: v })); setChartFilter('custom'); }} 
                options={MONTH_NAMES.map((m, i) => ({ val: i, label: m.substring(0, 3).toUpperCase() }))}
                style={{ minWidth: 80 }}
              />
            </div>
          </div>
        </div>
        
        <div style={{ height: 450, width: '100%' }}>
          <ResponsiveContainer>
            <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10, fontWeight: 700 }} dy={10} />
              <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickFormatter={(val) => `R$${(val / 1000).toFixed(0)}k`} />
              <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickFormatter={(val) => `${(val / 1000).toFixed(0)}k`} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.02)' }} />
              <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, paddingBottom: 20 }} />
              
              <Bar yAxisId="right" dataKey="videos" name="Vídeos" fill="var(--accent-pink)" radius={[4, 4, 0, 0]} barSize={25} opacity={0.4} />
              <Area yAxisId="right" type="monotone" dataKey="views" name="Views" stroke="var(--accent-gold)" fill="url(#glowGold)" strokeWidth={2} />
              <Line yAxisId="left" type="monotone" dataKey="earnings" name="Ganhos" stroke="var(--accent-cyan)" strokeWidth={4} dot={{ r: 4, fill: 'var(--accent-cyan)', strokeWidth: 0 }} activeDot={{ r: 6, strokeWidth: 0 }} />
              
              <defs>
                <linearGradient id="glowGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--accent-gold)" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="var(--accent-gold)" stopOpacity={0}/>
                </linearGradient>
              </defs>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        
        <div style={{ marginTop: 20, padding: '16px 24px', background: 'rgba(255,215,0,0.03)', border: '1px solid rgba(255,215,0,0.1)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 15 }}>
          <TrendingUp size={20} style={{ color: 'var(--accent-gold)' }} />
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Projeção para o próximo trimestre: <span style={{ color: 'var(--text-primary)', fontWeight: 800 }}>{fmt(chartData.slice(-3).reduce((acc, d) => acc + d.earnings, 0))}</span> mantendo o ritmo atual.
          </div>
        </div>
      </div>
    </div>
  );
}

export function TabVideos({ state, setState, accounts, selectedMonth, addToast }: any) {
  const [query, setQuery] = useState('');
  const update = (id: string, val: string) => {
    const c = val.replace(/\D/g, '');
    setState((s: any) => ({
      ...s,
      accountVideos: {
        ...s.accountVideos,
        [id]: { ...(s.accountVideos[id] || {}), [selectedMonth]: c }
      }
    }));
  };
  const filtered = accounts.filter((a: any) => a.name.toLowerCase().includes(query.toLowerCase()));
  if (accounts.length === 0) return <EmptyState title="Nenhum Perfil de Artista" sub="Vá em 'Contas / Artistas' para cadastrar novos perfis." icon={Plus} />;

  return (
    <div className="card fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <div className="card-label">Registro de Vídeos Produzidos</div>
          <div className="card-sub">Informe a quantidade total publicada no período</div>
        </div>
        <div style={{ position: 'relative', width: 250 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
          <input className="input-dark" style={{ paddingLeft: 35, width: '100%' }} placeholder="Buscar perfil de artista..." value={query} onChange={e => setQuery(e.target.value)} title="Localizar artista para lançamento" />
        </div>
      </div>
      <table className="data-table">
        <thead><tr><th>ARTISTA / PERFIL</th><th>CANAL DE ACESSO</th><th style={{ width: 200 }}>QTD PRODUZIDA</th></tr></thead>
        <tbody>
          {filtered.map((acc: any) => {
            const valRaw = state.accountVideos?.[acc.id]?.[selectedMonth] || '';
            return (
              <tr key={acc.id}>
                <td style={{ fontWeight: 700 }}>{acc.name}</td>
                <td style={{ color: 'var(--text-muted)', fontSize: 11 }}>{acc.fullEmail}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input className="input-mono" value={valRaw} onChange={e => update(acc.id, e.target.value)} placeholder="0" style={{ flex: 1 }} title="Número de vídeos publicados no TikTok" />
                    <span key={valRaw} className={`value-transition ${valRaw ? 'calc-flash' : ''}`} style={{ fontSize: 10, color: 'var(--accent-cyan)', minWidth: 60, textAlign: 'right' }}>{valRaw ? fmtInt(Number(valRaw)) : ''}</span>
                  </div>
                </td>
              </tr>
            );
          })}
          {filtered.length === 0 && query && (
            <tr><td colSpan={3} style={{ textAlign: 'center', padding: 30, color: 'var(--text-muted)' }}>Nenhum perfil corresponde a "{query}"</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export function TabTikLinks({ state, setState, addToast }: any) {
  const [u, setU] = useState('');
  const [query, setQuery] = useState('');
  
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.includes('tiktok.com')) {
        setU(text);
        addToast('Link colado com sucesso!');
      } else {
        addToast('O conteúdo da área de transferência não parece ser um link do TikTok.', 'error');
      }
    } catch (err) {
      addToast('Erro ao acessar área de transferência. Tente colar manualmente.', 'error');
    }
  };

  const add = async () => {
    let linkToAdd = u.trim();
    if (!linkToAdd) return;
    
    setState((s: any) => ({
      ...s,
      inspirationLinks: [{ id: uid(), url: linkToAdd, status: 'pending', ts: new Date().toLocaleString() }, ...(s.inspirationLinks || [])]
    }));
    setU('');
    addToast('Trend adicionada à fila de produção.');
  };

  const filtered = (state.inspirationLinks || []).filter((l: any) => 
    l.url.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fade-in">
      <div className="card" style={{ marginBottom: 20, display: 'flex', gap: 10, padding: 25, flexWrap: 'wrap' }}>
        <input className="input-dark" value={u} onChange={e => setU(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder="Cole o link de uma tendência TikTok aqui..." style={{ flex: 1, minWidth: 200 }} title="Link de vídeo viral" />
        <div style={{ display: 'flex', gap: 10, width: window.innerWidth <= 768 ? '100%' : 'auto' }}>
          <button className="btn-icon" onClick={handlePaste} title="Colar do Clipboard" style={{ background: 'rgba(37,244,238,0.1)', color: 'var(--accent-cyan)', flex: window.innerWidth <= 768 ? 1 : 'none' }}>
            <Link size={18} />
          </button>
          <button className="btn-gold" onClick={add} title="Adicionar ao Hub" style={{ flex: window.innerWidth <= 768 ? 2 : 'none', minWidth: 140 }}>SALVAR LINK</button>
        </div>
      </div>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div className="section-header" style={{ marginBottom: 0 }}>Hub de Inspiração</div>
        <div style={{ position: 'relative', width: 250 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
          <input className="input-dark" style={{ paddingLeft: 35, width: '100%' }} placeholder="Buscar links..." value={query} onChange={e => setQuery(e.target.value)} />
        </div>
      </div>

      {(state.inspirationLinks || []).length === 0 ? (
        <EmptyState title="Cofre de Tendências Vazio" sub="Salve links de vídeos virais para inspirar sua produção diária." icon={Link} />
      ) : (
        <div className="grid-4">
          {filtered.map((l: any) => (
            <div key={l.id} className={`link-card ${l.status === 'copied' ? 'copied' : ''}`}>
              <div className="link-url">{l.url}</div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className={`btn-outline-cyan ${l.status === 'copied' ? 'success' : ''}`} style={{ flex: 1, textAlign: 'center', borderColor: l.status === 'copied' ? 'var(--accent-green)' : '', color: l.status === 'copied' ? 'var(--accent-green)' : '', background: l.status === 'copied' ? 'rgba(16, 185, 129, 0.1)' : '' }} onClick={() => {
                  copyWithTimeout(l.url);
                  setState((s: any) => ({ ...s, inspirationLinks: s.inspirationLinks.map((i: any) => i.id === l.id ? { ...i, status: 'copied' } : i) }));
                  addToast('Trend copiada com sucesso!');
                }} title="Copiar para área de transferência">{l.status === 'copied' ? '✓ COPIADO' : 'COPIAR LINK'}</button>
                <button className="btn-outline-red" style={{ flex: 1, textAlign: 'center' }} onClick={() => {
                  setState((s: any) => ({ ...s, inspirationLinks: s.inspirationLinks.filter((i: any) => i.id !== l.id) }));
                  addToast('Trend removida.', 'error');
                }} title="Excluir link do Hub">REMOVER</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
