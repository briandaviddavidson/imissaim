import React, { useEffect, useState } from 'react';
import { PresenceStatus } from '@shared/types';
import { BuddyIcon, RunningManIcon } from '../components/AimIcons';
import { Win98Window } from '../components/Win98Window';

const SILLY_SCREEN_NAMES = [
  'xX Sk8erBoi99 Xx',
  'PunkRockGrl01',
  'CyberSurfer98',
  'N64WizKid',
  'BlinkFan182',
  'DialUpKing99',
  'AngelBabe2000',
  'PizzaDude99',
  'StarCraftPro98',
  'SoCalChik02',
  'TranceDJ2001',
  'TamagotchiLuvr',
  'LimeWireLegend',
  'xX Em0Kid03 Xx',
  'CoolBeans1999',
];

interface InviteInfo {
  exists: boolean;
  screenName?: string;
  buddyIcon?: string;
  status?: PresenceStatus;
}

interface SignOnWindowProps {
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  savedScreenNames: string[];
  inviteScreenName?: string | null;
  onMove: (x: number, y: number) => void;
  onFocus: () => void;
  onOpenTerms: () => void;
  onOpenDownload: () => void;
  onAuthSuccess: (data: {
    token: string;
    screenName: string;
    remember: boolean;
    invitedByScreenName?: string | null;
  }) => void;
}

