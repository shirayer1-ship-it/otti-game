import { createContext, ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSettings } from '../progress/store';
import { Otti } from '../characters/Otti';
import { UI } from '../content/uiLines';

export const STAGE_W = 1600, STAGE_H = 900;

interface StageCtx { scale: number; toStage: (cx: number, cy: number) => { x: number; y: number }; el: HTMLDivElement | null }
const Ctx = createContext<StageCtx>({ scale: 1, toStage: (x, y) => ({ x, y }), el: null });
export const useStage = () => useContext(Ctx);

let stageEl: HTMLDivElement | null = null;
/** Convert a client (screen) point to stage coordinates – usable outside React. */
export function clientToStage(cx: number, cy: number) {
  if (!stageEl) return { x: cx, y: cy };
  const r = stageEl.getBoundingClientRect();
  return { x: ((cx - r.left) / r.width) * STAGE_W, y: ((cy - r.top) / r.height) * STAGE_H };
}
/** Stage → client point (for DOM overlays). */
export function stageToClient(x: number, y: number) {
  if (!stageEl) return { x, y };
  const r = stageEl.getBoundingClientRect();
  return { x: r.left + (x / STAGE_W) * r.width, y: r.top + (y / STAGE_H) * r.height };
}
/** Centre of an element, in stage coordinates. */
export function elementCenter(el: Element | null) {
  if (!el) return { x: STAGE_W / 2, y: STAGE_H / 2 };
  const r = el.getBoundingClientRect();
  return clientToStage(r.left + r.width / 2, r.top + r.height / 2);
}

export function Stage({ children, backdrop }: { children: ReactNode; backdrop?: string }) {
  const [scale, setScale] = useState(1);
  const [portrait, setPortrait] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const settings = useSettings();

  useLayoutEffect(() => {
    const fit = () => {
      const w = window.innerWidth, h = window.innerHeight;
      setScale(Math.min(w / STAGE_W, h / STAGE_H));
      setPortrait(h > w * 1.05 && w < 900);
    };
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    return () => { window.removeEventListener('resize', fit); window.removeEventListener('orientationchange', fit); };
  }, []);
  useEffect(() => { stageEl = ref.current; }, []);

  const toStage = clientToStage;
  return (
    <Ctx.Provider value={{ scale, toStage, el: ref.current }}>
      <div className={'stage-wrap' + (settings.reducedMotion ? ' reduced-motion' : '')}>
        {backdrop && <div className="stage-blur" style={{ backgroundImage: `url(${backdrop})` }} />}
        <div ref={ref} className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
          {children}
        </div>
        {portrait && !dismissed && (
          <div className="rotate-hint" onClick={() => setDismissed(true)} role="dialog" aria-label={UI.rotate}>
            <div style={{ width: 180, height: 200, animation: 'rotPhone 2.4s ease-in-out infinite' }}>
              <Otti size={180} mood="excited" />
            </div>
            <div style={{ fontWeight: 700, fontSize: 30 }}>{UI.rotate}</div>
            <div style={{ opacity: 0.8, fontSize: 20 }}>אפשר גם להמשיך כך – הקישו על המסך</div>
            <style>{`@keyframes rotPhone{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}`}</style>
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
