import React from 'react';

export function RunningManIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" style={{ display: 'inline-block', flexShrink: 0 }}>
      <circle cx="19" cy="6.5" r="3.4" fill="#FFD200" stroke="#000" strokeWidth="1.4" />
      <path
        d="M16 11 L21 12.5 L25 9.5 L26.5 11.5 L21.5 15.5 L18.5 15 L17 20 L23 23 L21.5 25.5 L15.5 22.5 L13.5 27.5 L10.5 26.5 L13.5 19.5 L14.5 15 L11 16 L8 19 L6 17 L10 13.5 L16 11 Z"
        fill="#FFD200"
        stroke="#000"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AwayNoteIcon({ size = 13 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ display: 'inline-block', flexShrink: 0 }}>
      <path d="M2 1 H11 L14 4 V15 H2 Z" fill="#FFF275" stroke="#000" strokeWidth="1" />
      <path d="M11 1 V4 H14" fill="#E6C200" stroke="#000" strokeWidth="1" />
      <line x1="4" y1="7" x2="11" y2="7" stroke="#555" strokeWidth="1" />
      <line x1="4" y1="10" x2="11" y2="10" stroke="#555" strokeWidth="1" />
      <line x1="4" y1="12.5" x2="8.5" y2="12.5" stroke="#555" strokeWidth="1" />
    </svg>
  );
}

export function WarnTriangleIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ display: 'inline-block', flexShrink: 0 }}>
      <polygon points="8,1 15,14 1,14" fill="#FFD200" stroke="#000" strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="7.2" y="5" width="1.6" height="4.8" fill="#000" />
      <rect x="7.2" y="11" width="1.6" height="1.6" fill="#000" />
    </svg>
  );
}

export function DoorIcon({ open = true, size = 13 }: { open?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ display: 'inline-block', flexShrink: 0 }}>
      <rect x="3" y="1" width="10" height="14" fill="#5c3a1a" stroke="#000" strokeWidth="1" />
      {open ? (
        <>
          <polygon points="3,1 10,3 10,13 3,15" fill="#b87333" stroke="#000" strokeWidth="0.9" />
          <circle cx="8.2" cy="8.2" r="0.9" fill="#ffd200" />
        </>
      ) : (
        <>
          <rect x="4" y="2" width="8" height="12" fill="#9c5c26" stroke="#000" strokeWidth="0.8" />
          <circle cx="10.2" cy="8.2" r="1" fill="#ffd200" />
        </>
      )}
    </svg>
  );
}

export function ChatBubbleIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ display: 'inline-block', flexShrink: 0 }}>
      <path
        d="M2 3 H14 V11 H7 L4 14 V11 H2 Z"
        fill="#FFFFFF"
        stroke="#000"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <line x1="4.5" y1="6" x2="11.5" y2="6" stroke="#003399" strokeWidth="1.2" />
      <line x1="4.5" y1="8.5" x2="9.5" y2="8.5" stroke="#003399" strokeWidth="1.2" />
    </svg>
  );
}

export function InfoIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ display: 'inline-block', flexShrink: 0 }}>
      <circle cx="8" cy="8" r="6.8" fill="#1E6FD9" stroke="#000" strokeWidth="1" />
      <circle cx="8" cy="4.8" r="1" fill="#FFF" />
      <rect x="7" y="7" width="2" height="5" fill="#FFF" />
    </svg>
  );
}

export function RoomPeopleIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ display: 'inline-block', flexShrink: 0 }}>
      <circle cx="5.5" cy="5" r="2.3" fill="#FFD200" stroke="#000" strokeWidth="1" />
      <path d="M1.5 13 C1.5 9.5 9.5 9.5 9.5 13 Z" fill="#3366CC" stroke="#000" strokeWidth="1" />
      <circle cx="11" cy="5.8" r="2.1" fill="#FFB347" stroke="#000" strokeWidth="1" />
      <path d="M7.5 13.5 C7.5 10.2 14.5 10.2 14.5 13.5 Z" fill="#CC3333" stroke="#000" strokeWidth="1" />
    </svg>
  );
}

