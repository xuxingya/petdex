'use client';

import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import { ArrowLeft, Heart, PawPrint, Radar, Star } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  CAPTURE_FANFARE, CAPTURE_HIT, CAPTURE_WOBBLES, playCaptureSequence, playHighFive, playReadyChime, playWarmupPress, unlockAudio,
} from '@/lib/sfx';
import { Photo, SoundToggle, type VoiceOptions } from './PetVisuals';

type EncounterKind = 'scanning' | 'unlock_silhouette' | 'new' | 'existing';
type StagePhase = 'ready' | 'throwing' | 'wobbling' | 'revealed';
type Point = { x: number; y: number };
type Flight = { from: Point; to: Point };
type Gesture = { id: number; start: Point; warmup: boolean; maxTravel: number };

const spring = { type: 'spring', stiffness: 440, damping: 24 } as const;
const wobbleLength = CAPTURE_FANFARE - CAPTURE_HIT;
const wobbleFrames = [
  { time: 0, angle: 0, scale: 1 },
  ...CAPTURE_WOBBLES.flatMap((beat, index) => {
    const start = beat - CAPTURE_HIT;
    const angle = [23, 17, 12][index];
    const length = [0.29, 0.24, 0.19][index];
    return [
      { time: start, angle: 0, scale: 1 },
      { time: start + length * 0.26, angle: -angle, scale: 1.13 },
      { time: start + length * 0.62, angle, scale: 0.94 },
      { time: start + length, angle: 0, scale: 1 },
    ];
  }),
  { time: wobbleLength, angle: 0, scale: 1 },
];

export function EncounterHud({ title, line, voice, onBack, tone = 'normal' }: {
  title: string; line?: string; voice: VoiceOptions; onBack: () => void; tone?: 'normal' | 'ready' | 'urgent';
}) {
  return (
    <header className={`encounter-hud hud-${tone}`}>
      <button className="icon-button hud-back" type="button" onClick={onBack} aria-label="返回收集册">
        <ArrowLeft size={20} />
      </button>
      <div className="hud-banner" role="status">
        <Radar size={19} aria-hidden="true" />
        <div><strong>{title}</strong>{line && <small>{line}</small>}</div>
      </div>
      <SoundToggle {...voice} />
    </header>
  );
}

function ScanStatus({ processing, communityName, count }: { processing: boolean; communityName: string; count: number }) {
  const [line, setLine] = useState(0);
  const lines = [
    '正在提取毛色、耳型与面部斑纹…',
    `正在比对${communityName} ${count} 只毛孩档案…`,
    '正在生成专属图鉴性格与必杀技…',
  ];
  useEffect(() => {
    if (processing) return;
    const timer = window.setInterval(() => setLine((index) => (index + 1) % 3), 1900);
    return () => window.clearInterval(timer);
  }, [processing]);
  return <p className="encounter-hint" role="status">{processing ? '正在处理本次照片…' : lines[line]}</p>;
}

function PawOrb() {
  return <span className="paw-orb"><span className="paw-emblem"><PawPrint size={24} strokeWidth={2.35} /></span></span>;
}

function arcPoint(from: Point, to: Point, fraction: number) {
  const arc = 4 * fraction * (1 - fraction);
  return {
    x: from.x + (to.x - from.x) * fraction + 53 * arc,
    y: from.y + (to.y - from.y) * fraction - 44 * arc,
  };
}

function PreviewDot({ fraction, dragX, dragY, targetX, targetY }: {
  fraction: number; dragX: MotionValue<number>; dragY: MotionValue<number>;
  targetX: MotionValue<number>; targetY: MotionValue<number>;
}) {
  const x = useTransform(() => arcPoint({ x: dragX.get(), y: 0 }, { x: targetX.get(), y: 0 }, fraction).x);
  const y = useTransform(() => arcPoint({ x: 0, y: dragY.get() }, { x: 0, y: targetY.get() }, fraction).y);
  return <motion.span className="preview-dot" style={{ x, y, opacity: 1 - fraction * 0.6 }} />;
}

function Impact({ reunion, reducedMotion }: { reunion: boolean; reducedMotion: boolean }) {
  return <>
    <strong className="impact-callout" role="status">{reunion ? '再次相遇！' : '超级投缘！'}</strong>
    {reunion && <span className="reunion-paws" aria-hidden="true"><PawPrint /><PawPrint /></span>}
    {!reducedMotion && <span className="impact-particles" aria-hidden="true">
      {Array.from({ length: 10 }, (_, index) => {
        const Icon = [Heart, PawPrint, Star][index % 3];
        const angle = (index / 10) * Math.PI * 2;
        const radius = 64 + (index % 3) * 15;
        return <motion.span key={index} initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
          animate={{
            x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, scale: [0.4, 1, 0.8],
            opacity: [0, 1, 0], rotate: index % 2 === 0 ? 28 : -28,
          }} transition={{ duration: 0.51, times: [0, 0.24, 1], ease: 'easeOut' }}>
          <Icon size={index % 2 === 0 ? 18 : 14} fill="currentColor" />
        </motion.span>;
      })}
    </span>}
  </>;
}

