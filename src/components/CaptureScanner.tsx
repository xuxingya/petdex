'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, Camera, Check, Droplets, House, MapPin, PawPrint, Sparkles, Stamp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getPlace } from '@/data/places';
import { compressPhoto } from '@/lib/image';
import { bond, nextDexNumber, petMapPlace, relativeTime, rosterSummaries, withinTwoHours } from '@/lib/pets';
import { confirmCandidate, routeIdentification, type ScanOutcome } from '@/lib/routing';
import { playLostAlert, playStamp, stopAllSfx, unlockAudio } from '@/lib/sfx';
import { speak, stopSpeech } from '@/lib/speech';
import type { CapturePhoto, GeneratedCard, IdentifyResponse, MapPoint, PetCard, PetCategory, PlaceId } from '@/types/pet';
import { EncounterHud, EncounterStage } from './EncounterStage';
import { PetSilhouette, PetTraits, Photo, Rarity, SpeciesTag, VoiceControls, type VoiceOptions } from './PetVisuals';
import { PlaceSelect, type PickedLocation } from './PlaceSelect';

export interface CaptureInput {
  source: File | string;
  capturedAt: string;
  hintId?: string;
  pets: PetCard[];
  communityName: string;
}

export type Reveal = { pet: PetCard } | {
  draft: GeneratedCard; name: string; category: Exclude<PetCategory, 'lost'>; placeId: PlaceId; locationName: string; point?: MapPoint;
};
type SavedReveal = { id: string; label: string };
type ScanState =
  | { type: 'scanning'; photo?: CapturePhoto }
  | { type: 'error'; message: string }
  | { type: 'result'; outcome: ScanOutcome; photo: CapturePhoto };

const moods = ['今天超亲人', '在晒太阳', '刚蹭了我裤腿', '看起来有点饿'];

function MatchReasons({ reasons }: { reasons: string[] }) {
  return reasons.length ? <section className="match-reasons">
    <h3>照片里的吻合特征</h3>
    <ul>{reasons.map((reason, index) => <li key={`${reason}-${index}`}><Check size={15} />{reason}</li>)}</ul>
  </section> : null;
}

function Comparison({ name, pet, photo, reasons, lost, onConfirm, onOverride }: {
  name: string; pet: PetCard; photo: CapturePhoto; reasons: string[]; lost: boolean;
  onConfirm: () => void; onOverride: () => void;
}) {
  return (
    <div className={`comparison paper ${lost ? 'lost-comparison' : ''}`}>
      <div className="result-heading">
        {lost && <span className="status-pill urgent">走失急寻</span>}
        <h1>{lost ? `疑似走失毛孩：${name}` : `是${name}吗？`}</h1>
        <p>{lost ? '请对照登记照，确认后再记录目击线索。' : '对照两张照片，确认是不是同一只毛孩。'}</p>
      </div>
      <div className="comparison-photos">
        <figure><Photo src={pet.referenceImagePath ?? pet.imageUrl} alt={`${name}的档案照片`} sizes="180px" />
          <figcaption>{lost ? '失主登记照' : '图鉴档案照'} · {pet.dexNumber}</figcaption></figure>
        <figure><Photo src={photo.imageBase64} alt="刚拍到的照片" sizes="180px" /><figcaption>刚拍到的照片</figcaption></figure>
      </div>
      <MatchReasons reasons={reasons} />
      <button className={`button ${lost ? 'danger' : 'primary'}`} onClick={onConfirm}>
        {lost ? '就是它！记录目击线索' : '确认是 TA'}
      </button>
      <button className="text-button" onClick={onOverride}>{lost ? '好像不是它，按新毛孩建档' : '认错了，按新毛孩建档'}</button>
    </div>
  );
}

