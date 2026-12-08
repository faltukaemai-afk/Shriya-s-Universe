import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 38, background: 'radial-gradient(circle at 34% 28%, #172744, #080b1b 68%, #050714)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ width: 122, height: 122, border: '2px solid rgba(174,205,238,.2)', borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <div style={{ position: 'absolute', width: 147, height: 45, border: '2px solid rgba(173,155,245,.65)', borderRadius: '50%', transform: 'rotate(-24deg)', boxShadow: '0 0 14px rgba(157,132,243,.4)' }} />
        <svg width="82" height="82" viewBox="0 0 82 82" style={{ filter: 'drop-shadow(0 0 14px rgba(167,219,255,.8))' }}>
          <path d="M41 4 48.5 33.5 78 41 48.5 48.5 41 78 33.5 48.5 4 41 33.5 33.5Z" fill="#e3dbff" />
          <circle cx="41" cy="41" r="5" fill="#a7efff" />
        </svg>
        <div style={{ position: 'absolute', right: 10, top: 17, width: 8, height: 8, borderRadius: 99, background: '#a7efff', boxShadow: '0 0 13px #a7efff' }} />
      </div>
    </div>,
    { ...size },
  );
}
