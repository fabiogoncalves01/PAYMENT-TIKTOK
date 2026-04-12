import React, { useState, useEffect, useRef } from 'react';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { hashStr, getAttempts, setAttempts, PASSPHRASE_HASH, PP_MAX_ATTEMPTS, PP_LOCKOUT_MS, clearToken } from '../utils';

export function LoginScreen() {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!auth || loading) return;
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      // auth/cancelled-popup-request is common if user clicks twice or closes popup
      if (error.code !== 'auth/cancelled-popup-request' && error.code !== 'auth/popup-closed-by-user') {
        console.error('Erro no login:', error);
        alert('Erro ao autenticar: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-v2">
      <div className="login-v2-card anim-fade-up">
        <div className="login-v2-logo">TIKTOK <span>PAYMENT</span></div>
        <div className="login-v2-tag">ENTERPRISE SOLUTIONS</div>
        <p className="login-v2-desc">Acesse sua plataforma corporativa unificada.</p>
        <button 
          className="btn-v2-google" 
          onClick={handleLogin}
          disabled={loading}
          style={{ opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}
        >
          <svg style={{ width: 20 }} viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
          {loading ? 'AUTENTICANDO...' : 'AUTENTICAR COM GOOGLE CLOUD'}
        </button>
      </div>
    </div>
  );
}

export function PassphraseScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [show, setShow] = useState(false);
  const [lockLeft, setLockLeft] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const att = getAttempts();
    if (att.lockUntil > Date.now()) {
      const tick = () => {
        const rem = Math.ceil((att.lockUntil - Date.now()) / 1000);
        setLockLeft(Math.max(0, rem));
        if (rem > 0) setTimeout(tick, 1000);
      };
      tick();
    }
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const verify = async () => {
    const att = getAttempts();
    if (att.lockUntil > Date.now() || !pw.trim()) return;
    setLoading(true); setError('');
    try {
      const hash = await hashStr(pw);
      if (hash === PASSPHRASE_HASH) {
        setAttempts({ count: 0, lockUntil: 0 });
        onUnlock();
      } else {
        const newCount = att.count + 1;
        const lockUntil = newCount >= PP_MAX_ATTEMPTS ? Date.now() + PP_LOCKOUT_MS : 0;
        setAttempts({ count: newCount, lockUntil });
        if (lockUntil) {
          setError(`Bloqueio de Segurança: aguarde 5 min após ${PP_MAX_ATTEMPTS} erros.`);
          const tick = () => {
            const rem = Math.ceil((lockUntil - Date.now()) / 1000);
            setLockLeft(Math.max(0, rem));
            if (rem > 0) setTimeout(tick, 1000);
          };
          tick();
        } else {
          setError(`Senha Incorreta. Você tem mais ${PP_MAX_ATTEMPTS - newCount} tentativa(s).`);
        }
        setPw(''); inputRef.current?.focus();
      }
    } catch { setError('Falha na criptografia. Reinicie a página.'); }
    setLoading(false);
  };

  return (
    <div className="login-v2">
      <div className="login-v2-card anim-fade-up">
        <div className="pp-shield"><ShieldAlert size={32} /></div>
        <div className="login-v2-logo">TIKTOK <span>PAYMENT</span></div>
        <div className="login-v2-tag">SEGURANÇA DE ACESSO</div>
        <p className="login-v2-desc">Confirme a senha mestre para carregar os dados financeiros.</p>
        {lockLeft > 0 ? (
          <div className="pp-lockout">🔒 BLOQUEADO — RESTAM {lockLeft}s</div>
        ) : (
          <>
            <div style={{ position: 'relative', marginBottom: 12 }}>
              <input ref={inputRef} className="input-dark" type={show ? 'text' : 'password'}
                placeholder="Insira a senha mestra..." value={pw}
                onChange={e => setPw(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !loading && verify()}
                style={{ width: '100%', paddingRight: 44, boxSizing: 'border-box', height: 48 }} title="Senha de acesso corporativo" />
              <button type="button" onClick={() => setShow(s => !s)} tabIndex={-1}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }} title={show ? "Ocultar" : "Mostrar"}>
                {show ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </div>
            {error && <p style={{ color: 'var(--accent-red)', fontSize: 13, fontWeight: 700, marginBottom: 15, textAlign: 'center' }}>{error}</p>}
            <button className="btn-v2-google" onClick={verify} disabled={loading || !pw.trim()} style={{ opacity: (!pw.trim() || loading) ? 0.6 : 1, width: '100%' }}>
              {loading ? 'CRIPTOGRAFANDO...' : 'DESBLOQUEAR PLATAFORMA'}
            </button>
          </>
        )}
        <button style={{ marginTop: 20, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 12, textDecoration: 'underline' }}
          onClick={() => { clearToken(); auth && signOut(auth); }}>
          👤 Alterar Conta Google
        </button>
      </div>
    </div>
  );
}
