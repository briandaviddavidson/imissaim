import React from 'react';
import { InfoIcon } from '../components/AimIcons';
import { Win98Window } from '../components/Win98Window';

interface TermsWindowProps {
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onClose: () => void;
}

export function TermsWindow({
  x,
  y,
  zIndex,
  active,
  onFocus,
  onMove,
  onClose,
}: TermsWindowProps) {
  return (
    <Win98Window
      id="terms"
      title="Terms, Privacy & Community Guidelines — imissaim.com"
      icon={<InfoIcon size={13} />}
      x={x}
      y={y}
      width={440}
      height={410}
      zIndex={zIndex}
      active={active}
      canMinimize={false}
      onFocus={onFocus}
      onMove={onMove}
      onClose={onClose}
    >
      <div
        className="win-inset"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 12px',
          lineHeight: 1.5,
          userSelect: 'text',
        }}
      >
        <h3 style={{ margin: '0 0 6px 0', color: '#000080', fontSize: 13 }}>
          Welcome to I Miss AIM (imissaim.com)
        </h3>
        <p style={{ margin: '0 0 10px 0' }}>
          I Miss AIM is a free, independent retro instant messenger built for fun and 1990s
          nostalgia. By signing on, you agree to keep it welcoming and safe for everyone.
        </p>

        <h4 style={{ margin: '0 0 4px 0', fontSize: 11, color: '#003399' }}>
          1. Community Guidelines
        </h4>
        <ul style={{ margin: '0 0 10px 0', paddingLeft: 18 }}>
          <li>Be kind! No harassment, hate speech, threats, or doxxing.</li>
          <li>No spam, flooding, bots, or malicious links in IMs or Chat Rooms.</li>
          <li>Keep public Chat Rooms (#IMissAIM, #90sKids, etc.) friendly and SFW.</li>
          <li>
            You have full control over who can reach you: use <b>Block</b> inside any IM window to
            immediately stop messages from any Screen Name, or <b>Warn</b> to flag misbehavior.
          </li>
        </ul>

        <h4 style={{ margin: '0 0 4px 0', fontSize: 11, color: '#003399' }}>
          2. Privacy (Plain English)
        </h4>
        <ul style={{ margin: '0 0 10px 0', paddingLeft: 18 }}>
          <li>
            <b>What we store:</b> Your Screen Name, a salted cryptographic hash of your password,
            your Buddy List, Profile, Away Messages, and recent IM history so your conversations
            persist across sessions.
          </li>
          <li>
            <b>No tracking or ads:</b> We do not sell your data, run third-party ad trackers, or
            require your email or phone number to sign up.
          </li>
          <li>
            <b>Not end-to-end encrypted:</b> Like classic 1990s messengers, IMs are stored on the
            server — please do not share passwords, financial details, or sensitive private info.
          </li>
        </ul>

        <h4 style={{ margin: '0 0 4px 0', fontSize: 11, color: '#003399' }}>
          3. Independent Tribute Disclaimer
        </h4>
        <p style={{ margin: 0, color: '#444' }}>
          I Miss AIM (imissaim.com) is an independent fan tribute and is not affiliated with,
          endorsed by, or sponsored by AOL, Yahoo, Bending Spoons, or Microsoft. All icons,
          artwork, and synthesized sound effects are original creations.
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
        <button type="button" className="win98-btn primary" onClick={onClose}>
          I Understand
        </button>
      </div>
    </Win98Window>
  );
}
