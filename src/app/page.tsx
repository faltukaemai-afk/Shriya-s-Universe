'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { STAR_MESSAGES, type StarMessage } from '@/data/compliments';
import { FINAL_DESTINATION, JOURNEY_DESTINATIONS } from '@/data/journey';

const UniverseCanvas = dynamic(() => import('@/components/universe/UniverseCanvas'), { ssr: false, loading: () => <div className="loading"><span className="loading-orbit" />Preparing your universe…</div> });

export default function Home() {
  const controls = useRef<OrbitControlsImpl | null>(null);
  const [discoveredStarIds, setDiscoveredStarIds] = useState<string[]>([]);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [collectionLoaded, setCollectionLoaded] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lowPowerMode, setLowPowerMode] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [activeStarMessage, setActiveStarMessage] = useState<StarMessage | null>(null);
  const [journeyIndex, setJourneyIndex] = useState(0);
  const [flightRequest, setFlightRequest] = useState(0);
  const [freeMode, setFreeMode] = useState(true);
  const [guidedStarted, setGuidedStarted] = useState(false);
  const [finaleDismissed, setFinaleDismissed] = useState(false);
  const [animationsPaused, setAnimationsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [arrivedDestinationId, setArrivedDestinationId] = useState<string | null>(null);
  const finaleActive = journeyIndex >= JOURNEY_DESTINATIONS.length;
  const activeDestination = finaleActive ? FINAL_DESTINATION : JOURNEY_DESTINATIONS[journeyIndex];
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('shriyas-universe-discoveries');
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setDiscoveredStarIds(parsed.filter((id): id is string => typeof id === 'string' && STAR_MESSAGES.some((message) => message.id === id)));
      }
      setLowPowerMode(window.localStorage.getItem('shriyas-universe-low-power') === 'true');
    } catch { /* Storage may be unavailable; discoveries still work for this visit. */ }
    setCollectionLoaded(true);
  }, []);
  useEffect(() => {
    if (!collectionLoaded) return;
    try { window.localStorage.setItem('shriyas-universe-discoveries', JSON.stringify(discoveredStarIds)); }
    catch { /* Keep the collection usable when browser storage is disabled. */ }
    try { window.localStorage.setItem('shriyas-universe-low-power', String(lowPowerMode)); }
    catch { /* Graphics preference remains available for this visit. */ }
  }, [collectionLoaded, discoveredStarIds, lowPowerMode]);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(preference.matches);
    if (preference.matches) setAnimationsPaused(true);
  }, []);
  const discoverStar = useCallback((id: string) => {
    const message = STAR_MESSAGES.find((item) => item.id === id);
    if (!message) return;
    setDiscoveredStarIds((current) => current.includes(id) ? current : [...current, id]);
    setActiveStarMessage(message);
  }, []);
  const selectDestination = useCallback((id: string) => {
    const index = JOURNEY_DESTINATIONS.findIndex((destination) => destination.id === id);
    if (index < 0) return;
    setJourneyIndex(index);
    setFinaleDismissed(false);
    setGuidedStarted(true);
    setFreeMode(false);
    setFlightRequest((request) => request + 1);
  }, []);
  const startNextJourney = useCallback(() => {
    setGuidedStarted(true);
    setJourneyIndex((current) => Math.min(current + 1, JOURNEY_DESTINATIONS.length));
    setFinaleDismissed(false);
    setFreeMode(false);
    setArrivedDestinationId(null);
    setFlightRequest((request) => request + 1);
  }, []);
  const previousJourney = useCallback(() => {
    setJourneyIndex((current) => Math.max(current - 1, 0));
    setFinaleDismissed(false);
    setGuidedStarted(true);
    setFreeMode(false);
    setArrivedDestinationId(null);
    setFlightRequest((request) => request + 1);
  }, []);
  const onFlightStart = useCallback(() => setArrivedDestinationId(null), []);
  const onArrive = useCallback((id: string) => setArrivedDestinationId(id), []);
  const startGuidedJourney = useCallback(() => {
    setGuidedStarted(true);
    setJourneyIndex(0);
    setFinaleDismissed(false);
    setArrivedDestinationId(null);
    setFreeMode(false);
    setFlightRequest((request) => request + 1);
  }, []);
  const resumeGuidedJourney = useCallback(() => {
    setGuidedStarted(true);
    setFreeMode(false);
  }, []);
  const zoom = useCallback((factor: number) => {
    const c = controls.current;
    if (!c) return;
    const offset = c.object.position.clone().sub(c.target).multiplyScalar(factor);
    offset.clampLength(1.55, 36);
    c.object.position.copy(c.target).add(offset);
    c.update();
  }, []);
  const reset = useCallback(() => {
    const c = controls.current;
    if (c) {
      c.target.set(0, 0, 0);
      c.object.position.set(0, 2.7, window.matchMedia('(max-width: 700px), (pointer: coarse)').matches ? 19 : 15);
      c.update();
    }
    setFreeMode(true);
    setGuidedStarted(false);
    setJourneyIndex(0);
    setFinaleDismissed(false);
    setArrivedDestinationId(null);
  }, []);
  const exploreFreelyFromFinale = useCallback(() => {
    setActiveStarMessage(null);
    setCollectionOpen(false);
    setFinaleDismissed(true);
    setFreeMode(true);
  }, []);

  return <main className={`universe-shell ${activeStarMessage ? 'universe-shell--message-open' : ''} ${finaleActive && !finaleDismissed && !freeMode ? 'universe-shell--finale' : ''}`}>
    <UniverseCanvas controlsRef={controls} onPlanetSelect={selectDestination} discoveredStarIds={discoveredStarIds} onStarDiscover={discoverStar} journeyIndex={journeyIndex} flightRequest={flightRequest} freeMode={freeMode} onFlightStart={onFlightStart} onArrive={onArrive} animationsPaused={animationsPaused || reducedMotion} reducedMotion={reducedMotion} finaleActive={finaleActive} lowPowerMode={lowPowerMode} onReady={() => setCanvasReady(true)} />
    <div className="vignette" aria-hidden="true" />
    {!canvasReady && <div className="scene-loading" role="status" aria-live="polite"><span className="scene-loading-orbit" /><span>Aligning your stars…</span></div>}
    <header className="topbar">
      <a className="wordmark" href="#home" aria-label="Shriya's Little Universe home"><span className="wordmark-icon">✳</span><span>SHRIYA’S <i>LITTLE UNIVERSE</i></span></a>
      <div className="topbar-tools"><div className="chapter"><span className="chapter-dot" /> {freeMode ? `FREE EXPLORATION · ${discoveredStarIds.length}/${STAR_MESSAGES.length} STAR NOTES` : finaleActive ? 'JOURNEY COMPLETE · 6 / 6' : `JOURNEY · ${journeyIndex + 1} / ${JOURNEY_DESTINATIONS.length}`}</div>
        <button className="collection-trigger" onClick={() => { setSettingsOpen(false); setCollectionOpen((open) => !open); }} aria-expanded={collectionOpen} aria-controls="star-collection" aria-label={`Messages from the Stars, ${discoveredStarIds.length} of ${STAR_MESSAGES.length} found`}>
          <span aria-hidden="true">✧</span><span className="collection-trigger-label">Messages</span><b>{discoveredStarIds.length}/{STAR_MESSAGES.length}</b>
        </button>
        <button className="settings-trigger" onClick={() => { setCollectionOpen(false); setSettingsOpen((open) => !open); }} aria-expanded={settingsOpen} aria-controls="universe-settings" aria-label={settingsOpen ? 'Close settings' : 'Open settings'} title="Settings">⚙</button>
        <button className="reload-trigger" onClick={() => window.location.reload()} aria-label="Reload the universe" title="Reload universe">↻</button>
        <button className="motion-toggle" onClick={() => { if (reducedMotion) setReducedMotion(false); setAnimationsPaused((paused) => !paused); }} aria-pressed={animationsPaused || reducedMotion} aria-label={animationsPaused || reducedMotion ? 'Resume universe animations' : 'Pause universe animations'} title={animationsPaused || reducedMotion ? 'Resume animations' : 'Pause animations'}>{animationsPaused || reducedMotion ? '▶' : 'Ⅱ'}<span>{animationsPaused || reducedMotion ? 'MOTION PAUSED' : 'PAUSE MOTION'}</span></button>
      </div>
    </header>
    {!guidedStarted && !finaleDismissed ? <section className="explore-card" aria-label="Explore the universe">
      <div className="eyebrow"><span /> A LITTLE UNIVERSE, MADE FOR YOU</div>
      <h1 className="landing-title">Welcome to<br /><span>Shriya&apos;s Universe</span></h1>
      <p className="planet-description">A living sky of colour, light and little worlds made just for you.</p>
      <button className="discover-button start-journey-button" onClick={startGuidedJourney}>
        <span className="button-spark">✧</span>Start Your Journey ✨<span className="button-arrow">↗</span>
      </button>
      <p className="free-explore-caption">Or drag to explore freely · scroll to zoom</p>
    </section> : finaleActive && !finaleDismissed && !freeMode ? <>
      <div className={`finale-shade ${arrivedDestinationId === activeDestination.id ? 'finale-shade--settled' : ''}`} aria-hidden="true" />
      {arrivedDestinationId === activeDestination.id ? <section className="finale-card" aria-labelledby="finale-title" aria-live="polite">
        <div className="finale-spark" aria-hidden="true">✧</div>
        <p className="finale-eyebrow">A LITTLE SOMETHING BEFORE YOU GO</p>
        <h1 id="finale-title">For Shriya <span>✨</span></h1>
        <p className="finale-subtitle">One last thing…</p>
        <div className="finale-rule" />
        <div className="finale-copy">
          {activeDestination.message.split('\n\n').map((paragraph, index) => <p key={index} style={{ '--paragraph-index': index } as React.CSSProperties}>{paragraph}</p>)}
        </div>
        <div className="finale-rule finale-rule--lower" />
        <p className="finale-signoff">Keep shining, Shriya.</p>
        <p className="finale-footer">A universe made with a little wonder. ♡</p>
        <div className="finale-actions">
          <button className="finale-action finale-action--primary" onClick={startGuidedJourney}>Begin the journey again <span>↗</span></button>
          <button className="finale-action" onClick={exploreFreelyFromFinale}>Explore freely <span>⤢</span></button>
        </div>
      </section> : <p className="finale-transition" aria-live="polite">A little something before you go<span>…</span></p>}
    </> : !freeMode ? <section className="planet-copy journey-card planet-copy--visible" aria-live="polite">
      <div className="eyebrow"><span /> {activeDestination.kind} <b>{finaleActive ? '✦' : `${journeyIndex + 1}`.padStart(2, '0')}</b></div>
      <h1 className="journey-title">{activeDestination.name}<span className="title-period">.</span></h1>
      <p className="planet-description">{activeDestination.description}</p>
      {arrivedDestinationId === activeDestination.id ? <p className="journey-message">{activeDestination.message}</p> : <p className="travel-status">Following a quiet path through the stars<span>…</span></p>}
      <div className="journey-progress" aria-label={finaleActive ? 'Journey complete: all six discoveries' : `Discovery ${journeyIndex + 1} of ${JOURNEY_DESTINATIONS.length}`}>
        {JOURNEY_DESTINATIONS.map((destination, index) => <i key={destination.id} className={index <= Math.min(journeyIndex, JOURNEY_DESTINATIONS.length - 1) ? 'is-lit' : ''} />)}
      </div>
      <div className="journey-actions">
        <div className="journey-step-actions">
          {journeyIndex > 0 && <button className="previous-button" onClick={previousJourney}><span>←</span> Previous</button>}
          {arrivedDestinationId === activeDestination.id && !freeMode && !finaleActive && <button className="discover-button" onClick={startNextJourney}>
            <span className="button-spark">✧</span>{journeyIndex === JOURNEY_DESTINATIONS.length - 1 ? 'See your final message' : 'Continue exploring'}<span className="button-arrow">↗</span>
          </button>}
        </div>
        <button className="free-mode-button" onClick={() => freeMode ? resumeGuidedJourney() : setFreeMode(true)}>
          {freeMode ? 'Resume guided journey' : 'Explore freely'} <span>{freeMode ? '↗' : '⤢'}</span>
        </button>
      </div>
    </section> : null}
    {activeStarMessage && <aside className="star-message" aria-live="polite">
      <div className="star-message-heading"><span>✧ &nbsp; MESSAGE FROM THE STARS</span><button onClick={() => { setActiveStarMessage(null); setFreeMode(true); }} aria-label="Close message and return to free exploration">×</button></div>
      <p>{activeStarMessage.message}</p>
      <div className="star-message-caption">CONSTELLATION NODE {activeStarMessage.letter} · {discoveredStarIds.length} OF {STAR_MESSAGES.length} DISCOVERED</div>
    </aside>}
    {collectionOpen && <aside id="star-collection" className="star-collection" aria-label="Messages from the Stars">
      <div className="collection-heading">
        <div><span className="collection-kicker">YOUR LITTLE ARCHIVE</span><h2>Messages from the Stars</h2></div>
        <button onClick={() => setCollectionOpen(false)} aria-label="Close message collection">×</button>
      </div>
      <div className="collection-progress"><span>{discoveredStarIds.length} of {STAR_MESSAGES.length} found</span><div role="progressbar" aria-valuemin={0} aria-valuemax={STAR_MESSAGES.length} aria-valuenow={discoveredStarIds.length} aria-label={`${discoveredStarIds.length} of ${STAR_MESSAGES.length} star messages discovered`}><i style={{ width: `${discoveredStarIds.length / STAR_MESSAGES.length * 100}%` }} /></div></div>
      <div className="collection-list">
        {STAR_MESSAGES.map((message, index) => {
          const found = discoveredStarIds.includes(message.id);
          return <button className={`collection-entry ${found ? 'collection-entry--found' : 'collection-entry--hidden'}`} key={message.id} style={{ '--entry-index': index } as React.CSSProperties} disabled={!found} onClick={() => { setActiveStarMessage(message); setCollectionOpen(false); }}>
            <span className="collection-entry-icon" aria-hidden="true">{found ? '✦' : '✧'}</span>
            <span className="collection-entry-copy"><b>{found ? `Star ${message.letter}` : 'Undiscovered star'}</b><span>{found ? message.message : 'A little surprise is still waiting out there.'}</span></span>
            <span className="collection-entry-mark" aria-hidden="true">{found ? '↗' : '•••'}</span>
          </button>;
        })}
      </div>
    </aside>}
    {settingsOpen && <aside id="universe-settings" className="universe-settings" aria-label="Universe settings">
      <div className="settings-heading"><div><span className="collection-kicker">MAKE IT YOURS</span><h2>Settings</h2></div><button onClick={() => setSettingsOpen(false)} aria-label="Close settings">×</button></div>
      <label className="settings-row"><span><b>Low-power graphics</b><small>Fewer stars and lighter rendering for slower devices.</small></span><input type="checkbox" checked={lowPowerMode} onChange={(event) => setLowPowerMode(event.target.checked)} /></label>
      <label className="settings-row"><span><b>Pause universe motion</b><small>Keep the scene still while you explore.</small></span><input type="checkbox" checked={animationsPaused || reducedMotion} onChange={(event) => { setReducedMotion(false); setAnimationsPaused(event.target.checked); }} /></label>
      {reducedMotion && <p className="settings-note">Reduced motion is enabled by your device preference.</p>}
    </aside>}
    <div className="orbit-hint"><span className="mouse-icon"><i /></span><span>{freeMode ? <>DRAG TO EXPLORE <b>·</b> TAP A GLOWING STAR <b>·</b> SCROLL TO ZOOM</> : finaleActive && arrivedDestinationId === activeDestination.id ? <>SIX DISCOVERIES FOUND <b>·</b> ONE UNIVERSE MADE FOR YOU</> : arrivedDestinationId === activeDestination.id ? <>CHOOSE A DESTINATION <b>·</b> OR EXPLORE FREELY</> : <>CAMERA IN FLIGHT <b>·</b> YOUR UNIVERSE CONTINUES AROUND YOU</>}</span></div>
    <nav className="camera-controls" aria-label="Camera controls">
      <button onClick={() => zoom(0.82)} aria-label="Zoom in" title="Zoom in">+</button>
      <span />
      <button onClick={() => zoom(1.22)} aria-label="Zoom out" title="Zoom out">−</button>
      <span />
      <button onClick={reset} aria-label="Reset camera" title="Reset view" className="reset-control">⌾</button>
    </nav>
    <footer className="bottom-note"><span>✦</span> A UNIVERSE OF HER OWN <i>—</i> <span className="footer-soft">MADE WITH A LITTLE WONDER</span></footer>
  </main>;
}
