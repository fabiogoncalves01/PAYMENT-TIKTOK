import React, { useState } from 'react';
import { Search, Clipboard, Eye, EyeOff, Trash2, Plus, ChevronRight, Download, CreditCard } from 'lucide-react';
import { SelectDark, CurrencyInput, EmptyState } from './HelperComponents';
import { uid, sanitize, parseDecimal, exportToCSV, copyWithTimeout } from '../utils';
import { fmt, fmtInt, MONTH_NAMES } from '../constants';

export function TabAcessos({ state, setState, updateAccessCategory, addToast, dismissToast }: any) {
  const [activeCat, setActiveCat] = useState('Geral');
  const [query, setQuery] = useState('');
  const [visiblePw, setVisiblePw] = useState<any>({});
  const cats = state.categories || ['Geral'];

  const todayStr = new Date().toISOString().slice(0, 10);

  const filtered = (state.accessCredentials || []).filter((c: any) =>
    (c.category || 'Geral').toLowerCase() === activeCat.toLowerCase() &&
    c.email.toLowerCase().includes(query.toLowerCase())
  );

  const handleDelete = (acc: any) => {
    const snapshot = state.accessCredentials.slice();
    const snapAccs = state.accounts.slice();
    setState((s: any) => ({
      ...s,
      accounts: (s.accounts || []).filter((a: any) => a.id !== acc.id),
      accessCredentials: (s.accessCredentials || []).filter((c: any) => c.id !== acc.id)
    }));
    addToast(`Acesso "${acc.email.split('@')[0]}" marcado para exclusão.`, 'error', {
      label: 'RESTAURAR AGORA',
      fn: () => setState((s: any) => ({ ...s, accessCredentials: snapshot, accounts: snapAccs }))
    });
  };

  return (
    <div className="fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 20 }}>
        <div className="category-filter" style={{ marginBottom: 0, flex: 1 }}>
          {cats.map(c => <button key={c} className={`cat-btn ${activeCat === c ? 'active' : ''}`} onClick={() => setActiveCat(c)} title={`Acessos vinculados a ${c}`}>{c.toUpperCase()}</button>)}
        </div>
        <div style={{ position: 'relative', width: 300 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: 12, color: 'var(--text-muted)' }} />
          <input className="input-dark" style={{ paddingLeft: 35, width: '100%' }} placeholder="Filtrar por email..." value={query} onChange={e => setQuery(e.target.value)} title="Localizar credencial específica" />
        </div>
        <button className="btn-icon" title="Exportar para CSV" onClick={() => exportToCSV(state.accessCredentials, 'acessos.csv')}><Download size={16}/></button>
      </div>
      <div className="grid-4">
        {filtered.map((acc: any) => (
          <div key={acc.id} className="access-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 15 }}>
              <span className={acc.musicApproved ? 'badge-approved' : 'badge-pending-music'} style={{ cursor: 'pointer' }}
                title={acc.musicApproved ? 'Inativar Música' : 'Liberar Música'}
                onClick={() => {
                  setState((s: any) => ({ ...s, accessCredentials: s.accessCredentials.map((c: any) => c.id === acc.id ? { ...c, musicApproved: !c.musicApproved } : c) }));
                  addToast(`Status alterado: ${acc.email.split('@')[0]}`);
                }}>{acc.musicApproved ? '✅ MÚSICA OK' : 'SEM MÚSICA'}</span>
              <SelectDark value={acc.category} onChange={(v: any) => updateAccessCategory(acc.id, v)} options={cats} style={{ width: 140 }} title="Alterar pasta de destino" />
            </div>
            <div className="access-field">
              <span className="access-label">E-MAIL / LOGIN:</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', overflow: 'hidden' }}>
                <span className="access-value" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }} title={acc.email}>{acc.email}</span>
                <button className="btn-icon" style={{ width: 20, height: 20, flexShrink: 0 }} title="Copiar endereço" onClick={() => { navigator.clipboard.writeText(acc.email); addToast('E-mail copiado!'); }}><Clipboard size={10}/></button>
              </div>
            </div>
            <div className="access-field">
              <span className="access-label">SENHA CORPORATIVA:</span>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flex: 1, overflow: 'hidden' }}>
                <span className="access-value" style={{ letterSpacing: visiblePw[acc.id] ? 0 : 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }} title="Senha mascarada por segurança">
                  {visiblePw[acc.id] ? acc.password : '••••••••••••'}
                </span>
                <button className="btn-icon" style={{ width: 20, height: 20, flexShrink: 0 }} title={visiblePw[acc.id] ? 'Mascarar Senha' : 'Ver Senha'} onClick={() => setVisiblePw((p: any) => ({ ...p, [acc.id]: !p[acc.id] }))}>
                  {visiblePw[acc.id] ? <EyeOff size={10}/> : <Eye size={10}/>}
                </button>
                <button className="btn-icon" style={{ width: 20, height: 20, flexShrink: 0 }} title="Copiar senha secreta" onClick={() => { copyWithTimeout(acc.password); addToast('Senha copiada! (Limpa em 30s)'); }}><Clipboard size={10}/></button>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
              <button className="btn-outline-cyan" style={acc.usedDate === todayStr ? { background: 'var(--accent-cyan)', color: '#000', flex: 1 } : { flex: 1 }} title="Marcar como já utilizado hoje"
                onClick={() => setState((s: any) => ({ ...s, accessCredentials: s.accessCredentials.map((c: any) => c.id === acc.id ? { ...c, usedDate: c.usedDate === todayStr ? '' : todayStr } : c) }))}>
                {acc.usedDate === todayStr ? '✅ UTILIZADO' : 'LIBERADO'}
              </button>
              <button className="btn-outline-red" style={{ width: 40, padding: 0 }} title="Remover este acesso permanentemente" onClick={() => handleDelete(acc)}><Trash2 size={16}/></button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ gridColumn: '1 / -1' }}>
            <EmptyState title="Nenhuma credencial nesta pasta" sub={query ? "Tente outro termo de busca." : "Adicione novas credenciais na aba de Configurações."} icon={Search} />
          </div>
        )}
      </div>
    </div>
  );
}

