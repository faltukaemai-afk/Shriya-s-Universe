import { ImageResponse } from 'next/og';

export const alt = "Shriya's Little Universe — a tiny universe of stars and wonder";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const stars = [
  [5, 12, 2], [12, 24, 1], [18, 8, 1], [27, 16, 2], [35, 7, 1], [43, 21, 1],
  [51, 10, 2], [59, 28, 1], [65, 8, 1], [74, 18, 1], [82, 8, 2], [94, 14, 1],
  [7, 54, 1], [20, 68, 1], [33, 82, 2], [50, 91, 1], [61, 77, 1], [78, 88, 2],
  [91, 71, 1], [96, 53, 1], [6, 84, 2], [45, 54, 1], [57, 45, 2], [88, 37, 1],
];

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{
      width: '100%', height: '100%', display: 'flex', position: 'relative', overflow: 'hidden',
      alignItems: 'center', padding: '72px 78px', color: '#f8f5ff',
      background: 'radial-gradient(ellipse at 76% 49%, rgba(43,80,133,.34) 0%, transparent 39%), radial-gradient(ellipse at 57% 87%, rgba(106,54,122,.2) 0%, transparent 40%), linear-gradient(120deg, #050713 0%, #091021 56%, #080a19 100%)',
      fontFamily: 'Arial, sans-serif',
    }}>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', background: 'radial-gradient(ellipse at 50% 50%, transparent 35%, rgba(1,3,11,.24) 100%)' }} />
      {stars.map(([x, y, r], i) => <div key={i} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 2, borderRadius: 99, background: i % 5 === 0 ? '#f1d9aa' : '#ccefff', boxShadow: `0 0 ${r * 5}px ${i % 5 === 0 ? '#f1d9aa' : '#89cfff'}`, opacity: .78 }} />)}
      <div style={{ position: 'absolute', right: 116, top: 111, width: 390, height: 390, borderRadius: 999, display: 'flex', background: 'radial-gradient(circle at 32% 28%, #9388d0 0%, #66598f 24%, #34365f 54%, #171c37 78%, #10152a 100%)', boxShadow: 'inset -32px -20px 70px rgba(1,4,20,.72), inset 12px 8px 36px rgba(203,193,255,.28), 0 0 56px rgba(100,173,255,.2)' }} />
      <div style={{ position: 'absolute', right: 65, top: 232, width: 480, height: 148, border: '3px solid rgba(192,157,255,.78)', borderRadius: '50%', transform: 'rotate(-18deg)', display: 'flex', boxShadow: '0 0 16px rgba(174,140,255,.5), inset 0 0 15px rgba(118,207,255,.24)' }} />
      <div style={{ position: 'absolute', right: 104, top: 262, width: 407, height: 91, border: '2px solid rgba(143,226,255,.68)', borderRadius: '50%', transform: 'rotate(-18deg)', display: 'flex', boxShadow: '0 0 13px rgba(111,212,255,.48)' }} />
      <div style={{ position: 'absolute', right: 275, top: 249, width: 11, height: 11, borderRadius: 99, background: '#f6dfb1', boxShadow: '0 0 22px 8px rgba(238,195,140,.6)' }} />
      <div style={{ position: 'relative', width: 610, display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#b3eaff', fontSize: 16, letterSpacing: 5, textTransform: 'uppercase' }}>
          <span style={{ width: 7, height: 7, borderRadius: 99, background: '#9eeaff', boxShadow: '0 0 13px #72dbff' }} /> A tiny universe, made for you
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 26, fontSize: 65, lineHeight: 1.08, fontWeight: 600, letterSpacing: -2.7, textShadow: '0 4px 32px rgba(177,154,255,.25)' }}>
          <span>Shriya's Little</span>
          <span style={{ color: '#d8c5ff' }}>Universe<span style={{ color: '#a6eaff' }}>.</span></span>
        </div>
        <div style={{ marginTop: 26, color: '#c6c9db', fontSize: 21, letterSpacing: .2, display: 'flex' }}>
          A little wonder among the stars
        </div>
        <div style={{ width: 92, height: 2, marginTop: 32, background: 'linear-gradient(90deg, #a9eaff, #d5b5ff, transparent)' }} />
      </div>
      <div style={{ position: 'absolute', left: 78, bottom: 41, color: 'rgba(196,194,219,.55)', fontSize: 12, letterSpacing: 3, display: 'flex' }}>EXPLORE THE COSMOS · FOLLOW THE STARS</div>
    </div>,
    { ...size },
  );
}
