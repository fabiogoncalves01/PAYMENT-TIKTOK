import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, getDocFromServer } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo: auth?.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if(error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. ");
    }
  }
}
import { 
  Moon, Sun, ZoomIn, TrendingUp, LayoutDashboard, Users, Video, 
  CreditCard, Settings, LogOut, Menu, Undo2, Link, CheckCircle2, AlertCircle,
  ChevronLeft, ChevronRight, Eye, EyeOff, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import { DEFAULT_COUNTRIES, MONTH_NAMES, fmt } from './constants';
import { 
  ls, lsSet, getMonthStr, isTokenValid, setToken, clearToken 
} from './utils';
import { AppState, Account } from './types';

import { SkeletonLoader, SelectDark } from './components/HelperComponents';
import { LoginScreen, PassphraseScreen } from './components/Screens';
import { TabResumo, TabVideos, TabTikLinks } from './components/Tabs1';
import { TabAcessos, TabContas, TabPagamentos, TabConfig } from './components/Tabs2';

function initState(): AppState {
  return {
    countries: ls('countries', DEFAULT_COUNTRIES),
    accounts: ls('accounts', []),
    videoCount: ls('videoCount', {}),
    videoGoal: ls('videoGoal', {}),
    publishGoal: ls('publishGoal', 50000),
    accountVideos: ls('accountVideos', {}),
    quarterly: ls('quarterly', []),
    inspirationLinks: ls('inspirationLinks', []),
    accessCredentials: ls('accessCredentials', []),
    categories: ls('categories', ['Geral', 'Fabio', 'Davi', 'Canva', 'Não Aprovada']),
  };
}

const computeTotal = (accounts: any[], countries: any[], month: string) => {
  let t = 0;
  accounts.forEach(acc => {
    countries.forEach(c => {
      const val = acc.views?.[month]?.[c.id];
      const parsed = typeof val === 'string' ? parseFloat(val.replace(',', '.')) || 0 : val || 0;
      t += parsed * (c.rpm || 0);
    });
  });
  return t;
};

export default function App() {
  const [user, setUser] = useState<any>(undefined);
  const [unlocked, setUnlocked] = useState(false);
  const [state, setStateRaw] = useState<AppState>(initState());
  const [activeTab, setActiveTab] = useState('resumo');
  const [selectedMonth, setSelectedMonth] = useState(() => getMonthStr(new Date()));
  const [theme, setTheme] = useState(() => ls('theme', 'dark'));
  const [fontScale, setFontScale] = useState(() => ls('fontScale', 0));
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => ls('sidebarCollapsed', true));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [toasts, setToasts] = useState<any[]>([]);
  const pendingDelRef = useRef<any>({});

  const addToast = useCallback((msg: string, type = 'success', action = null) => {
    const tId = crypto.randomUUID();
    const duration = action ? 5000 : 3500;
    setToasts(prev => [...prev, { id: tId, msg, type, action }]);
    const timer = setTimeout(() => setToasts(prev => prev.filter(t => t.id !== tId)), duration);
    pendingDelRef.current[tId] = timer;
    return tId;
  }, []);

  const dismissToast = useCallback((tId: string) => {
    clearTimeout(pendingDelRef.current[tId]);
    setToasts(prev => prev.filter(t => t.id !== tId));
  }, []);

  const togglePrivacy = () => {
    setPrivacyMode(!privacyMode);
    addToast(privacyMode ? 'Modo privacidade desativado' : 'Modo privacidade ativado (Valores ocultos)');
  };

  useEffect(() => { if (window.innerWidth <= 768) setActiveTab('links'); }, []);

  const accounts = useMemo(() => {
    const creds = state.accessCredentials || [];
    const legacy = state.accounts || [];
    
    const credMap = new Map();
    creds.forEach(c => {
      const name = c.email.split('@')[0].toUpperCase();
      credMap.set(c.id, c);
      credMap.set(name, c);
    });

    let all = [...legacy];
    creds.forEach(c => {
      const name = c.email.split('@')[0].toUpperCase();
      if (!all.some(a => a.id === c.id || a.name === name)) {
        all.push({ id: c.id, name, views: {} });
      }
    });

    return all.map(acc => {
      const cred = credMap.get(acc.id) || credMap.get(acc.name);
      return { 
        ...acc, 
        fullEmail: cred?.email || 'N/A', 
        category: cred?.category || 'Geral', 
        musicApproved: cred?.musicApproved || false, 
        usedDate: cred?.usedDate 
      };
    });
  }, [state.accessCredentials, state.accounts]);

  const updateAccessCategory = (id: string, newCat: string) => {
    setState((s: any) => ({ ...s, accessCredentials: s.accessCredentials.map((c: any) => c.id === id ? { ...c, category: newCat } : c) }));
    addToast(`Acesso movido para: ${newCat.toUpperCase()}`);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-font', fontScale > 0 ? `zoom-${fontScale}` : 'normal');
    lsSet('theme', theme); lsSet('fontScale', fontScale); lsSet('sidebarCollapsed', sidebarCollapsed);
  }, [theme, fontScale, sidebarCollapsed]);

  useEffect(() => { if (user && user !== false && isTokenValid()) setUnlocked(true); }, [user]);

  useEffect(() => {
    if (!isFirebaseConfigured) { setUser(false); return; }
    testConnection();
    const unsub = onAuthStateChanged(auth!, u => setUser(u || null));
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || user === false) return;
    (async () => {
      const path = 'projects/master_finance';
      try {
        const d = await getDoc(doc(db!, path));
        if (d.exists()) setStateRaw(s => ({ ...s, ...d.data() }));
        else await setDoc(doc(db!, path), state);
      } catch (err) { 
        if (err instanceof Error && err.message.includes('permission')) {
          handleFirestoreError(err, OperationType.GET, path);
        }
        addToast('Aviso: Conectado ao banco de dados local.', 'error'); 
      }
    })();
  }, [user]);

  const setState = useCallback((updater: any) => {
    setStateRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (user === false) { 
        Object.keys(next).forEach(k => lsSet(k, next[k])); 
      } else if (user) { 
        setSyncStatus('saving');
        const path = 'projects/master_finance';
        setDoc(doc(db!, path), next)
          .then(() => {
            setSyncStatus('saved');
            setTimeout(() => setSyncStatus('idle'), 2000);
          })
          .catch((err) => {
            setSyncStatus('error');
            if (err instanceof Error && err.message.includes('permission')) {
              handleFirestoreError(err, OperationType.WRITE, path);
            }
            addToast('Aviso: salvando em modo local.', 'error');
          }); 
      }
      return next;
    });
  }, [user]);

  if (user === undefined) return <SkeletonLoader />;
  if (user === null) return <LoginScreen />;
  if (!unlocked) return <PassphraseScreen onUnlock={() => { setToken(); setUnlocked(true); }} />;

  const [selYear, selMonthIdx] = selectedMonth.split('-').map(Number);
  const currentShowDate = new Date(selYear, selMonthIdx - 1, 1);
  const totalEstimado = computeTotal(accounts, state.countries, selectedMonth);
  const nextPayStr = `25 de ${MONTH_NAMES[currentShowDate.getMonth() % 12]} de ${selYear}`;

  const tabs = [
    { id: 'resumo', icon: <LayoutDashboard size={18} />, label: 'Visão Geral' },
    { id: 'videos', icon: <Video size={18} />, label: 'Produção de Vídeos' },
    { id: 'links', icon: <Link size={18} />, label: 'Inspiração Hub' },
    { id: 'acessos', icon: <Settings size={18} />, label: 'Gestão de Acessos' },
    { id: 'contas', icon: <Users size={18} />, label: 'Contas / Artistas' },
    { id: 'pagamentos', icon: <CreditCard size={18} />, label: 'Relatórios Financeiros' },
    { id: 'config', icon: <Settings size={18} />, label: 'Configurações' },
  ];

  const monthOptions: any[] = [];
  const nowRaw = new Date();
  const currentYear = nowRaw.getFullYear();
  const currentMonth = nowRaw.getMonth();

  // Generate from current month back to Jan 2024
  for (let y = currentYear; y >= 2024; y--) {
    const startMonth = y === currentYear ? currentMonth : 11;
    for (let m = startMonth; m >= 0; m--) {
      monthOptions.push({ val: `${y}-${String(m + 1).padStart(2, '0')}`, label: `${MONTH_NAMES[m]} ${y}` });
    }
  }

  return (
    <div className={`app-wrapper ${sidebarCollapsed ? 'collapsed' : ''}`}>
      <div className={`sidebar-overlay ${mobileOpen ? 'visible' : ''}`} onClick={() => setMobileOpen(false)} />
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header" style={{ padding: '20px 12px', display: 'flex', flexDirection: 'column', gap: 20, alignItems: sidebarCollapsed ? 'center' : 'stretch' }}>
          <button 
            className="sidebar-toggle-btn" 
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)} 
            title="Alternar Menu" 
            style={{ alignSelf: sidebarCollapsed ? 'center' : 'flex-end' }}
          >
            <Menu size={24} />
          </button>
          {!sidebarCollapsed && (
            <div className="brand-logo-area" style={{ fontSize: 18, justifyContent: 'center' }}>
              TIKTOK<span style={{ color: 'var(--accent-pink)' }}>PORTAL</span>
            </div>
          )}
        </div>
        <nav className="sidebar-menu">
          {tabs.map(t => (
            <button key={t.id} className={`sidebar-btn ${activeTab === t.id ? 'active' : ''}`} onClick={() => { setActiveTab(t.id); setMobileOpen(false); }} title={t.label}>
              {activeTab === t.id && <div className="active-indicator" />}
              <div className="sidebar-icon">{t.icon}</div>
              {!sidebarCollapsed && <span>{t.label}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="sidebar-btn" onClick={togglePrivacy} style={{ color: privacyMode ? 'var(--accent-gold)' : 'var(--text-muted)' }}>
            <div className="sidebar-icon">{privacyMode ? <EyeOff size={18} /> : <Eye size={18} />}</div>
            {!sidebarCollapsed && <span>{privacyMode ? 'Privacidade On' : 'Privacidade Off'}</span>}
          </button>
          <button className="sidebar-btn" style={{ color: 'var(--accent-red)' }} onClick={() => { clearToken(); signOut(auth!); }}>
            <div className="sidebar-icon"><LogOut size={18} /></div>
            {!sidebarCollapsed && <span>ENCERRAR ACESSO</span>}
          </button>
        </div>
      </aside>

      <main className={`main-content-wrapper ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <header className="main-header" style={{ 
          padding: window.innerWidth <= 768 ? '0 10px' : '0 20px',
          height: window.innerWidth <= 768 ? 'auto' : '70px',
          minHeight: '60px',
          flexWrap: 'wrap',
          gap: 10,
          paddingTop: window.innerWidth <= 768 ? '10px' : '0',
          paddingBottom: window.innerWidth <= 768 ? '10px' : '0'
        }}>
          <div className="header-left" style={{ flex: '1 1 auto', minWidth: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            {window.innerWidth <= 768 && (
              <button className="sidebar-toggle-btn" onClick={() => setMobileOpen(true)} style={{ padding: 8, background: 'rgba(255,255,255,0.05)' }}>
                <Menu size={20} />
              </button>
            )}
            <div className="header-breadcrumbs" style={{ fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: 10 }}>
              Portal Financeiro / <span style={{ color: 'var(--accent-cyan)' }}>{MONTH_NAMES[currentShowDate.getMonth()]} {currentShowDate.getFullYear()}</span>
              <div className={`sync-indicator ${syncStatus}`} style={{ marginLeft: 10 }}>
                {syncStatus === 'saving' && <div className="sync-spinner" style={{ width: 10, height: 10 }} />}
                {syncStatus === 'saved' && <CheckCircle2 className="sync-check" size={12} />}
                {syncStatus === 'error' && <AlertCircle className="sync-error" size={12} />}
              </div>
            </div>
          </div>
          
          <div className="topnav-right" style={{ flex: '1 1 auto', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
            <SelectDark 
              value={selectedMonth} 
              onChange={(v: any) => setSelectedMonth(v)} 
              options={monthOptions} 
              style={{ zIndex: 1001, minWidth: window.innerWidth <= 768 ? 140 : 200 }} 
            />
            <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button className="btn-icon" style={{ width: 36, height: 36 }} title="Alternar Modo Escuro" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <Sun size={18}/> : <Moon size={18}/>}
              </button>
              <div className="user-profile-header" style={{ display: 'flex', alignItems: 'center', paddingLeft: 10, borderLeft: '1px solid var(--border-dim)' }}>
                {user?.photoURL && (
                  <img 
                    src={user.photoURL} 
                    referrerPolicy="no-referrer" 
                    alt={user.displayName} 
                    style={{ width: 32, height: 32, borderRadius: '50%', border: '2px solid var(--accent-cyan)', padding: 1 }} 
                  />
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="main-area" style={{ position: 'relative' }}>
          {activeTab === 'resumo' && (
            <div className="insight-card fade-in">
              <div className="insight-icon">
                <Sparkles size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#fff', marginBottom: 4 }}>INSIGHT DO DIA</div>
                <div style={{ fontSize: 13, color: 'var(--text-sub)' }}>
                  Seu faturamento no Brasil cresceu <span style={{ color: 'var(--accent-green)', fontWeight: 800 }}>15%</span> este mês. 
                  Considere focar em conteúdos regionais para manter o ritmo.
                </div>
              </div>
              <div className="badge-gold" style={{ cursor: 'default' }}>IA ANALYTICS</div>
            </div>
          )}
          
          {syncStatus === 'saving' && (
            <div style={{ position: 'absolute', top: 0, right: 40, zIndex: 50, pointerEvents: 'none' }}>
              <div className="sync-spinner" style={{ width: 16, height: 16 }} />
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              {activeTab === 'resumo' && <TabResumo state={state} accounts={accounts} totalEstimado={totalEstimado} nextPayStr={nextPayStr} selectedMonth={selectedMonth} currentShowDate={currentShowDate} privacyMode={privacyMode} />}
              {activeTab === 'videos' && <TabVideos state={state} setState={setState} accounts={accounts} selectedMonth={selectedMonth} addToast={addToast} />}
              {activeTab === 'links' && <TabTikLinks state={state} setState={setState} addToast={addToast} />}
              {activeTab === 'acessos' && <TabAcessos state={state} setState={setState} updateAccessCategory={updateAccessCategory} addToast={addToast} dismissToast={dismissToast} />}
              {activeTab === 'contas' && <TabContas state={state} setState={setState} accounts={accounts} selectedMonth={selectedMonth} currentShowDate={currentShowDate} addToast={addToast} />}
              {activeTab === 'pagamentos' && <TabPagamentos state={state} setState={setState} addToast={addToast} />}
              {activeTab === 'config' && <TabConfig state={state} setState={setState} addToast={addToast} fontScale={fontScale} setFontScale={setFontScale} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className="toast" style={{ borderLeft: `4px solid ${t.type === 'error' ? 'var(--accent-red)' : 'var(--accent-green)'}` }}>
            <span style={{ fontSize: 18 }}>{t.type === 'success' ? '✅' : '⚠️'}</span>
            <span style={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{t.msg}</span>
            {t.action && (
              <button onClick={() => { t.action.fn(); dismissToast(t.id); }}
                style={{ background: 'var(--accent-cyan)', border: 'none', borderRadius: 6, padding: '4px 12px', color: '#000', cursor: 'pointer', fontSize: 11, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 4 }}>
                <Undo2 size={12} /> {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