export function EncounterStage({ kind, image, communityName, count, voice, onBack, onComplete }: {
  kind: EncounterKind; image?: string; communityName: string; count: number;
  voice: VoiceOptions; onBack: () => void; onComplete: () => void;
}) {
  const scanning = kind === 'scanning';
  const reunion = kind === 'existing';
  const reducedMotion = useReducedMotion() === true;
  const [phase, setPhase] = useState<StagePhase>('ready');
  const [holding, setHolding] = useState(false);
  const [flight, setFlight] = useState<Flight | null>(null);
  const timers = useRef<number[]>([]);
  const thrownRef = useRef(false);
  const gesture = useRef<Gesture | null>(null);
  const pad = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const squeeze = useMotionValue(1);
  const preview = useMotionValue(0);
  const squeezeX = useTransform(squeeze, [0.81, 1], [1.1, 1]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    dragX.stop();
    dragY.stop();
    squeeze.stop();
  }, [dragX, dragY, squeeze]);

  useEffect(() => {
    if (!scanning && gesture.current?.warmup) {
      gesture.current.warmup = false;
      if (!reunion) measureTarget();
      playReadyChime(voice.muted);
      navigator.vibrate?.(18);
    }
  }, [scanning, reunion, voice.muted]);

  function measureTarget() {
    const origin = pad.current!.getBoundingClientRect();
    const destination = target.current!.getBoundingClientRect();
    const offset = { x: destination.x - origin.x - origin.width / 2, y: destination.y - origin.y - origin.height / 2 };
    targetX.set(offset.x);
    targetY.set(offset.y);
    return offset;
  }

  function resetGrip() {
    gesture.current = null;
    setHolding(false);
    preview.set(0);
    animate(dragX, 0, spring);
    animate(dragY, 0, spring);
    animate(squeeze, 1, spring);
  }

  function launch() {
    if (scanning || thrownRef.current) return;
    thrownRef.current = true;
    setHolding(false);
    unlockAudio();
    if (reunion) playHighFive(voice.muted);
    else playCaptureSequence(voice.muted);
    preview.set(0);
    gesture.current = null;
    if (reunion) {
      setPhase('wobbling');
    } else {
      setFlight({ from: { x: dragX.get(), y: dragY.get() }, to: measureTarget() });
      setPhase('throwing');
      timers.current.push(window.setTimeout(() => {
        setPhase('wobbling');
        navigator.vibrate?.(25);
      }, CAPTURE_HIT * 1000));
    }
    timers.current.push(window.setTimeout(() => {
      setPhase('revealed');
      onComplete();
    }, reunion ? 600 : (CAPTURE_FANFARE + 0.45) * 1000));
  }

  function press(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || thrownRef.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, warmup: scanning, maxTravel: 0 };
    setHolding(true);
    unlockAudio();
    if (scanning) {
      playWarmupPress(voice.muted);
      navigator.vibrate?.(12);
    } else if (!reunion) {
      measureTarget();
    }
    dragX.stop();
    dragY.stop();
    animate(squeeze, 0.81, { type: 'spring', stiffness: 550, damping: 28 });
  }

  function track(event: PointerEvent<HTMLButtonElement>, grip: Gesture) {
    const x = event.clientX - grip.start.x;
    const y = event.clientY - grip.start.y;
    grip.maxTravel = Math.max(grip.maxTravel, Math.hypot(x, y));
    if (!grip.warmup && !reducedMotion) {
      dragX.set(Math.max(-120, Math.min(120, x)));
      dragY.set(Math.max(-155, Math.min(18, y)));
      if (!reunion) preview.set(y < -12 ? 1 : 0);
    }
    return y;
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const grip = gesture.current;
    if (!grip || grip.id !== event.pointerId) return;
    const rise = -track(event, grip);
    if (!grip.warmup && (rise >= 36 || grip.maxTravel < 12)) launch();
    else {
      if (grip.warmup) unlockAudio();
      resetGrip();
    }
  }

  const title = scanning ? '雷达扫描中… 准备碰爪'
    : reunion ? '老熟人重逢！与 TA 碰个爪'
      : kind === 'unlock_silhouette' ? '发现待相遇毛孩！' : '发现街角毛孩！';
  const hint = scanning
    ? holding ? '蓄力预热中… 识别就绪后即可抛出' : '按住碰爪球蓄力预热'
    : holding ? (reunion ? '松手或上滑与 TA 碰爪！' : '已蓄满！上滑或松手抛出！')
      : reunion ? '↑ 上滑碰爪 · 或轻点' : '↑ 上滑抛投 · 或轻点';
  const frames = flight && Array.from({ length: 9 }, (_, index) => arcPoint(flight.from, flight.to, index / 8));

  return (
    <section className={`encounter-stage stage-${scanning ? 'scanning' : phase}${reunion ? ' reunion' : ''}`}>
      {image && <Photo src={image} alt="" className="arena-backdrop" />}
      <div className="arena-vignette" />
      <div className="arena-view">
        {image && <Photo src={image} alt="本次相遇的完整照片" className="arena-photo" />}
        <div className="arena-reticle" aria-hidden="true">
          <i className="corner tl" /><i className="corner tr" /><i className="corner bl" /><i className="corner br" />
          {scanning && <><span className="radar-rings" /><span className="laser" /></>}
        </div>
      </div>
      <EncounterHud title={title} line={scanning || reunion ? undefined : phase === 'ready' ? '上滑丢出碰爪球' : '碰爪结缘中…'}
        tone={scanning ? 'normal' : 'ready'} voice={voice} onBack={() => {
          timers.current.forEach((timer) => window.clearTimeout(timer));
          onBack();
        }} />
      <div ref={target} className="arena-target">
        {!scanning && !reunion && <span className="target-ring" aria-hidden="true" />}
        {!scanning && !reunion && phase === 'ready' && <span className="target-label">亲近光环</span>}
        {phase === 'wobbling' && <>
          {!reunion && <span className="arena-sunburst" aria-hidden="true"
            style={{ animationDelay: `${wobbleLength}s` }} />}
          {!reunion && <motion.div className="impact-orb" aria-hidden="true" initial={{ rotate: 0, scale: 1 }}
            animate={reducedMotion ? undefined : {
              rotate: wobbleFrames.map((frame) => frame.angle), scale: wobbleFrames.map((frame) => frame.scale),
            }} transition={{ duration: wobbleLength, times: wobbleFrames.map((frame) => frame.time / wobbleLength), ease: 'easeInOut' }}>
            <PawOrb />
          </motion.div>}
          <Impact reunion={reunion} reducedMotion={reducedMotion} />
        </>}
      </div>
      {scanning && <ScanStatus processing={!image} communityName={communityName} count={count} />}
      <div ref={pad} className="paw-pad">
        {phase === 'ready' && <>
          {!scanning && !reunion && !reducedMotion && <motion.div className="orb-origin" style={{ opacity: preview }} aria-hidden="true">
            {[0.15, 0.3, 0.45, 0.6, 0.75].map((fraction) => <PreviewDot key={fraction} fraction={fraction}
              dragX={dragX} dragY={dragY} targetX={targetX} targetY={targetY} />)}
          </motion.div>}
          <button className={`paw-throw${holding ? (scanning ? ' paw-warming' : ' paw-armed') : ''}`} type="button" aria-label={scanning ? '按压碰爪球预热'
            : reunion ? '与 TA 碰爪' : '抛出碰爪球'} onPointerDown={press}
            onPointerMove={(event) => {
              const grip = gesture.current;
              if (grip?.id === event.pointerId) track(event, grip);
            }}
            onPointerUp={release} onPointerCancel={(event) => {
              if (gesture.current?.id === event.pointerId) resetGrip();
            }} onLostPointerCapture={(event) => {
              if (gesture.current?.id === event.pointerId) resetGrip();
            }} onClick={(event) => {
              if (event.detail !== 0) return;
              if (scanning) {
                unlockAudio();
                squeeze.set(0.81);
                resetGrip();
              } else launch();
            }}>
            {holding && !reducedMotion && <span className="warmup-aura" aria-hidden="true"><i /><i /></span>}
            <motion.span className="orb-origin" style={{ x: dragX, y: dragY, scaleX: squeezeX, scaleY: squeeze }}>
              <span className="orb-idle"><PawOrb /></span>
            </motion.span>
          </button>
        </>}
        {phase === 'throwing' && frames && flight && <motion.span className="orb-origin" aria-hidden="true"
          initial={{ ...flight.from, scale: 1, rotate: 0 }}
          animate={reducedMotion ? { ...flight.to, scale: 0.82, opacity: [0, 1] }
            : { x: frames.map((point) => point.x), y: frames.map((point) => point.y), scale: [1, 0.82], rotate: [0, 360] }}
          transition={reducedMotion ? { duration: CAPTURE_HIT, x: { duration: 0 }, y: { duration: 0 }, scale: { duration: 0 } }
            : { duration: CAPTURE_HIT, ease: 'linear' }}>
          <PawOrb />
        </motion.span>}
      </div>
      {phase === 'ready' && <p className={`throw-hint${holding ? ' throw-hint-active' : ''}`}>{hint}</p>}
    </section>
  );
}
