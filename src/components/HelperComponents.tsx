import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

export const SkeletonLoader = () => (
  <div style={{ padding: 40, background: 'var(--bg-dark)', minHeight: '100vh' }}>
    <div className="skeleton-pulse" style={{ height: 40, width: '20%', marginBottom: 30, borderRadius: 8 }} />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20, marginBottom: 40 }}>
      {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-pulse" style={{ height: 120, borderRadius: 16 }} />)}
    </div>
    <div className="skeleton-pulse" style={{ height: 350, width: '100%', borderRadius: 24 }} />
  </div>
);

export const EmptyState = ({ title, sub, icon: Icon, action }: any) => (
  <div className="empty-state-p anim-fade-up">
    <div className="empty-icon-box">{Icon && <Icon size={40} />}</div>
    <h3>{title}</h3>
    <p>{sub}</p>
    {action && <button className="btn-gold-p" onClick={action.onClick}>{action.label}</button>}
  </div>
);

export function SelectDark({ value, onChange, options, style }: any) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o: any) => (o.val ?? o) === value) || value;
  const label = selected?.label ?? selected;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      setOpen(!open);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div style={{ position: 'relative', minWidth: 160, ...style }}>
      <div 
        className="input-dark" 
        style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }} 
        onClick={() => setOpen(!open)}
        onKeyDown={handleKeyDown}
        tabIndex={0}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls="select-options"
        title="Selecionar período"
      >
        <span>{label}</span>
        <ChevronDown size={14} style={{ color: 'var(--text-muted)', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </div>
      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 999 }} onClick={(e) => { e.stopPropagation(); setOpen(false); }} />
          <div id="select-options" role="listbox" style={{ position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, background: 'var(--tab-nav-bg)', backdropFilter: 'var(--glass-blur)', WebkitBackdropFilter: 'var(--glass-blur)', border: '1px solid var(--border-dim)', borderRadius: 'var(--radius-md)', boxShadow: 'var(--card-shadow-hover)', zIndex: 1000, overflowY: 'auto', maxHeight: 300, padding: 4 }}>
            {options.map((opt: any, i: number) => {
              const v = opt.val ?? opt; const l = opt.label ?? opt;
              return (
                <div key={i} onClick={() => { onChange(v); setOpen(false); }}
                  role="option"
                  aria-selected={v === value}
                  style={{ padding: '8px 12px', cursor: 'pointer', borderRadius: 4, fontSize: 13, color: v === value ? 'var(--accent-cyan)' : 'var(--text-primary)', background: v === value ? 'rgba(37,244,238,0.1)' : 'transparent', transition: 'background 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                  onMouseLeave={e => e.currentTarget.style.background = v === value ? 'rgba(37,244,238,0.1)' : 'transparent'}>
                  {l}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export const CurrencyInput = ({ value, onChange, placeholder, className, style, autoFocus }: any) => {
  const [display, setDisplay] = useState('');
  
  useEffect(() => {
    if (value === 0 || value === '' || value === undefined || isNaN(value)) {
      setDisplay('');
    } else {
      const f = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
      setDisplay(f);
    }
  }, [value]);

  const handleChange = (e: any) => {
    let rawStr = e.target.value.replace(/\D/g, '');
    if (!rawStr) { setDisplay(''); onChange(''); return; }
    const valObj = parseFloat(rawStr) / 100;
    const formatted = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(valObj);
    setDisplay(formatted);
    onChange(valObj);
  };
  return <input type="text" className={className} placeholder={placeholder} style={style} value={display} onChange={handleChange} autoFocus={autoFocus} title="Inserir valor monetário" />;
};