function Existing({ pet, reasons, onSave, onOverride }: {
  pet: PetCard; reasons: string[]; onSave: (comment: string) => void; onOverride: () => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  const neighbor = pet.logs.find((log) => !log.isCurrentUser);
  const next = pet.myEncounterCount + 1;
  return (
    <form className="paper comparison existing-result" onSubmit={(event) => {
      event.preventDefault();
      const note = String(new FormData(event.currentTarget).get('note')).trim();
      onSave([...selected, note].filter(Boolean).join(' · '));
    }}>
      <div className="result-heading">
        <span className="status-pill positive"><Sparkles size={13} />叮！再次相遇！</span>
        <Photo className="reunion-portrait" src={pet.imageUrl} alt={pet.name} sizes="90px" />
        <h1 ref={title} tabIndex={-1}>{pet.name} <small>{pet.dexNumber}</small></h1>
      </div>
      <div className="notice green-notice"><div><strong>完成打卡后 · 个人相遇 {pet.myEncounterCount} → {next} 次</strong>
        <motion.p initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}>
          {bond(pet.myEncounterCount)} {bond(next) !== bond(pet.myEncounterCount) ? `→ ${bond(next)}` : ''}
        </motion.p></div></div>
      {pet.adoptable && next === 2 && <p className="notice warm-notice">这次打卡后将亮起轻领养入口。</p>}
      {neighbor && <blockquote className="neighbor-quote"><p>「{neighbor.comment}」</p>
        <cite>{neighbor.userName} · {relativeTime(neighbor.timestamp)}</cite></blockquote>}
      <MatchReasons reasons={reasons} />
      <div className="chips">{moods.map((mood) => <button className="chip" type="button" key={mood}
        aria-pressed={selected.includes(mood)} onClick={() => setSelected(selected.includes(mood)
          ? selected.filter((item) => item !== mood) : [...selected, mood])}>{mood}</button>)}</div>
      <label className="field">补充一句（可选）<input name="note" maxLength={100} placeholder="今天在哪里遇见它？" /></label>
      <button className="button primary">完成相遇打卡</button>
      <button className="text-button" type="button" onClick={onOverride}>认错了？按新毛孩建档</button>
    </form>
  );
}