export function SoundIcon({ muted = false, size = 14 }: { muted?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ display: 'inline-block', flexShrink: 0 }}>
      <polygon points="2,6 5.5,6 9,3 9,13 5.5,10 2,10" fill="#808080" stroke="#000" strokeWidth="1" />
      {muted ? (
        <path d="M11 5.5 L15 10.5 M15 5.5 L11 10.5" stroke="#CC0000" strokeWidth="1.6" />
      ) : (
        <>
          <path d="M11 6 Q13 8 11 10" fill="none" stroke="#000" strokeWidth="1.2" />
          <path d="M12.8 4.2 Q15.5 8 12.8 11.8" fill="none" stroke="#000" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}

export interface BuddyIconPreset {
  key: string;
  label: string;
}

export const BUDDY_ICON_PRESETS: BuddyIconPreset[] = [
  { key: 'preset:running-man', label: 'Running Man' },
  { key: 'preset:smiley', label: 'Smiley' },
  { key: 'preset:flames', label: 'Flames' },
  { key: 'preset:alien', label: 'Alien' },
  { key: 'preset:heart', label: 'Heart' },
  { key: 'preset:skateboard', label: 'Skater' },
  { key: 'preset:music', label: 'Music' },
  { key: 'preset:yinyang', label: 'Yin-Yang' },
  { key: 'preset:cat', label: 'Kitty' },
  { key: 'preset:lightning', label: 'Bolt' },
  { key: 'preset:ghost', label: 'Ghost' },
  { key: 'preset:globe', label: 'Net' },
];

export function BuddyIcon({ icon, size = 48 }: { icon?: string; size?: number }) {
  const val = icon || 'preset:running-man';

  if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('data:image/')) {
    return (
      <img
        src={val}
        alt="Buddy Icon"
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          objectFit: 'cover',
          display: 'block',
          background: '#fff',
          border: '1px solid #000',
        }}
      />
    );
  }

  const renderSvg = () => {
    switch (val) {
      case 'preset:smiley':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#003399" />
            <circle cx="24" cy="24" r="17" fill="#FFD200" stroke="#000" strokeWidth="2" />
            <circle cx="18" cy="19" r="2.5" fill="#000" />
            <circle cx="30" cy="19" r="2.5" fill="#000" />
            <path d="M15 27 Q24 36 33 27" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case 'preset:flames':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#111" />
            <path d="M24 6 C32 16 38 22 36 33 C34 40 29 43 24 43 C19 43 13 39 12 31 C11 23 17 18 19 13 C20 18 22 18 24 6 Z" fill="#FF3300" stroke="#000" strokeWidth="1.5" />
            <path d="M24 18 C29 24 31 29 29 36 C28 40 21 40 19 35 C17 30 21 25 24 18 Z" fill="#FFCC00" />
          </svg>
        );
      case 'preset:alien':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#000033" />
            <path d="M24 8 C35 8 40 18 37 28 C34 36 28 42 24 42 C20 42 14 36 11 28 C8 18 13 8 24 8 Z" fill="#66FF33" stroke="#000" strokeWidth="2" />
            <ellipse cx="18" cy="24" rx="5" ry="3.2" transform="rotate(20 18 24)" fill="#000" />
            <ellipse cx="30" cy="24" rx="5" ry="3.2" transform="rotate(-20 30 24)" fill="#000" />
            <path d="M20 34 Q24 37 28 34" fill="none" stroke="#000" strokeWidth="1.8" />
          </svg>
        );
      case 'preset:heart':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#FFCCEE" />
            <path d="M24 40 L10 26 C5 20 7 11 14 10 C19 9 22 13 24 16 C26 13 29 9 34 10 C41 11 43 20 38 26 Z" fill="#FF1155" stroke="#000" strokeWidth="2" />
            <ellipse cx="15" cy="17" rx="3" ry="1.8" transform="rotate(-35 15 17)" fill="#FFF" opacity="0.65" />
          </svg>
        );
      case 'preset:skateboard':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#3399CC" />
            <rect x="6" y="21" width="36" height="8" rx="4" fill="#FF6600" stroke="#000" strokeWidth="2" />
            <line x1="12" y1="25" x2="36" y2="25" stroke="#FFD200" strokeWidth="2" />
            <circle cx="14" cy="33" r="4" fill="#333" stroke="#000" strokeWidth="1.5" />
            <circle cx="34" cy="33" r="4" fill="#333" stroke="#000" strokeWidth="1.5" />
            <circle cx="14" cy="33" r="1.5" fill="#EEE" />
            <circle cx="34" cy="33" r="1.5" fill="#EEE" />
          </svg>
        );
      case 'preset:music':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#220044" />
            <path d="M18 34 V14 L36 10 V30" fill="none" stroke="#00FFCC" strokeWidth="3.5" strokeLinejoin="round" />
            <ellipse cx="14.5" cy="35" rx="5.5" ry="4" fill="#FF33AA" stroke="#000" strokeWidth="1.5" />
            <ellipse cx="32.5" cy="31" rx="5.5" ry="4" fill="#FF33AA" stroke="#000" strokeWidth="1.5" />
          </svg>
        );
      case 'preset:yinyang':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#666699" />
            <circle cx="24" cy="24" r="18" fill="#FFF" stroke="#000" strokeWidth="2" />
            <path d="M24 6 A18 18 0 0 1 24 42 A9 9 0 0 1 24 24 A9 9 0 0 0 24 6 Z" fill="#000" />
            <circle cx="24" cy="15" r="3" fill="#000" />
            <circle cx="24" cy="33" r="3" fill="#FFF" />
          </svg>
        );
      case 'preset:cat':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#FFE4B5" />
            <polygon points="10,20 12,8 21,15" fill="#FF9933" stroke="#000" strokeWidth="1.8" />
            <polygon points="38,20 36,8 27,15" fill="#FF9933" stroke="#000" strokeWidth="1.8" />
            <circle cx="24" cy="27" r="14" fill="#FF9933" stroke="#000" strokeWidth="2" />
            <circle cx="19" cy="24" r="2" fill="#000" />
            <circle cx="29" cy="24" r="2" fill="#000" />
            <polygon points="22,28 26,28 24,31" fill="#FF6699" />
            <path d="M20 33 Q24 36 28 33" fill="none" stroke="#000" strokeWidth="1.5" />
          </svg>
        );
      case 'preset:lightning':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#001133" />
            <polygon points="27,5 12,26 23,26 19,43 36,21 25,21" fill="#FFEE00" stroke="#000" strokeWidth="2" strokeLinejoin="round" />
          </svg>
        );
      case 'preset:ghost':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#1A1A2E" />
            <path d="M12 40 V22 C12 13 17 8 24 8 C31 8 36 13 36 22 V40 L31 35 L27 40 L24 35 L21 40 L17 35 Z" fill="#FFFFFF" stroke="#000" strokeWidth="2" />
            <circle cx="19" cy="21" r="2.5" fill="#000" />
            <circle cx="29" cy="21" r="2.5" fill="#000" />
            <ellipse cx="24" cy="28" rx="3" ry="4" fill="#000" />
          </svg>
        );
      case 'preset:globe':
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#000044" />
            <circle cx="24" cy="24" r="17" fill="#1E90FF" stroke="#000" strokeWidth="2" />
            <path d="M14 15 Q20 12 24 18 Q28 14 35 19 Q31 28 24 27 Q16 32 13 24 Z" fill="#32CD32" />
            <ellipse cx="24" cy="24" rx="17" ry="7" fill="none" stroke="#FFF" strokeWidth="1" opacity="0.5" />
            <ellipse cx="24" cy="24" rx="7" ry="17" fill="none" stroke="#FFF" strokeWidth="1" opacity="0.5" />
          </svg>
        );
      case 'preset:running-man':
      default:
        return (
          <svg viewBox="0 0 48 48" width={size} height={size}>
            <rect width="48" height="48" fill="#003399" />
            <circle cx="28" cy="10" r="5" fill="#FFD200" stroke="#000" strokeWidth="2" />
            <path
              d="M23 17 L31 19 L37 14 L40 17 L32 23 L27 22 L25 30 L34 35 L32 39 L23 34 L20 42 L15 40 L20 29 L21 22 L16 24 L11 29 L8 26 L14 20 L23 17 Z"
              fill="#FFD200"
              stroke="#000"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        );
    }
  };

  return (
    <div
      style={{
        width: size,
        height: size,
        border: '1px solid #000',
        overflow: 'hidden',
        flexShrink: 0,
        background: '#fff',
      }}
    >
      {renderSvg()}
    </div>
  );
}
