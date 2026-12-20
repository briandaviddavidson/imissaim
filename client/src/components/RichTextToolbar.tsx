import React, { useState } from 'react';
import { TextStyle } from '@shared/types';
import { AimSmiley, CLASSIC_FONTS, CLASSIC_SMILEYS } from '../utils/richText';

const TEXT_COLORS = [
  '#000000',
  '#000080',
  '#0000FF',
  '#008080',
  '#008000',
  '#800080',
  '#CC0066',
  '#FF0000',
  '#CC5500',
  '#555555',
];

const BG_COLORS = [
  'transparent',
  '#FFFF99',
  '#CCFFCC',
  '#CCEEFF',
  '#FFCCEE',
  '#FFE0B2',
  '#E6CCFF',
  '#000000',
];

interface RichTextToolbarProps {
  style: TextStyle;
  onChange: (next: TextStyle) => void;
  onInsertText?: (snippet: string) => void;
}

export function RichTextToolbar({ style, onChange, onInsertText }: RichTextToolbarProps) {
  const [openPopup, setOpenPopup] = useState<'color' | 'bg' | 'smiley' | null>(null);

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL to insert (e.g., https://imissaim.com):', 'https://');
    if (url && url.trim() && url.trim() !== 'https://') {
      onInsertText?.(url.trim());
    }
  };

  return (
    <div className="aim-format-bar" style={{ position: 'relative' }}>
      {/* Text Color */}
      <button
        type="button"
        className={`aim-fmt-btn ${openPopup === 'color' ? 'active' : ''}`}
        title="Text Color"
        onClick={() => setOpenPopup(openPopup === 'color' ? null : 'color')}
      >
        <span style={{ fontWeight: 'bold', borderBottom: `3px solid ${style.color}`, lineHeight: 1 }}>
          A
        </span>
      </button>

      {/* Background Highlight Color */}
      <button
        type="button"
        className={`aim-fmt-btn ${openPopup === 'bg' ? 'active' : ''}`}
        title="Background Color"
        onClick={() => setOpenPopup(openPopup === 'bg' ? null : 'bg')}
      >
        <span
          style={{
            fontWeight: 'bold',
            padding: '0 2px',
            background: style.bgColor === 'transparent' ? '#FFFF99' : style.bgColor,
            color: style.bgColor === '#000000' ? '#FFF' : '#000',
            border: '1px solid #808080',
            lineHeight: 1.1,
          }}
        >
          A
        </span>
      </button>

      <div className="aim-fmt-sep" />

      {/* Font Size Smaller / Reset / Larger */}
      <button
        type="button"
        className="aim-fmt-btn"
        title="Smaller Font"
        onClick={() => onChange({ ...style, fontSize: Math.max(1, style.fontSize - 1) })}
      >
        <span style={{ fontSize: 9 }}>A</span>
      </button>
      <button
        type="button"
        className="aim-fmt-btn"
        title="Normal Font"
        onClick={() => onChange({ ...style, fontSize: 3 })}
      >
        <span style={{ fontSize: 11 }}>A</span>
      </button>
      <button
        type="button"
        className="aim-fmt-btn"
        title="Larger Font"
        onClick={() => onChange({ ...style, fontSize: Math.min(5, style.fontSize + 1) })}
      >
        <span style={{ fontSize: 13, fontWeight: 'bold' }}>A</span>
      </button>

      <div className="aim-fmt-sep" />

      {/* Bold / Italic / Underline */}
      <button
        type="button"
        className={`aim-fmt-btn ${style.bold ? 'active' : ''}`}
        title="Bold"
        onClick={() => onChange({ ...style, bold: !style.bold })}
      >
        <b>B</b>
      </button>
      <button
        type="button"
        className={`aim-fmt-btn ${style.italic ? 'active' : ''}`}
        title="Italic"
        onClick={() => onChange({ ...style, italic: !style.italic })}
      >
        <i>I</i>
      </button>
      <button
        type="button"
        className={`aim-fmt-btn ${style.underline ? 'active' : ''}`}
        title="Underline"
        onClick={() => onChange({ ...style, underline: !style.underline })}
      >
        <u>U</u>
      </button>

      <div className="aim-fmt-sep" />

      {/* Font Family */}
      <select
        className="win98-select"
        style={{ height: 20, padding: '0 2px', fontSize: 10, maxWidth: 112 }}
        value={style.fontFamily}
        title="Font"
        onChange={(e) => onChange({ ...style, fontFamily: e.target.value })}
      >
        {CLASSIC_FONTS.map((f) => (
          <option key={f.label} value={f.value}>
            {f.label}
          </option>
        ))}
      </select>

      {onInsertText && (
        <>
          <div className="aim-fmt-sep" />
          <button
            type="button"
            className="aim-fmt-btn"
            title="Insert Hyperlink"
            onClick={handleInsertLink}
            style={{ color: '#0000CC', textDecoration: 'underline', fontSize: 10 }}
          >
            link
          </button>

          <button
            type="button"
            className={`aim-fmt-btn ${openPopup === 'smiley' ? 'active' : ''}`}
            title="Insert Smiley"
            onClick={() => setOpenPopup(openPopup === 'smiley' ? null : 'smiley')}
          >
            <AimSmiley kind="smile" />
          </button>
        </>
      )}

      {/* Color Popups */}
      {openPopup === 'color' && (
        <div
          className="win-outset"
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 2,
            padding: 4,
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 18px)',
            gap: 3,
            zIndex: 50,
          }}
        >
          {TEXT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                onChange({ ...style, color: c });
                setOpenPopup(null);
              }}
              style={{
                width: 18,
                height: 18,
                background: c,
                border: style.color === c ? '2px solid #FFF' : '1px solid #000',
                cursor: 'pointer',
                padding: 0,
              }}
              title={c}
            />
          ))}
        </div>
      )}

      {openPopup === 'bg' && (
        <div
          className="win-outset"
          style={{
            position: 'absolute',
            bottom: '100%',
            left: 24,
            padding: 4,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 20px)',
            gap: 3,
            zIndex: 50,
          }}
        >
          {BG_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                onChange({ ...style, bgColor: c });
                setOpenPopup(null);
              }}
              style={{
                width: 20,
                height: 18,
                background: c === 'transparent' ? '#FFFFFF' : c,
                border: '1px solid #000',
                cursor: 'pointer',
                padding: 0,
                fontSize: 9,
              }}
              title={c === 'transparent' ? 'None' : c}
            >
              {c === 'transparent' ? '×' : ''}
            </button>
          ))}
        </div>
      )}

      {openPopup === 'smiley' && (
        <div
          className="win-outset"
          style={{
            position: 'absolute',
            bottom: '100%',
            right: 4,
            padding: 5,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 3,
            zIndex: 50,
            width: 180,
          }}
        >
          {CLASSIC_SMILEYS.map((s) => (
            <button
              key={s.code}
              type="button"
              className="win98-btn"
              style={{ padding: '2px 4px', minHeight: 22 }}
              title={`${s.label} (${s.code})`}
              onClick={() => {
                onInsertText?.(` ${s.code} `);
                setOpenPopup(null);
              }}
            >
              <AimSmiley kind={s.kind} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