function RevealCard({ pet, draft, number, photo, voice, reasons, defaultLocation, onSave, onFinish, onDetail, onCare, onMap, onOverride }: {
  pet?: PetCard; draft: GeneratedCard; number: string; photo: CapturePhoto; voice: VoiceOptions;
  reasons: string[]; defaultLocation?: PickedLocation | null;
  onSave: (reveal: Reveal) => SavedReveal | null;
  onFinish: () => void; onDetail: (id: string) => void; onCare: (id: string) => void; onMap: (id: string) => void; onOverride?: () => void;
}) {
  const [saved, setSaved] = useState<SavedReveal | null>(null);
  const [name, setName] = useState(draft.name);
  const [category, setCategory] = useState<'stray' | 'neighbor'>('stray');
  const [picked, setPicked] = useState<PickedLocation | null>(defaultLocation ?? null);
  const [missingPlace, setMissingPlace] = useState(false);
  const placeInput = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const reducedMotion = useReducedMotion();
  const foil = draft.rarity === 'SR' || draft.rarity === 'SSR';
  const careRelay = pet?.logs.find((log) => !log.isCurrentUser && (log.type === 'feed' || log.type === 'water'));
  const needsWaterRelay = Boolean(pet && pet.category === 'stray' && pet.lastFedAt && withinTwoHours(pet.lastFedAt));
  const spokenLine = !pet && name.trim() && name !== draft.name
    ? Array.from(draft.voiceLine.replace(draft.name, () => name.trim())).slice(0, 20).join('')
    : draft.voiceLine;
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);

  return (
    <motion.div className="reveal">
      <div className={`flip-perspective${foil ? ' foil-tilt' : ''}`}>
        <motion.div className="flip-card" initial={reducedMotion ? false : { rotateY: 180 }} animate={{ rotateY: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.52, ease: [0.2, 0.75, 0.25, 1] }}>
          <div className="reveal-front">
            <div className="reveal-front-top">
              <div className="card-id"><span className="dex-number">{number}</span><SpeciesTag species={draft.species} /></div>
              <Rarity rarity={draft.rarity} />
            </div>
            <div className="reveal-picture">
              <Photo src={photo.imageBase64} alt={`${name}的本次相遇照片`} />
              {saved && <motion.span className="ink-stamp" initial={reducedMotion ? false : { scale: 1.7, opacity: 0, rotate: -15 }}
                animate={{ scale: reducedMotion ? 1 : [1.7, 0.93, 1], opacity: 1, rotate: -9 }}
                transition={{ duration: reducedMotion ? 0 : 0.25 }}><Stamp size={15} />{saved.label}</motion.span>}
            </div>
            <div className="reveal-name"><h1 ref={title} tabIndex={-1}>{name}</h1><p>{draft.rarityTitle}</p></div>
            {careRelay && <aside className="care-relay-note">
              <strong>邻居照料接力 · {careRelay.userName} · {relativeTime(careRelay.timestamp)}</strong>
              <p>「{careRelay.comment}」</p>
            </aside>}
            {foil && <span className="card-foil reveal-foil" aria-hidden="true" />}
          </div>
          <div className="reveal-back" aria-hidden="true">
            <span className="mystery-border" />
            <Sparkles className="mystery-stars" size={27} />
            <div className="mystery-pet"><PetSilhouette species={draft.species} /></div>
            <strong>碰爪结缘</strong>
          </div>
        </motion.div>
      </div>
      <div className="subtitle" role="status"><p>「{spokenLine}」</p>
        <VoiceControls line={spokenLine} {...voice} /></div>
      {saved ? <div className="reveal-body">
        <p className="notice green-notice" role="status"><Check size={18} />
          {pet ? `已点亮 ${number} ${name} 图鉴` : `已收入图鉴 · ${picked?.locationName.trim() || ''}`}
        </p>
        {needsWaterRelay && <button className="button primary" onClick={() => onCare(saved.id)}>
          <Droplets size={18} />刚有邻居喂粮 · 顺手帮 TA 换水
        </button>}
        <div className="reveal-actions-row">
          <button className={`button ${needsWaterRelay ? 'secondary' : 'primary'}`} onClick={() => onDetail(saved.id)}>查看图鉴详情</button>
          <button className="button secondary" onClick={() => onMap(saved.id)}><MapPin size={17} />在地图查看</button>
        </div>
        <button className="text-button" onClick={onFinish}>返回收集册</button>
      </div> : <div className="reveal-body">
        {!pet && <div className="paper name-editor">
          <label className="field">毛孩昵称<input value={name} onChange={(event) => setName(event.target.value)} maxLength={16} /></label>
          <fieldset className="identity-picker">
            <legend>毛孩身份（点击选择）</legend>
            <div className="identity-cards" role="radiogroup" aria-label="毛孩身份">
              <button type="button" className="identity-card" role="radio" aria-checked={category === 'stray'}
                onClick={() => setCategory('stray')}>
                <span className="identity-card-head">
                  <PawPrint size={15} /><strong>社区毛孩</strong>
                  {category === 'stray' && <i className="identity-check" aria-hidden="true"><Check size={11} /></i>}
                </span>
                <small>流浪 / 店宠 · 支持投喂防重</small>
              </button>
              <button type="button" className="identity-card" role="radio" aria-checked={category === 'neighbor'}
                onClick={() => setCategory('neighbor')}>
                <span className="identity-card-head">
                  <House size={15} /><strong>邻居宠</strong>
                  {category === 'neighbor' && <i className="identity-check" aria-hidden="true"><Check size={11} /></i>}
                </span>
                <small>有主人 · 支持约遛与互助</small>
              </button>
            </div>
          </fieldset>
          <PlaceSelect label={defaultLocation ? '相遇地点（已默认定位，可点地图微调）' : '在哪里相遇？（点地图落针或自由编辑）'} value={picked} focusRef={placeInput} invalid={missingPlace} onChange={(next) => {
            setPicked(next);
            setMissingPlace(false);
          }} />
          {missingPlace && <p className="inline-error" id="encounter-place-error" role="alert">请先在上方地图落针或点选地标，再保存相遇地点。</p>}
        </div>}
        <MatchReasons reasons={reasons} />
        <PetTraits card={draft} />
        <button className="button primary" disabled={!name.trim()} onClick={() => {
          const locationName = picked?.locationName.trim() ?? '';
          if (!pet && (!picked?.placeId || !locationName)) {
            setMissingPlace(true);
            placeInput.current?.focus();
            return;
          }
          const result = onSave(pet ? { pet } : {
            name: name.trim(),
            category,
            placeId: getPlace(picked!.placeId!).id,
            locationName,
            point: picked!.point,
            draft: { ...draft, voiceLine: spokenLine },
          });
          if (result) {
            unlockAudio();
            playStamp(voice.muted);
            speak(spokenLine, voice.muted);
            setSaved(result);
            window.scrollTo({ top: 0, behavior: 'instant' });
          }
        }}><Stamp size={18} />{pet ? '盖章点亮图鉴' : '盖章收入图鉴'}</button>
      </div>}
      {onOverride && !saved && <button className="text-button override-button" onClick={onOverride}>认错了？按新毛孩建档</button>}
    </motion.div>
  );
}

