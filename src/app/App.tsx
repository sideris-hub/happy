import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import flowerSvg from './flower-frame.svg?raw';
import { buildFlowerTimeline } from './flowerTimeline';

interface Stanza {
  lines: string[];
  isTitle?: boolean;
  isSpecial?: boolean;
  isClosing?: boolean;
}

const stanzas: Stanza[] = [
  {
    lines: ['for you,', 'wherever you are'],
    isTitle: true,
  },
  {
    lines: [
      'some people arrive quietly',
      'like the first light of morning',
      'before you even realise',
      'the night has passed',
    ],
  },
  {
    lines: [
      'you carry a kind of softness',
      'that does not ask permission',
      'it just settles',
      'into every conversation',
    ],
  },
  {
    lines: [
      'there is a rare thing',
      'in people who are both',
      'gentle and unafraid',
      'you are that thing',
    ],
  },
  {
    lines: ['happy birthday'],
    isSpecial: true,
  },
  {
    lines: [
      'may every year ahead',
      'be full of the kind of moments',
      'that feel like coming home',
    ],
    isClosing: true,
  },
];

const POEM_AT_S = 14.5;
const FRAME = 'min(100vw, 100dvh)';

export default function App() {
  const [textVisible, setTextVisible] = useState(false);
  const [instant, setInstant] = useState(false);
  const timeline = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      try {
        timeline.current = buildFlowerTimeline().call(() => setTextVisible(true), [], POEM_AT_S);
      } catch (err) {
        console.error(err);
        setInstant(true);
        setTextVisible(true);
        return;
      }
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setInstant(true);
        timeline.current.progress(1);
        setTextVisible(true);
      }
    });
    return () => ctx.revert();
  }, []);

  const skip = () => {
    setInstant(true);
    timeline.current?.progress(1);
    setTextVisible(true);
  };

  const replay = () => {
    setInstant(false);
    setTextVisible(false);
    timeline.current?.restart();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: '#131b21',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: flowerSvg }} />

      <div
        className="poem"
        style={{
          position: 'relative',
          zIndex: 10,
          textAlign: 'center',
          padding: '0.5em 1em',
          opacity: textVisible ? 1 : 0,
          transition: 'opacity 1.4s ease',
          fontSize: `clamp(12px, ${FRAME} * 0.017, 20px)`,
          width: `max(200px, ${FRAME} * 0.5)`,
          maxHeight: '90dvh',
          overflowY: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        {stanzas.map((stanza, i) => (
          <StanzaBlock key={i} stanza={stanza} index={i} parentVisible={textVisible} instant={instant} />
        ))}
      </div>

      <button
        type="button"
        onClick={textVisible ? replay : skip}
        style={{
          position: 'absolute',
          right: '1rem',
          bottom: '1rem',
          zIndex: 20,
          padding: '0.5rem 0.9rem',
          background: 'transparent',
          border: '1px solid rgba(255,255,255,0.18)',
          borderRadius: '999px',
          color: 'rgba(245,245,245,0.7)',
          fontFamily: "'Special Elite', monospace",
          fontSize: '0.75rem',
          letterSpacing: '0.06em',
          cursor: 'pointer',
        }}
      >
        {textVisible ? 'replay' : 'skip'}
      </button>
    </div>
  );
}

function StanzaBlock({
  stanza,
  index,
  parentVisible,
  instant,
}: {
  stanza: Stanza;
  index: number;
  parentVisible: boolean;
  instant: boolean;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!parentVisible) {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => setVisible(true), instant ? 0 : index * 500);
    return () => clearTimeout(t);
  }, [parentVisible, index, instant]);

  const base: React.CSSProperties = {
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0)' : 'translateY(20px)',
    transition: 'opacity 1s ease, transform 1s ease',
    marginBottom: stanza.isClosing ? 0 : '0.8em',
  };

  if (stanza.isClosing) {
    return (
      <div style={base}>
        <div
          style={{
            display: 'inline-block',
            background: 'rgba(19, 27, 33, 0.55)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: '1rem',
            padding: '0.9em 1.6em',
          }}
        >
          {stanza.lines.map((line, i) => (
            <p
              key={i}
              style={{
                fontFamily: "'Special Elite', monospace",
                color: 'rgba(245,245,245,0.85)',
                fontSize: 'max(0.62em, 11px)',
                lineHeight: '1.9',
                letterSpacing: '0.06em',
                margin: 0,
                textTransform: 'lowercase',
              }}
            >
              {line}
            </p>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={base}>
      {stanza.lines.map((line, i) => (
        <p
          key={i}
          style={{
            fontFamily: "'Great Vibes', cursive",
            color: stanza.isSpecial ? '#ffe0ec' : '#ffd6e0',
            fontSize: stanza.isTitle ? '2em' : stanza.isSpecial ? '1.8em' : '1em',
            fontWeight: 400,
            lineHeight: stanza.isTitle ? 1.25 : 1.6,
            letterSpacing: '0.01em',
            margin: 0,
            marginBottom: '0.15em',
            textShadow:
              '0 0 18px rgba(0,0,0,0.9), 0 0 8px rgba(0,0,0,0.7), 0 0 30px rgba(255,214,224,0.25)',
          }}
        >
          {line}
        </p>
      ))}
    </div>
  );
}
