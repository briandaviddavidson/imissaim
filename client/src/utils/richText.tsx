import React from 'react';
import { TextStyle } from '@shared/types';

export const FONT_SIZE_MAP: Record<number, string> = {
  1: '10px',
  2: '12px',
  3: '14px',
  4: '18px',
  5: '22px',
};

export const CLASSIC_FONTS = [
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Comic Sans MS', value: '"Comic Sans MS", "Chalkboard SE", cursive' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", sans-serif' },
  { label: 'Impact', value: 'Impact, Charcoal, sans-serif' },
];

export const CLASSIC_SMILEYS: Array<{ code: string; label: string; kind: string }> = [
  { code: ':-)', label: 'Smile', kind: 'smile' },
  { code: ';-)', label: 'Wink', kind: 'wink' },
  { code: ':-D', label: 'Big Grin', kind: 'grin' },
  { code: ':-P', label: 'Tongue', kind: 'tongue' },
  { code: ':-(', label: 'Sad', kind: 'sad' },
  { code: ':-O', label: 'Surprised', kind: 'surprised' },
  { code: '8-)', label: 'Cool', kind: 'cool' },
  { code: ':-*', label: 'Kiss', kind: 'kiss' },
  { code: ':-/', label: 'Undecided', kind: 'meh' },
  { code: '>:-(', label: 'Angry', kind: 'angry' },
  { code: '<3', label: 'Heart', kind: 'heart' },
  { code: 'O:-)', label: 'Angel', kind: 'angel' },
];

export function AimSmiley({ kind, title }: { kind: string; title?: string }) {
  if (kind === 'heart') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 16 16"
        style={{ display: 'inline-block', verticalAlign: '-2px', margin: '0 1px' }}
        aria-label={title || 'heart'}
      >
        <path
          d="M8 14 L2.5 8.5 C0.8 6.5 1.5 3.2 4.2 2.8 C6 2.5 7.2 4 8 5.2 C8.8 4 10 2.5 11.8 2.8 C14.5 3.2 15.2 6.5 13.5 8.5 Z"
          fill="#FF1144"
          stroke="#000"
          strokeWidth="1"
        />
      </svg>
    );
  }

  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 16 16"
      style={{ display: 'inline-block', verticalAlign: '-3px', margin: '0 1px' }}
      aria-label={title || kind}
    >
      {kind === 'angel' && (
        <ellipse cx="8" cy="2.1" rx="4.5" ry="1.3" fill="none" stroke="#00BFFF" strokeWidth="1.2" />
      )}
      <circle
        cx="8"
        cy={kind === 'angel' ? 9 : 8}
        r={kind === 'angel' ? 5.8 : 6.8}
        fill={kind === 'angry' ? '#FF7744' : '#FFD200'}
        stroke="#000"
        strokeWidth="1"
      />
      {kind === 'cool' ? (
        <>
          <rect x="3.2" y="5.5" width="4.2" height="2.8" rx="0.6" fill="#000" />
          <rect x="8.6" y="5.5" width="4.2" height="2.8" rx="0.6" fill="#000" />
          <line x1="7.4" y1="6.7" x2="8.6" y2="6.7" stroke="#000" strokeWidth="1" />
        </>
      ) : (
        <>
          <circle cx="5.6" cy={kind === 'angel' ? 7.6 : 6.4} r="1" fill="#000" />
          {kind === 'wink' ? (
            <path d="M9.2 6.4 Q10.6 5.4 12 6.4" fill="none" stroke="#000" strokeWidth="1.1" />
          ) : (
            <circle cx="10.4" cy={kind === 'angel' ? 7.6 : 6.4} r="1" fill="#000" />
          )}
        </>
      )}
      {kind === 'angry' && (
        <>
          <line x1="4.2" y1="4.2" x2="7" y2="5.4" stroke="#000" strokeWidth="1.1" />
          <line x1="11.8" y1="4.2" x2="9" y2="5.4" stroke="#000" strokeWidth="1.1" />
        </>
      )}
      {(kind === 'smile' || kind === 'wink' || kind === 'cool' || kind === 'angel') && (
        <path
          d={kind === 'angel' ? 'M5.2 10.6 Q8 12.8 10.8 10.6' : 'M4.8 9.6 Q8 12.6 11.2 9.6'}
          fill="none"
          stroke="#000"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      )}
      {kind === 'grin' && (
        <path d="M4.5 9.2 H11.5 Q11.5 13 8 13 Q4.5 13 4.5 9.2 Z" fill="#FFF" stroke="#000" strokeWidth="0.9" />
      )}
      {kind === 'tongue' && (
        <>
          <path d="M4.8 9.4 Q8 11.4 11.2 9.4" fill="none" stroke="#000" strokeWidth="1.1" />
          <path d="M7 10.3 V13.2 Q8 14.2 9.3 13.2 V10.3 Z" fill="#FF5577" stroke="#000" strokeWidth="0.8" />
        </>
      )}
      {(kind === 'sad' || kind === 'angry') && (
        <path d="M5 11.8 Q8 9.2 11 11.8" fill="none" stroke="#000" strokeWidth="1.1" strokeLinecap="round" />
      )}
      {kind === 'surprised' && <ellipse cx="8" cy="10.8" rx="1.7" ry="2.2" fill="#000" />}
      {kind === 'kiss' && <circle cx="8.2" cy="10.8" r="1.4" fill="#FF2255" stroke="#000" strokeWidth="0.7" />}
      {kind === 'meh' && <line x1="5" y1="11.2" x2="11" y2="9.8" stroke="#000" strokeWidth="1.1" />}
    </svg>
  );
}