export function CaptureScanner({ capture, error, voice, onBack, onChangePhoto, onSighting, onEncounter, onReveal, onFinishReveal, onDetail, onCare, onMap }: {
  capture: CaptureInput; error: string | null; voice: VoiceOptions;
  onBack: () => void; onChangePhoto: () => void;
  onSighting: (pet: PetCard, photo: CapturePhoto) => void;
  onEncounter: (pet: PetCard, comment: string, photo: CapturePhoto) => void;
  onReveal: (reveal: Reveal, photo: CapturePhoto) => SavedReveal | null;
  onFinishReveal: () => void;
  onDetail: (id: string) => void;
  onCare: (id: string) => void;
  onMap: (id: string) => void;
}) {
  const [scan, setScan] = useState<ScanState>({ type: 'scanning' });
  const [attempt, setAttempt] = useState(0);
  const [played, setPlayed] = useState<ScanOutcome['type'] | null>(null);
  const muted = useRef(voice.muted);
  const resultType = scan.type === 'result' ? scan.outcome.type : null;
  const lost = resultType === 'lost';

  useEffect(() => { muted.current = voice.muted; }, [voice.muted]);
  useEffect(() => { if (lost) playLostAlert(muted.current); }, [lost]);
  useEffect(() => () => {
    stopAllSfx();
    stopSpeech();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;
    async function run() {
      const started = performance.now();
      try {
        const photo = await compressPhoto(capture.source, capture.capturedAt);
        if (signal.aborted) return;
        setScan({ type: 'scanning', photo });
        const response = await fetch('/api/identify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal,
          body: JSON.stringify({
            imageBase64: photo.imageBase64,
            targetHintId: capture.hintId,
            rosterSummaries: rosterSummaries(capture.pets),
          }),
        });
        const data = await response.json() as IdentifyResponse | { error: string };
        if ('error' in data) throw new Error(data.error);
        if (!response.ok) throw new Error(`识别请求失败（HTTP ${response.status}）。`);
        if (signal.aborted) return;
        const outcome = routeIdentification(data, capture.pets);
        timer = window.setTimeout(() => {
          setScan({ type: 'result', outcome, photo });
        }, Math.max(0, 1200 - (performance.now() - started)));
      } catch (error) {
        if (!signal.aborted) {
          setScan({ type: 'error', message: error instanceof TypeError
            ? '无法连接识别服务，请检查网络后重试。'
            : error instanceof SyntaxError ? '识别服务返回了无效 JSON。'
              : error instanceof Error ? error.message : '照片识别失败。' });
        }
      }
    }
    void run();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, [capture, attempt]);

  const pendingGame = (resultType === 'existing' || resultType === 'unlock_silhouette' || resultType === 'new') && played !== resultType
    ? resultType : null;
  const arena = scan.type === 'scanning' || pendingGame !== null;
  let content;
  if (scan.type === 'scanning' || pendingGame) {
    content = <EncounterStage kind={pendingGame ?? 'scanning'} image={scan.type === 'error' ? undefined : scan.photo?.imageBase64}
      communityName={capture.communityName} count={capture.pets.length} voice={voice} onBack={onBack}
      onComplete={() => setPlayed(pendingGame)} />;
  } else if (scan.type === 'error' || scan.outcome.type === 'rejected') {
    const failed = scan.type === 'error';
    content = <div className="paper scan-message">
      <div className="message-icon">{failed ? <AlertCircle /> : <Camera />}</div>
      <h1>{failed ? '识别没有完成' : '换个角度再拍一次'}</h1>
      <p role={failed ? 'alert' : undefined}>{scan.type === 'error' ? scan.message : scan.outcome.type === 'rejected' && scan.outcome.reason}</p>
      {failed && <button className="button primary" onClick={() => {
        setScan({ type: 'scanning' });
        setAttempt((previous) => previous + 1);
      }}>重新识别</button>}
      <button className={`button ${failed ? 'secondary' : 'primary'}`} onClick={onChangePhoto}>换一张照片</button>
    </div>;
  } else {
    const { outcome, photo } = scan;
    const override = () => {
      if ('fallbackDraft' in outcome) {
        stopAllSfx();
        stopSpeech();
        window.scrollTo(0, 0);
        setScan({ ...scan, outcome: { type: 'new', draft: outcome.fallbackDraft } });
      }
    };
    switch (outcome.type) {
      case 'lost':
      case 'confirm_candidate':
        content = <Comparison pet={outcome.pet} name={outcome.pet.name} reasons={outcome.matchReasons}
          photo={photo} lost={outcome.type === 'lost'} onOverride={override}
          onConfirm={() => outcome.type === 'lost' ? onSighting(outcome.pet, photo)
            : setScan({ ...scan, outcome: confirmCandidate(outcome) })} />;
        break;
      case 'existing':
        content = <Existing pet={outcome.pet} reasons={outcome.matchReasons}
          onSave={(comment) => onEncounter(outcome.pet, comment, photo)} onOverride={override} />;
        break;
      case 'unlock_silhouette':
      case 'new': {
        const hintPet = capture.hintId ? capture.pets.find((entry) => entry.id === capture.hintId) : undefined;
        const hintPlace = hintPet ? petMapPlace(hintPet) : null;
        const defaultLocation: PickedLocation | null = hintPlace
          ? { placeId: hintPlace.id, locationName: hintPlace.name, point: { x: hintPlace.x, y: hintPlace.y } }
          : null;
        content = <RevealCard key={outcome.type} pet={outcome.type === 'unlock_silhouette' ? outcome.pet : undefined}
          draft={outcome.type === 'new' ? outcome.draft : outcome.pet}
          number={outcome.type === 'new' ? nextDexNumber(capture.pets) : outcome.pet.dexNumber}
          photo={photo} voice={voice} reasons={outcome.type === 'new' ? [] : outcome.matchReasons}
          defaultLocation={defaultLocation}
          onSave={(reveal) => onReveal(reveal, photo)} onFinish={onFinishReveal}
          onDetail={onDetail} onCare={onCare} onMap={onMap}
          onOverride={outcome.type === 'unlock_silhouette' ? override : undefined} />;
        break;
      }
    }
  }
  return (
    <main className={`capture-page${arena ? ' arena-page' : ''}${lost ? ' lost-page' : ''}`}>
      {!arena && <EncounterHud title={lost ? '走失雷达 · 急寻' : resultType === 'confirm_candidate' ? '核对相遇档案' : '相遇图鉴'}
        tone={lost ? 'urgent' : 'normal'} voice={voice} onBack={onBack} />}
      {error && <p className="inline-error" role="alert">{error}</p>}
      {content}
    </main>
  );
}
