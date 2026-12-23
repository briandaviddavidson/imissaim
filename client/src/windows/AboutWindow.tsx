import React, { useState } from 'react';
import { RunningManIcon } from '../components/AimIcons';
import { Win98Window } from '../components/Win98Window';

interface AboutWindowProps {
  screenName?: string;
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onOpenTerms: () => void;
  onClose: () => void;
}

export function AboutWindow({
  screenName,
  x,
  y,
  zIndex,
  active,
  onFocus,
  onMove,
  onOpenTerms,
  onClose,
}: AboutWindowProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    const url = screenName
      ? `${window.location.origin}/?add=${encodeURIComponent(screenName)}`
      : window.location.origin;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Win98Window
      id="about"
      title="About I Miss AIM — imissaim.com"
      icon={<RunningManIcon size={13} />}
      x={x}
      y={y}
      width={340}
      zIndex={zIndex}
      active={active}
      canMinimize={false}
      onFocus={onFocus}
      onMove={onMove}
      onClose={onClose}
    >
      <div className="aim-banner" style={{ marginBottom: 8 }}>
        <div className="aim-banner-brand">
          <RunningManIcon size={32} />
          <div>
            <div className="aim-banner-title" style={{ fontSize: 18 }}>
              I Miss AIM
            </div>
            <div className="aim-banner-sub">imissaim.com • Classic Edition</div>
          </div>
        </div>
      </div>

      <div style={{ lineHeight: 1.5, marginBottom: 10 }}>
        <p style={{ margin: '0 0 6px 0' }}>
          <b>I Miss AIM</b> is an independent, nostalgic 1990s-style retro instant messenger —
          complete with silly Screen Names, Buddy Lists, Away Messages (<code>%n</code>,{' '}
          <code>%t</code>, <code>%d</code>), rich-text IMs, Buddy Icons, Warning Levels, Chat Rooms,
          and synthesized classic sounds.
        </p>
        <p style={{ margin: '0 0 6px 0', color: '#333' }}>
          <b>Tip for testing solo:</b> Open a second browser tab or incognito window, create a
          second Screen Name, add each other, and try IMing, setting an Away Message, or hitting
          Warn!
        </p>
        <p style={{ margin: '0 0 6px 0', fontSize: 10, color: '#555' }}>
          Based on <b>I Miss AIM</b> by briandaviddavidson —{' '}
          <a href="https://github.com/briandaviddavidson/imissaim" target="_blank" rel="noreferrer">
            source code
          </a>{' '}
          (GNU AGPL v3).
        </p>
        <p style={{ margin: 0, fontSize: 10, color: '#555' }}>
          <i>
            Disclaimer: I Miss AIM (imissaim.com) is an independent fan tribute and is not
            affiliated with, endorsed by, or sponsored by AOL, Yahoo, Bending Spoons, or Microsoft.
          </i>
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <div style={{ display: 'flex', gap: 5 }}>
          <button type="button" className="win98-btn" onClick={handleCopy}>
            {copied ? 'Invite Copied!' : 'Copy Invite Link'}
          </button>
          <button type="button" className="win98-btn" onClick={onOpenTerms}>
            Terms &amp; Privacy
          </button>
        </div>
        <button type="button" className="win98-btn primary" onClick={onClose}>
          OK
        </button>
      </div>
    </Win98Window>
  );
}