const EMOTICON_REGEX =
  /(O:-\)|O:\)|>:-\(|>:\(|:-\)|:\)|;-\)|;\)|:-D|:D|:-P|:P|:-p|:p|:-\(|:\(|:-O|:O|:-o|:o|8-\)|B-\)|:-\*|:-\\|:-\/|<3)/g;

const URL_REGEX = /(https?:\/\/[^\s<]+|www\.[^\s<]+|\bimissaim\.com[^\s<]*)/gi;

function mapEmoticonKind(token: string): string | null {
  switch (token) {
    case 'O:-)':
    case 'O:)':
      return 'angel';
    case '>:-(':
    case '>:(':
      return 'angry';
    case ':-)':
    case ':)':
      return 'smile';
    case ';-)':
    case ';)':
      return 'wink';
    case ':-D':
    case ':D':
      return 'grin';
    case ':-P':
    case ':P':
    case ':-p':
    case ':p':
      return 'tongue';
    case ':-(':
    case ':(':
      return 'sad';
    case ':-O':
    case ':O':
    case ':-o':
    case ':o':
      return 'surprised';
    case '8-)':
    case 'B-)':
      return 'cool';
    case ':-*':
      return 'kiss';
    case ':-/':
    case ':-\\':
      return 'meh';
    case '<3':
      return 'heart';
    default:
      return null;
  }
}

function renderWithEmoticons(text: string, enableEmoticons: boolean, keyPrefix: string): React.ReactNode[] {
  if (!enableEmoticons) return [text];
  const parts = text.split(EMOTICON_REGEX);
  return parts.map((part, idx) => {
    const kind = mapEmoticonKind(part);
    if (kind) {
      return <AimSmiley key={`${keyPrefix}-e-${idx}`} kind={kind} title={part} />;
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

export function renderRichText(
  text: string,
  style: TextStyle,
  enableEmoticons = true
): React.ReactNode {
  const lines = text.split('\n');
  const cssStyle: React.CSSProperties = {
    fontFamily: style.fontFamily,
    fontSize: FONT_SIZE_MAP[style.fontSize] || '14px',
    color: style.color || '#000000',
    backgroundColor: style.bgColor && style.bgColor !== 'transparent' ? style.bgColor : undefined,
    fontWeight: style.bold ? 'bold' : 'normal',
    fontStyle: style.italic ? 'italic' : 'normal',
    textDecoration: style.underline ? 'underline' : 'none',
    padding: style.bgColor && style.bgColor !== 'transparent' ? '0 2px' : undefined,
  };

  return (
    <span style={cssStyle}>
      {lines.map((line, lineIdx) => {
        const segments = line.split(URL_REGEX);
        return (
          <React.Fragment key={lineIdx}>
            {lineIdx > 0 && <br />}
            {segments.map((seg, segIdx) => {
              if (!seg) return null;
              if (URL_REGEX.test(seg)) {
                URL_REGEX.lastIndex = 0;
                const href = /^https?:\/\//i.test(seg) ? seg : `https://${seg}`;
                return (
                  <a
                    key={`${lineIdx}-${segIdx}`}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#0000EE', textDecoration: 'underline' }}
                  >
                    {seg}
                  </a>
                );
              }
              URL_REGEX.lastIndex = 0;
              return (
                <React.Fragment key={`${lineIdx}-${segIdx}`}>
                  {renderWithEmoticons(seg, enableEmoticons, `${lineIdx}-${segIdx}`)}
                </React.Fragment>
              );
            })}
          </React.Fragment>
        );
      })}
    </span>
  );
}
