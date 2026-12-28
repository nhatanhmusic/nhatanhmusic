'use client';

import { useRef } from 'react';
import { GRADE_LABEL, GRADE_ORDER, type ConditionGrade } from '@/lib/types';

/** Sáu dây buông theo lối lên dây chuẩn, từ dây 1 (mảnh nhất) tới dây 6. */
const STRINGS = [
  { note: 'E', hz: 329.63 },
  { note: 'B', hz: 246.94 },
  { note: 'G', hz: 196.0 },
  { note: 'D', hz: 146.83 },
  { note: 'A', hz: 110.0 },
  { note: 'E', hz: 82.41 },
];

/** Tiếng dây gảy tính bằng thuật toán Karplus–Strong, không cần tải file âm thanh nào. */
function pluckBuffer(ctx: AudioContext, hz: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, rate * 3, rate);
  const out = buffer.getChannelData(0);
  const period = Math.round(rate / hz);
  for (let i = 0; i < out.length; i++) {
    out[i] =
      i < period
        ? Math.random() * 2 - 1
        : 0.497 * (out[i - period] + out[Math.max(0, i - period - 1)]);
  }
  return buffer;
}

/** Thang 6 mức tình trạng vẽ thành 6 dây đàn. Chạm vào dây nào thì dây đó rung và kêu. */
export function GradeStrings({ meanings }: { meanings: Partial<Record<ConditionGrade, string>> }) {
  const audio = useRef<AudioContext | null>(null);

  const pluck = (row: HTMLElement, hz: number) => {
    row.classList.remove('is-ringing');
    void row.offsetWidth; // gảy liên tiếp thì chạy lại chuyển động từ đầu
    row.classList.add('is-ringing');
    try {
      audio.current ??= new AudioContext();
      const ctx = audio.current;
      void ctx.resume();
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0.35;
      source.buffer = pluckBuffer(ctx, hz);
      source.connect(gain).connect(ctx.destination);
      source.start();
    } catch {
      // Máy không phát được tiếng thì dây vẫn rung.
    }
  };

  return (
    <ol className="strings">
      {GRADE_ORDER.map((grade, i) => (
        <li key={grade}>
          <button type="button" onClick={(e) => pluck(e.currentTarget, STRINGS[i].hz)}>
            <span className="string-name">{GRADE_LABEL[grade]}</span>
            <span className="string-line" aria-hidden style={{ '--w': `${1.5 + i * 1.1}px` } as React.CSSProperties} />
            <span className="string-note" aria-hidden>
              {STRINGS[i].note}
            </span>
            <span className="string-text">{meanings[grade] ?? ''}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
