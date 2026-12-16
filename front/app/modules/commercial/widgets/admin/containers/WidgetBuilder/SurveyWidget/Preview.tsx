import React, { useState } from 'react';

// PROTOTYPE: a hard-coded picture of what the widget service would return for a
// survey widget. The real ideas and projects widgets are rendered by cl2-widgets.

// prototype data
const ANSWERS = [
  { emoji: '😣', label: 'Very poor' },
  { emoji: '🙁', label: 'Poor' },
  { emoji: '😐', label: 'Fair' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '😄', label: 'Excellent' },
];

interface Props {
  width: number;
  height: number;
  siteBgColor: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  font: string | null;
  fontSize: number;
  showHeader: boolean;
  showLogo: boolean;
  headerText: string;
  headerSubText: string;
  showFooter: boolean;
  buttonText: string;
  logoUrl?: string | null;
  question: string;
}

const SurveyWidgetPreview = ({
  width,
  height,
  siteBgColor,
  bgColor,
  textColor,
  accentColor,
  font,
  fontSize,
  showHeader,
  showLogo,
  headerText,
  headerSubText,
  showFooter,
  buttonText,
  logoUrl,
  question,
}: Props) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div
      style={{
        width,
        height,
        background: siteBgColor,
        color: textColor,
        fontFamily: font || 'inherit',
        fontSize,
        display: 'flex',
        flexDirection: 'column',
        border: '1px solid #e0e0e0',
        borderRadius: 3,
        overflow: 'hidden',
      }}
    >
      {showHeader && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 16px',
            background: bgColor,
            borderBottom: '1px solid #e0e0e0',
          }}
        >
          {showLogo && logoUrl && (
            <img src={logoUrl} alt="" style={{ height: 36, maxWidth: 90 }} />
          )}
          <div>
            <div style={{ fontWeight: 700 }}>{headerText}</div>
            <div style={{ fontSize: fontSize - 2, opacity: 0.75 }}>
              {headerSubText}
            </div>
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1,
          background: bgColor,
          padding: '18px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <div
          style={{ fontWeight: 700, fontSize: fontSize + 2, marginBottom: 16 }}
        >
          {question}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          {ANSWERS.map((answer, index) => (
            <button
              key={answer.label}
              type="button"
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
              style={{
                cursor: 'pointer',
                textAlign: 'center',
                flex: 1,
                padding: '8px 2px',
                borderRadius: 6,
                border: 'none',
                background: 'none',
                color: 'inherit',
                font: 'inherit',
                outline:
                  hovered === index ? `2px solid ${accentColor}` : 'none',
              }}
            >
              <div style={{ fontSize: 30, lineHeight: 1.2 }}>
                {answer.emoji}
              </div>
              <div style={{ fontSize: fontSize - 3, opacity: 0.8 }}>
                {answer.label}
              </div>
            </button>
          ))}
        </div>
        <div
          style={{
            marginTop: 16,
            textAlign: 'center',
            fontSize: fontSize - 2,
            color: accentColor,
          }}
        >
          ◷ Takes 2 minutes
        </div>
      </div>

      {showFooter && (
        <div style={{ background: accentColor, padding: '12px 16px' }}>
          <div
            style={{
              color: '#fff',
              fontWeight: 700,
              textAlign: 'center',
              cursor: 'pointer',
            }}
          >
            {buttonText}
          </div>
        </div>
      )}
    </div>
  );
};

export default SurveyWidgetPreview;