export function SignOnWindow({
  x,
  y,
  zIndex,
  active,
  savedScreenNames,
  inviteScreenName,
  onMove,
  onFocus,
  onOpenTerms,
  onOpenDownload,
  onAuthSuccess,
}: SignOnWindowProps) {
  const [mode, setMode] = useState<'login' | 'register'>(inviteScreenName ? 'register' : 'login');
  const [screenName, setScreenName] = useState(inviteScreenName ? '' : savedScreenNames[0] || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connectingStep, setConnectingStep] = useState<string | null>(null);
  const [inviteInfo, setInviteInfo] = useState<InviteInfo | null>(null);
  const [onlineNow, setOnlineNow] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && typeof d.onlineCount === 'number') setOnlineNow(d.onlineCount);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!inviteScreenName) {
      setInviteInfo(null);
      return;
    }
    setMode('register');
    let cancelled = false;
    fetch(`/api/invites/${encodeURIComponent(inviteScreenName)}`)
      .then((r) => r.json())
      .then((data: InviteInfo) => {
        if (!cancelled) setInviteInfo(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [inviteScreenName]);

  const pickSillyName = () => {
    const base = SILLY_SCREEN_NAMES[Math.floor(Math.random() * SILLY_SCREEN_NAMES.length)];
    const suffix = Math.floor(Math.random() * 90 + 10);
    // Keep within 16 characters
    const candidate = base.length <= 14 ? `${base}${suffix}` : base;
    setScreenName(candidate.slice(0, 16));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!screenName.trim() || !password) {
      setError('Please enter a Screen Name and Password.');
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setConnectingStep('1. Connecting to imissaim.com...');
      await new Promise((r) => setTimeout(r, 220));
      setConnectingStep('2. Verifying Screen Name...');

      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          screenName: screenName.trim(),
          password,
          ...(mode === 'register' && inviteInfo?.exists && inviteInfo.screenName
            ? { invitedBy: inviteInfo.screenName }
            : {}),
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        setConnectingStep(null);
        setError(data.error || 'Unable to sign on.');
        return;
      }

      setConnectingStep('3. Starting Services...');
      await new Promise((r) => setTimeout(r, 240));
      setConnectingStep(null);

      onAuthSuccess({
        token: data.token,
        screenName: data.user.screenName,
        remember,
        invitedByScreenName: data.invitedByScreenName || inviteInfo?.screenName || null,
      });
    } catch {
      setConnectingStep(null);
      setError('Cannot reach imissaim.com server. Is the server running?');
    }
  };

  return (
    <Win98Window
      id="signon"
      title="Sign On — I Miss AIM"
      icon={<RunningManIcon size={14} />}
      x={x}
      y={y}
      width={272}
      zIndex={zIndex}
      active={active}
      canMinimize={false}
      canClose={false}
      onFocus={onFocus}
      onMove={onMove}
    >
      {/* Classic AIM Sign-On Splash */}
      <div
        style={{
          background: 'linear-gradient(180deg, #003399 0%, #001B66 100%)',
          border: '2px inset #808080',
          padding: '14px 12px',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            background: '#002277',
            border: '2px solid #FFD200',
            borderRadius: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <RunningManIcon size={40} />
        </div>
        <div>
          <div
            style={{
              fontFamily: '"Arial Black", Impact, sans-serif',
              fontSize: 20,
              color: '#FFD200',
              textShadow: '2px 2px 0 #000',
              lineHeight: 1.05,
            }}
          >
            I Miss AIM
          </div>
          <div style={{ color: '#FFFFFF', fontSize: 10, marginTop: 3 }}>
            Retro Instant Messenger
          </div>
          <div style={{ color: '#99CCFF', fontSize: 10, fontWeight: 'bold', marginTop: 2 }}>
            imissaim.com
          </div>
        </div>
      </div>

      {/* Invite Banner when arriving via ?add=ScreenName */}
      {inviteInfo?.exists && inviteInfo.screenName && (
        <div
          style={{
            background: '#FFF5BA',
            border: '2px inset #B59500',
            padding: '6px 8px',
            marginBottom: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <BuddyIcon icon={inviteInfo.buddyIcon} size={36} />
          <div style={{ minWidth: 0, lineHeight: 1.35 }}>
            <div style={{ fontWeight: 'bold', color: '#000080' }}>
              {inviteInfo.screenName} invited you!
            </div>
            <div style={{ fontSize: 10, color: '#333' }}>
              Pick a Screen Name below to auto-add each other &amp; start chatting.
              {inviteInfo.status === 'online' ? ' (Online now!)' : ''}
            </div>
          </div>
        </div>
      )}

      {/* Mode Tabs */}
      <div className="win98-tabs" style={{ paddingLeft: 2 }}>
        <button
          type="button"
          className={`win98-tab ${mode === 'login' ? 'active' : ''}`}
          onClick={() => {
            setMode('login');
            setError(null);
          }}
        >
          Sign On
        </button>
        <button
          type="button"
          className={`win98-tab ${mode === 'register' ? 'active' : ''}`}
          onClick={() => {
            setMode('register');
            setError(null);
          }}
        >
          Get a Screen Name
        </button>
      </div>

      <form className="win98-tab-panel" onSubmit={handleSubmit}>
        <div style={{ marginBottom: 8 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 3,
            }}
          >
            <label htmlFor="aim-sn" style={{ fontWeight: 'bold' }}>
              Screen Name:
            </label>
            {mode === 'register' && (
              <button
                type="button"
                onClick={pickSillyName}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0000CC',
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  fontSize: 10,
                  padding: 0,
                }}
              >
                Random silly name!
              </button>
            )}
          </div>
          <input
            id="aim-sn"
            type="text"
            className="win98-input"
            list="saved-screen-names"
            value={screenName}
            onChange={(e) => setScreenName(e.target.value)}
            placeholder={mode === 'register' ? 'e.g. xX Sk8erBoi99 Xx' : 'Enter Screen Name'}
            maxLength={16}
            autoFocus
            style={{ width: '100%' }}
            disabled={Boolean(connectingStep)}
          />
          {savedScreenNames.length > 0 && mode === 'login' && (
            <datalist id="saved-screen-names">
              {savedScreenNames.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          )}
          {mode === 'register' && (
            <div style={{ fontSize: 10, color: '#444', marginTop: 2 }}>
              3–16 chars, starts with a letter (letters, numbers & spaces).
            </div>
          )}
        </div>

        <div style={{ marginBottom: 8 }}>
          <label htmlFor="aim-pw" style={{ display: 'block', fontWeight: 'bold', marginBottom: 3 }}>
            Password:
          </label>
          <input
            id="aim-pw"
            type="password"
            className="win98-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            style={{ width: '100%' }}
            disabled={Boolean(connectingStep)}
          />
        </div>

        {mode === 'register' && (
          <div style={{ marginBottom: 8 }}>
            <label
              htmlFor="aim-pw2"
              style={{ display: 'block', fontWeight: 'bold', marginBottom: 3 }}
            >
              Confirm Password:
            </label>
            <input
              id="aim-pw2"
              type="password"
              className="win98-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              style={{ width: '100%' }}
              disabled={Boolean(connectingStep)}
            />
          </div>
        )}

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            marginBottom: 8,
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            disabled={Boolean(connectingStep)}
          />
          <span>Save Session (Auto-login on imissaim.com)</span>
        </label>

        {error && (
          <div
            style={{
              background: '#FFF4CC',
              border: '1px solid #CC0000',
              color: '#990000',
              padding: '5px 6px',
              marginBottom: 8,
              fontSize: 11,
            }}
          >
            {error}
          </div>
        )}

        {connectingStep && (
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 10, fontWeight: 'bold', marginBottom: 3 }}>
              {connectingStep}
            </div>
            <div className="win-inset" style={{ height: 14, padding: 1, background: '#FFF' }}>
              <div
                style={{
                  height: '100%',
                  width: connectingStep.startsWith('1')
                    ? '33%'
                    : connectingStep.startsWith('2')
                    ? '66%'
                    : '100%',
                  background: 'repeating-linear-gradient(90deg, #000080 0 8px, #FFF 8px 10px)',
                  transition: 'width 0.2s ease',
                }}
              />
            </div>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: 4,
            borderTop: '1px solid #808080',
          }}
        >
          <button
            type="button"
            className="win98-btn"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            disabled={Boolean(connectingStep)}
          >
            {mode === 'login' ? 'New User?' : 'Back to Sign On'}
          </button>
          <button
            type="submit"
            className="win98-btn primary"
            disabled={Boolean(connectingStep)}
            style={{ minWidth: 82 }}
          >
            <RunningManIcon size={13} />
            {mode === 'login' ? 'Sign On' : 'Create & Sign On'}
          </button>
        </div>
      </form>

      <div className="win98-statusbar" style={{ marginTop: 4 }}>
        <div
          className="win98-status-panel"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}
        >
          {!window.imissaimDesktop?.isDesktop ? (
            <button
              type="button"
              onClick={onOpenDownload}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: '#0000CC',
                textDecoration: 'underline',
                cursor: 'pointer',
                fontSize: 10,
                fontWeight: 'bold',
              }}
            >
              Get Desktop App
            </button>
          ) : (
            <span>Desktop App</span>
          )}
          <button
            type="button"
            onClick={onOpenTerms}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              color: '#0000CC',
              textDecoration: 'underline',
              cursor: 'pointer',
              fontSize: 10,
            }}
          >
            Terms &amp; Privacy
          </button>
        </div>
        {onlineNow !== null && (
          <div className="win98-status-panel" style={{ flex: '0 0 auto', color: '#006600', fontWeight: 'bold' }}>
            ● {onlineNow} online
          </div>
        )}
      </div>
    </Win98Window>
  );
}