export function TabContas({ state, setState, accounts, selectedMonth, currentShowDate, addToast }: any) {
  const [query, setQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const filtered = accounts.filter((a: any) => a.name.toLowerCase().includes(query.toLowerCase()));
  const [selId, setSelId] = useState(accounts[0]?.id || null);
  const selectedAcc = accounts.find((a: any) => a.id === selId) || filtered[0] || accounts[0];

  const update = (cid: string, v: string) => {
    if (v !== '' && !/^[0-9,.]+$/.test(v)) return;
    setState((s: any) => {
      let accs = [...s.accounts];
      let idx = accs.findIndex(a => a.id === selectedAcc.id);
      if (idx === -1) { accs.push({ id: selectedAcc.id, name: selectedAcc.name, views: {} }); idx = accs.length - 1; }
      const nv = { ...(accs[idx].views || {}) };
      const mv = { ...(nv[selectedMonth] || {}) };
      mv[cid] = v;
      nv[selectedMonth] = mv;
      accs[idx] = { ...accs[idx], views: nv };
      return { ...s, accounts: accs };
    });
  };

  const handleCreate = () => {
    const el = document.getElementById('new-acc-input') as HTMLInputElement;
    const n = sanitize(el.value).toUpperCase();
    if (!n) return;
    if (accounts.some((a: any) => a.name === n)) { setErrorMsg(`O artista "${n}" já possui um perfil ativo.`); el.focus(); return; }
    setState((s: any) => ({ ...s, accounts: [...s.accounts, { id: uid(), name: n, views: {} }] }));
    addToast(`${n} adicionado com sucesso!`);
    el.value = ''; setErrorMsg('');
    (document.getElementById('new-acc-dialog') as any).close();
  };

  const handleDeleteAcc = (acc: any) => {
    const snapAccs = state.accounts.slice();
    const snapCreds = state.accessCredentials.slice();
    setState((s: any) => ({ ...s, accounts: (s.accounts || []).filter((a: any) => a.id !== acc.id), accessCredentials: (s.accessCredentials || []).filter((c: any) => c.id !== acc.id) }));
    addToast(`Perfil do artista "${acc.name}" removido.`, 'error', { label: 'RECUPERAR PERFIL', fn: () => setState((s: any) => ({ ...s, accounts: snapAccs, accessCredentials: snapCreds })) });
  };

  return (
    <div className="accounts-layout fade-in">
      <div className="accounts-sidebar">
        <div className="accounts-sidebar-header">GERENCIAR ARTISTAS</div>
        <div style={{ position: 'relative', marginBottom: 15 }}>
          <Search size={12} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }} />
          <input className="input-dark" style={{ paddingLeft: 30, fontSize: 11, height: 34, width: '100%' }} placeholder="Filtrar perfil..." value={query} onChange={e => setQuery(e.target.value)} title="Localizar artista para edição" />
        </div>
        <button className="btn-outline-cyan" style={{ width: '100%', marginBottom: 10, fontSize: 11 }} onClick={() => exportToCSV(state.accounts, 'contas.csv')}><Download size={14}/> EXPORTAR CSV</button>
        <div className="account-list-scroll" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {filtered.map((acc: any) => (
            <button key={acc.id} className={`account-item ${selectedAcc?.id === acc.id ? 'selected' : ''}`} onClick={() => setSelId(acc.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} title={`Visualizar views de ${acc.name}`}>
              <span className="account-item-name">{acc.name}</span>
              <div onClick={(e) => { e.stopPropagation(); handleDeleteAcc(acc); }} style={{ color: 'var(--text-muted)', cursor: 'pointer' }} title="Excluir Perfil"><Trash2 size={14} className="icon-hover-red" /></div>
            </button>
          ))}
        </div>
        <button className="btn-new-account" onClick={() => { setErrorMsg(''); (document.getElementById('new-acc-dialog') as any).showModal(); }} title="Cadastrar nova conta no sistema">
          <Plus size={14} /> ADICIONAR ARTISTA
        </button>
        <dialog id="new-acc-dialog" onKeyDown={e => e.key === 'Escape' && (document.getElementById('new-acc-dialog') as any).close()}>
          <div className="dialog-header">Novo Perfil de Artista</div>
          <input id="new-acc-input" className="input-dark" style={{ width: '100%', marginBottom: 6, height: 45 }} placeholder="Nome da Conta (Ex: JOÃO)" onKeyDown={e => e.key === 'Enter' && handleCreate()} autoFocus title="Digite o nome como aparece no TikTok" />
          <p style={{ color: 'var(--accent-red)', fontSize: 11, minHeight: 18, fontWeight: 700 }}>{errorMsg}</p>
          <div className="dialog-actions">
            <button className="btn-outline-red" onClick={() => { setErrorMsg(''); (document.getElementById('new-acc-dialog') as any).close(); }}>CANCELAR</button>
            <button className="btn-gold" style={{ background: 'var(--accent-cyan)', color: '#000' }} onClick={handleCreate}>SALVAR ARTISTA</button>
          </div>
        </dialog>
      </div>
      <div className="accounts-detail">
        {selectedAcc ? (
          <div className="card" style={{ flex: 1, padding: 30 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 }}>
              <div className="card-label" style={{ marginBottom: 0 }}>Lançamento de Performance Região — {selectedAcc.name}</div>
              <div style={{ padding: '6px 15px', background: 'rgba(255,255,255,0.05)', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>{MONTH_NAMES[currentShowDate.getMonth()]} {currentShowDate.getFullYear()}</div>
            </div>
            <table className="data-table">
              <thead>
                <tr><th>REGIÃO GLOBAL</th><th style={{ width: 120 }}>RPM (R$/M)</th><th style={{ width: 220 }}>VIEWS (MILHÕES)</th><th style={{ textAlign: 'right' }}>RESULTADO ESTIMADO</th></tr>
              </thead>
              <tbody>
                {state.countries.map((c: any) => {
                  const valStr = selectedAcc.views?.[selectedMonth]?.[c.id] || '';
                  const result = parseDecimal(valStr) * (c.rpm || 0);
                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600 }}>{c.name}</td>
                      <td style={{ color: 'var(--accent-gold)' }} title={`R$ ${c.rpm} a cada 1 milhão de visualizações`}>{fmt(c.rpm)}</td>
                      <td>
                        <div style={{ position: 'relative' }}>
                          <input className="input-mono" style={{ width: '100%', paddingRight: 40, fontSize: 16, height: 45, border: '1px solid var(--border-dim)' }}
                            value={valStr} placeholder="0,00" onChange={e => update(c.id, e.target.value)} title="Use vírgula para decimais se necessário" />
                          <span style={{ position: 'absolute', right: 12, top: 12, fontSize: 10, color: 'var(--text-muted)', fontWeight: 800 }}>M</span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="card-value-green" style={{ fontSize: 20, fontWeight: 900 }}>{fmt(result)}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Selecione um perfil de artista" sub="Clique em um nome na lateral para gerenciar as visualizações." icon={Search} />}
      </div>
    </div>
  );
}

export function TabPagamentos({ state, setState, addToast }: any) {
  const [desc, setDesc] = useState('');
  const [val, setVal] = useState<any>('');
  const monthsAhead = [];
  for (let i = 0; i < 4; i++) {
    const d = new Date(); d.setMonth(d.getMonth() + i);
    monthsAhead.push({ monthStr: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`, payDate: `Pagamento Previsto: 25/${MONTH_NAMES[d.getMonth()].substring(0, 3)}/${d.getFullYear()}` });
  }
  const totalTrimestral = (state.quarterly || []).reduce((a: any, c: any) => a + c.valor, 0);

  return (
    <div className="fade-in">
      <div className="card-label" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ fontSize: 20 }}>📅</span> CALENDÁRIO CORPORATIVO DE PAGAMENTOS ADSENSE
      </div>
      <div style={{ display: 'flex', gap: 15, overflowX: 'auto', paddingBottom: 15, marginBottom: 25 }}>
        {monthsAhead.map((m, idx) => (
          <div key={idx} className="card" style={{ minWidth: 280, border: idx === 1 ? '1px solid var(--accent-blue)' : 'var(--border-glass)', background: idx === 1 ? 'rgba(37,244,238,0.03)' : 'var(--bg-card)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 800, color: idx === 1 ? '#fff' : 'var(--text-muted)' }}>{m.monthStr} {idx === 1 && '📍 ATUAL'}</span>
            </div>
            <div className="card-sub" style={{ marginTop: 4 }}>{m.payDate}</div>
            {idx === 0 && <div style={{ color: 'var(--accent-green)', fontWeight: 900, fontSize: 13, marginTop: 10 }}>✅ LIQUIDADO</div>}
            {idx === 1 && <div style={{ color: 'var(--accent-gold)', fontWeight: 700, fontSize: 28, marginTop: 10, fontFamily: 'JetBrains Mono, monospace' }}>{fmt(totalTrimestral)}</div>}
          </div>
        ))}
      </div>
      <div className="card-label" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 20 }}>📊</span> RESULTADOS TRIMESTRAIS (ACUMULADO GLOBAL)
        </div>
        <button className="btn-icon" title="Exportar para CSV" onClick={() => exportToCSV(state.quarterly, 'pagamentos_trimestrais.csv')}><Download size={16}/></button>
      </div>
      <div className="card" style={{ padding: 25 }}>
        <div style={{ display: 'flex', gap: 12, marginBottom: 25 }}>
          <input className="input-dark" placeholder="Identificação Trimestre (ex: Q1 2026)" value={desc} onChange={e => setDesc(e.target.value)} style={{ flex: 2 }} title="Descrição do lançamento" />
          <CurrencyInput className="input-dark" placeholder="Valor Líquido (R$)" value={val} onChange={setVal} style={{ flex: 1 }} />
          <button className="btn-gold" style={{ background: 'var(--accent-pink)', color: '#fff', padding: '0 30px', fontWeight: 800 }}
            onClick={() => { if (!desc) return; setState((s: any) => ({ ...s, quarterly: [{ id: uid(), trimestre: desc, valor: parseDecimal(val) || 0, pago: false }, ...(s.quarterly || [])] })); setDesc(''); setVal(''); addToast('Lançamento trimestral concluído!'); }}>
            LANÇAR PRODUÇÃO
          </button>
        </div>
        {(state.quarterly || []).length === 0 ? (
          <EmptyState title="Nenhum lançamento trimestral" sub="Registre os ganhos acumulados do AdSense para controle financeiro." icon={CreditCard} />
        ) : (
          <table className="data-table">
            <thead><tr><th>PERÍODO TRIMESTRAL</th><th>VALOR TOTAL (LÍQUIDO)</th><th>STATUS ATUAL</th><th>OPÇÕES</th></tr></thead>
            <tbody>
              {(state.quarterly || []).map((q: any) => (
                <tr key={q.id}>
                  <td style={{ fontWeight: 700 }}>{q.trimestre}</td>
                  <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16 }}>{fmt(q.valor)}</td>
                  <td><button className={q.pago ? 'badge-paid' : 'badge-pending'} onClick={() => { setState((s: any) => ({ ...s, quarterly: s.quarterly.map((i: any) => i.id === q.id ? { ...i, pago: !i.pago } : i) })); addToast('Status financeiro atualizado.'); }} title="Clique para alternar status">{q.pago ? 'PAGO' : 'PENDENTE'}</button></td>
                  <td style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <button className="btn-outline-red" onClick={() => { const snap = state.quarterly.slice(); setState((s: any) => ({ ...s, quarterly: s.quarterly.filter((i: any) => i.id !== q.id) })); addToast('Lançamento excluído da contabilidade.', 'error', { label: 'DESFAZER', fn: () => setState((s: any) => ({ ...s, quarterly: snap })) }); }} style={{ padding: '6px 12px' }} title="Excluir Lançamento">🗑 APAGAR</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function TabConfig({ state, setState, addToast, fontScale, setFontScale }: any) {
  const [e, setE] = useState(false);
  const [nc, setNc] = useState('');
  const [nr, setNr] = useState('');
  const [am, setAm] = useState('');
  const [ap, setAp] = useState('');
  const [ac, setAc] = useState('Geral');
  const [nCat, setNCat] = useState('');

  const cats = state.categories || ['Geral'];

  return (
    <div className="grid-2 fade-in">
        <div className="card">
          <div className="card-label">Parâmetros de Produção</div>
          <div style={{ marginTop: 20 }}>
            <label className="section-header">META TRIMESTRAL DE FATURAMENTO (PUBLISHES)</label>
            <CurrencyInput className="input-dark" value={state.publishGoal} onChange={(val: any) => setState((s: any) => ({ ...s, publishGoal: val || 0 }))} />
            <p className="card-sub" style={{ marginTop: 8 }}>Este valor define o cálculo de progresso trimestral no dashboard principal.</p>
          </div>
        <div style={{ marginTop: 20 }}>
          <label className="section-header">GERENCIAR CATEGORIAS DE ACESSO</label>
          <div style={{ display: 'flex', gap: 10, marginBottom: 15 }}>
            <input className="input-dark" placeholder="Nova Categoria" value={nCat} onChange={e => setNCat(e.target.value)} />
            <button className="btn-gold" onClick={() => { if (!nCat.trim()) return; setState((s: any) => ({ ...s, categories: [...cats, sanitize(nCat)] })); setNCat(''); addToast('Categoria adicionada!'); }}>+</button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {cats.map((c: string) => (
              <div key={c} className="badge-approved" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px' }}>
                {c.toUpperCase()}
                {c !== 'Geral' && <Trash2 size={12} style={{ cursor: 'pointer' }} onClick={() => setState((s: any) => ({ ...s, categories: cats.filter((i: string) => i !== c) }))} />}
              </div>
            ))}
          </div>
        </div>
        <div style={{ marginTop: 30, paddingTop: 20, borderTop: '1px solid var(--border-dim)' }}>
          <label className="section-header">AJUSTE DE ACESSIBILIDADE</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
            <button className="btn-outline-cyan" style={{ flex: 1, height: 44 }} onClick={() => setFontScale((s: number) => (s + 1) % 3)}>
              TAMANHO DA FONTE: {fontScale === 0 ? '1.0x (Padrão)' : fontScale === 1 ? '1.05x (Médio)' : '1.1x (Grande)'}
            </button>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-label" onClick={() => setE(!e)} style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between' }} title="Expandir/Recolher lista de RPM">
          <span>🌍 GESTÃO DE RPM REGIONAL</span>
          <ChevronRight style={{ transform: e ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
        </div>
        {e && (
          <div style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
              <input className="input-dark" placeholder="Novo País" value={nc} onChange={e => setNc(e.target.value)} title="Nome da região" />
              <input className="input-dark" type="number" placeholder="RPM (R$)" value={nr} onChange={e => setNr(e.target.value)} min="0" step="0.01" title="Quanto esta região paga por milhão de views" />
              <button className="btn-gold" onClick={() => { if (!nc.trim()) return; setState((s: any) => ({ ...s, countries: [...s.countries, { id: uid(), name: sanitize(nc).toUpperCase(), rpm: parseDecimal(nr) || 0 }] })); setNc(''); setNr(''); addToast('Nova região cadastrada!'); }} title="Salvar região">+</button>
            </div>
            <table className="data-table">
              <thead><tr><th>REGIÃO</th><th>VALOR R$/M</th><th>AÇÃO</th></tr></thead>
              <tbody>
                {state.countries.map((c: any) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td><input className="input-mono" type="number" value={c.rpm} min="0" step="0.01" onChange={e => setState((s: any) => ({ ...s, countries: s.countries.map((i: any) => i.id === c.id ? { ...i, rpm: parseDecimal(e.target.value) || 0 } : i) }))} title="Ajustar valor vigente" /></td>
                    <td style={{ width: 40 }}><button className="btn-outline-red" onClick={() => setState((s: any) => ({ ...s, countries: s.countries.filter((i: any) => i.id !== c.id) }))} title="Remover região"><Trash2 size={12}/></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card" style={{ gridColumn: '1 / -1' }}>
        <div className="card-label">Admin: Registro Central de Credenciais</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 100px', gap: 10, marginTop: 20 }}>
          <input className="input-dark" placeholder="E-mail TikTok" value={am} onChange={e => setAm(e.target.value)} title="E-mail original da conta" />
          <input className="input-dark" placeholder="Senha TikTok" value={ap} onChange={e => setAp(e.target.value)} title="Senha do perfil" />
          <SelectDark value={ac} onChange={setAc} options={cats.map((c: string) => ({ val: c, label: c }))} title="Pasta organizacional" />
          <button className="btn-gold" style={{ fontWeight: 800 }} onClick={() => { if (!am.trim()) return; setState((s: any) => ({ ...s, accessCredentials: [...(s.accessCredentials || []), { id: uid(), email: sanitize(am), password: ap, category: ac, musicApproved: false, usedDate: '' }] })); addToast('Credencial registrada!'); setAm(''); setAp(''); }}>CADASTRAR</button>
        </div>
      </div>
    </div>
  );
}
