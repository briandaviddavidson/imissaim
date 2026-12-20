import React from 'react';
import { WalkingBuddyIcon } from '../components/AimIcons';
import { Win98Window } from '../components/Win98Window';

export const MAC_DMG_URL =
  'https://github.com/briandaviddavidson/imissaim-releases/releases/latest/download/I-Miss-AIM-mac-arm64.dmg';

interface DownloadWindowProps {
  x: number;
  y: number;
  zIndex: number;
  active: boolean;
  onFocus: () => void;
  onMove: (x: number, y: number) => void;
  onClose: () => void;
}

export function DownloadWindow({
  x,
  y,
  zIndex,
  active,
  onFocus,
  onMove,
  onClose,
}: DownloadWindowProps) {
  return (
    <Win98Window
      id="download"
      title="Download I Miss AIM Desktop App"
      icon={<WalkingBuddyIcon size={13} />}
      x={x}
      y={y}
      width={395}
      zIndex={zIndex}
      active={active}
      canMinimize={false}
      onFocus={onFocus}
      onMove={onMove}
      onClose={onClose}
    >
      <div className="aim-banner" style={{ marginBottom: 8 }}>
        <div className="aim-banner-brand">
          <WalkingBuddyIcon size={32} />
          <div>
            <div className="aim-banner-title" style={{ fontSize: 17 }}>
              I Miss AIM Desktop
            </div>
            <div className="aim-banner-sub">Native Dock Badge • Alerts • Connects to imissaim.com</div>
          </div>
        </div>
      </div>

      {/* macOS Native App */}
      <div className="win-groove" style={{ padding: 8, marginBottom: 8 }}>
        <div style={{ fontWeight: 'bold', marginBottom: 4 }}>
          macOS Desktop App (Apple Silicon M1/M2/M3/M4)
        </div>
        <div style={{ color: '#333', marginBottom: 8, lineHeight: 1.4 }}>
          Get a dedicated Dock icon, unread badge counter, Dock bounce on incoming IMs, and native
          desktop notifications — synced live with <b>imissaim.com</b>.
        </div>
        <a
          href={MAC_DMG_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="win98-btn primary"
          style={{ textDecoration: 'none', padding: '4px 12px', display: 'inline-flex' }}
        >
          <WalkingBuddyIcon size={14} />
          Download for Mac (.dmg) — v1.0.0
        </a>
        <div style={{ fontSize: 10, color: '#555', marginTop: 6, lineHeight: 1.35 }}>
          <b>First launch tip:</b> Drag <i>I Miss AIM</i> to Applications. Since this is a free
          unsigned indie build, right-click the app and choose <b>Open</b> the first time.
        </div>
      </div>

      {/* Windows / Linux / Browser Install */}
      <div className="win-groove" style={{ padding: 8, marginBottom: 8 }}>
        <div style={{ fontWeight: 'bold', marginBottom: 4 }}>
          Windows, Intel Mac, Linux &amp; Mobile
        </div>
        <div style={{ color: '#333', lineHeight: 1.45 }}>
          You can install <b>imissaim.com</b> as a standalone app right from your browser with no
          download:
          <ul style={{ margin: '4px 0 0 0', paddingLeft: 16 }}>
            <li>
              <b>Chrome / Edge:</b> Click the <b>Install</b> icon in the right side of the address
              bar
            </li>
            <li>
              <b>Safari (Mac):</b> File → <b>Add to Dock...</b>
            </li>
            <li>
              <b>iPhone / Android:</b> Share → <b>Add to Home Screen</b>
            </li>
          </ul>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="win98-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </Win98Window>
  );
}
