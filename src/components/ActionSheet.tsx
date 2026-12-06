'use client';

import { AlertTriangle, Camera, Check, Clipboard, Droplets, HeartHandshake, ImagePlus, MapPin, PawPrint, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DEMO_PHOTOS } from '@/data/mockPets';
import { getPlace, getPublicPlace } from '@/data/places';
import { clueFor, foodLabels, lostProfileFor, milestoneSeason, petMapPlace, relativeTime, walkRoleLabels, withinTwoHours, type MilestoneBadge } from '@/lib/pets';
import type { CapturePhoto, MapPoint, MilestoneBadgeId, PetCard, PlaceId, UserAvatarId } from '@/types/pet';
import { EnamelBadge } from './EnamelBadge';
import { PetSilhouette, Photo } from './PetVisuals';
import { PlaceSelect, type PickedLocation } from './PlaceSelect';
import { DEFAULT_AVATAR_ID, USER_AVATARS, UserAvatar } from './UserAvatar';

export type Sheet =
  | { type: 'capture'; hintId?: string }
  | { type: 'clue' | 'care' | 'adoption' | 'adoption_locked' | 'sitting'; pet: PetCard }
  | { type: 'sighting'; pet: PetCard; photo?: CapturePhoto; hintId?: string }
  | { type: 'rename' | 'reset' | 'badges' };

export type CareAction =
  | { type: 'feed' | 'water'; note: string }
  | { type: 'adoption'; contact: string; note: string }
  | { type: 'sitting'; mode: 'request' | 'offer'; schedule: string; note: string }
  | ({ type: 'walk' } & Omit<NonNullable<PetCard['walkIntent']>, 'createdAt'>)
  | { type: 'sighting'; placeId: PlaceId; locationName: string; point?: MapPoint; observedAt: string; status: string; note: string; photo?: CapturePhoto };

const sightingStatuses = ['在原地停留', '正在移动', '躲在车底或草丛'];
const availability = ['工作日晚上', '周末', '节假日'];
const walkSlots = ['今晚傍晚', '明早 8:00', '本周末'];
const walkRoles = ['with_pet', 'pet_lover'] as const;
const localIntentNotice = '演示数据 · 本机保存，未真实发起预约。';

const titles: Record<Sheet['type'], string> = {
  capture: '拍下这次相遇', clue: '街区寻宝线索', care: '投喂 / 换水记录',
  adoption: '轻领养意向', adoption_locked: '再遇几次，亮起领养', sitting: '邻里互助代喂',
  sighting: '记录目击线索', rename: '我的碰爪名片', reset: '重置演示数据', badges: '限量标签',
};
const afterSave = {
  adoption: '领养意向已保存在本机。',
  sitting: `互助意向已记录。${localIntentNotice}`,
  walk: `约遛意向已记录。${localIntentNotice}`,
  sighting: '目击线索已保存在本机。演示模式下不会通知失主。',
};

function SheetFrame({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="sheet-title" className="sheet"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="sheet-inner">
        <div className="sheet-grip" aria-hidden="true" />
        <div className="sheet-title"><h2 id="sheet-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="关闭"><X size={21} /></button></div>
        {children}
      </div>
    </dialog>
  );
}

export function ResetSheet({ error, onReset, onClose }: {
  error: string | null; onReset: () => boolean; onClose: () => void;
}) {
  return <SheetFrame title={titles.reset} onClose={onClose}>
    {error && <p className="inline-error" role="alert">{error}</p>}
    <div className="form-stack"><p className="notice">恢复至初始 4 / 8 演示状态？本机新增的档案和记录将被清除。</p>
      <button className="button danger" onClick={() => { if (onReset()) onClose(); }}>确认重置</button>
      <button className="button secondary" onClick={onClose}>取消</button>
    </div>
  </SheetFrame>;
}

function CapturePicker({ onPick }: { onPick: (source: File | string) => void }) {
  const cameraInput = useRef<HTMLInputElement>(null);
  const albumInput = useRef<HTMLInputElement>(null);
  return (
    <div className="form-stack">
      <div className="capture-options">
        <button type="button" className="button primary" onClick={() => cameraInput.current?.click()}>
          <Camera size={19} />立即拍照
        </button>
        <button type="button" className="button secondary" onClick={() => albumInput.current?.click()}>
          <ImagePlus size={19} />从相册选择
        </button>
        <input ref={cameraInput} type="file" accept="image/*" capture="environment" hidden onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onPick(file);
        }} />
        <input ref={albumInput} type="file" accept="image/*" hidden onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) onPick(file);
        }} />
      </div>
      <div className="demo-box">
        <h3>使用演示毛孩照</h3>
        <div className="demo-grid">
          {DEMO_PHOTOS.map(({ url, label }) => (
            <button key={url} type="button" onClick={() => onPick(url)}>
              <Photo src={url} alt="" sizes="95px" /><span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function Clue({ pet, onCapture, onMap }: { pet: PetCard; onCapture: () => void; onMap: () => void }) {
  const clue = clueFor(pet);
  return (
    <div className="form-stack">
      <div className="clue-card">
        <div className="clue-drawing"><span>{pet.dexNumber}</span><PetSilhouette species={pet.species} /></div>
        <dl>
          <dt><MapPin size={14} />常出没地点</dt><dd>{clue.spot}</dd>
          <dt><PawPrint size={14} />外貌提示</dt><dd>{clue.appearanceHint}</dd>
        </dl>
      </div>
      <p className="notice">已有 {clue.witnessCount} 位邻居见过它{pet.lastFedAt && ` · ${relativeTime(pet.lastFedAt)}有邻居记录投喂`}</p>
      <button className="button primary" onClick={onCapture}><Camera size={18} />我也看到了，去拍照解锁</button>
      <button className="button secondary" onClick={onMap}><MapPin size={17} />在地图上看线索位置</button>
    </div>
  );
}

function Care({ pet, onSave }: { pet: PetCard; onSave: (action: CareAction) => void }) {
  const [note, setNote] = useState('');
  const recent = withinTwoHours(pet.lastFedAt);
  const when = pet.lastFedAt && relativeTime(pet.lastFedAt);
  const food = foodLabels[pet.species];
  return (
    <div className="form-stack">
      <div className={`notice ${recent ? 'warm-notice' : ''}`}>
        {recent && <AlertTriangle size={18} />}
        <div><strong>{when ? `${when}有邻居记录了投喂${food}` : '暂无投喂记录'}</strong>
          <p>{recent ? '这次可以帮它换清水，避免重复投喂和余粮变质。' : `谢谢你照料${pet.name}。`}</p></div>
      </div>
      <label className="field">备注（可选）<input value={note} onChange={(event) => setNote(event.target.value)} maxLength={100} placeholder="例如放在 3 号楼台阶旁" /></label>
      <button className={`button ${recent ? 'green' : 'secondary'}`} onClick={() => onSave({ type: 'water', note: note.trim() })}><Droplets size={18} />帮它换了清水</button>
      <button className={`button ${recent ? 'secondary' : 'primary'}`} onClick={() => onSave({ type: 'feed', note: note.trim() })}>记录喂了{food}</button>
    </div>
  );
}

function Adoption({ pet, onSave }: { pet: PetCard; onSave: (action: CareAction) => void }) {
  const [copyStatus, setCopyStatus] = useState('');
  const profile = pet.adoptionProfile;
  if (!profile) throw new Error(`${pet.dexNumber} 缺少领养档案。`);
  const own = pet.logs.filter((log) => log.type === 'encounter' && log.isCurrentUser && !log.commentOnly).slice(0, 2);
  return (
    <form className="form-stack" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const contact = String(form.get('contact')).trim();
      const note = String(form.get('note')).trim();
      if (contact && note) onSave({ type: 'adoption', contact, note });
    }}>
      <div className="notice warm-notice"><HeartHandshake size={18} /><div>
        <strong>你已与{pet.name}相遇 {pet.myEncounterCount} 次</strong>
        {own.map((log) => <p key={log.id}>{relativeTime(log.timestamp)} · {log.comment}</p>)}
      </div></div>
      <section className="paper sheet-card"><h3>社区共建的活简历</h3>
        <dl className="facts"><dt>绝育</dt><dd>{profile.neutered}</dd><dt>亲人度</dt><dd>{profile.friendliness}</dd>
          <dt>健康备注</dt><dd>{profile.healthNote}</dd>
          {pet.clue && <><dt>常出没</dt><dd>{pet.clue.spot}</dd><dt>邻居见过</dt><dd>{pet.clue.witnessCount} 位</dd></>}
        </dl>
      </section>
      <section className="paper sheet-card"><h3>救助人 · {profile.rescuerName}（演示）</h3>
        <div className="contact-line"><span>微信 {profile.rescuerWechat}</span>
          <button type="button" className="icon-button" aria-label="复制救助人微信" onClick={async () => {
            try {
              await navigator.clipboard.writeText(profile.rescuerWechat);
              setCopyStatus('已复制');
            } catch {
              setCopyStatus('无法访问剪贴板，请手动复制微信号。');
            }
          }}><Clipboard size={17} /></button>
        </div>
        {copyStatus && <p role="status">{copyStatus}</p>}
        <div className="chips">{profile.requirements.map((item) => <span className="chip" key={item}>{item}</span>)}</div>
      </section>
      <label className="field">你的微信号或称呼<input name="contact" required pattern={'.*\\S.*'} maxLength={60} /></label>
      <label className="field">一句话领养意向<input name="note" required pattern={'.*\\S.*'} maxLength={120} /></label>
      <p className="form-note">意向仅保存于本机。领养条件需与救助人确认。</p>
      <button className="button primary">记录领养意向</button>
    </form>
  );
}

export function CalmTips({ tips }: { tips: [string, string, string] }) {
  return <div className="calm-tips"><h3>现场防惊吓安抚贴士</h3><ol>{tips.map((tip) => <li key={tip}>{tip}</li>)}</ol></div>;
}

function Sighting({ pet, photo, defaultLocation, onSave }: {
  pet: PetCard; photo?: CapturePhoto; defaultLocation?: PickedLocation | null; onSave: (action: CareAction) => void;
}) {
  const [picked, setPicked] = useState<PickedLocation | null>(defaultLocation ?? null);
  const [missingPlace, setMissingPlace] = useState(false);
  const [status, setStatus] = useState(sightingStatuses[0]);
  const [defaultTime] = useState(() => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  });
  const placeInput = useRef<HTMLInputElement>(null);
  const profile = lostProfileFor(pet);
  return (
    <form className="form-stack" onSubmit={(event) => {
      event.preventDefault();
      const locationName = picked?.locationName.trim() ?? '';
      if (!picked?.placeId || !locationName) {
        setMissingPlace(true);
        placeInput.current?.focus();
        return;
      }
      const form = new FormData(event.currentTarget);
      const place = getPlace(picked.placeId);
      const observedAt = new Date(String(form.get('observedAt'))).toISOString();
      onSave({
        type: 'sighting',
        placeId: place.id,
        locationName,
        point: picked.point,
        observedAt,
        status,
        note: String(form.get('note')).trim(),
        photo,
      });
    }}>
      <div className="notice red-notice"><MapPin size={18} /><div><strong>{profile.ownerName} · 走失第 {profile.lostDays} 天</strong>
        <p>登记最后出现 · {getPlace(profile.lastSeenPlaceId).name}</p></div></div>
      {photo && <figure className="sighting-photo"><Photo src={photo.thumbnail} alt="本次目击照片" />
        <figcaption>本次照片 · {new Date(photo.capturedAt).toLocaleString('zh-CN')}</figcaption></figure>}
      <PlaceSelect label={defaultLocation ? '目击地点（已默认定位，可点地图微调）' : '目击地点（点地图落针或自由编辑）'} value={picked} focusRef={placeInput} invalid={missingPlace} onChange={(next) => {
        setPicked(next);
        setMissingPlace(false);
      }} />
      {missingPlace && <p className="inline-error" id="encounter-place-error" role="alert">请先在上方地图落针或点选地标，再保存目击地点。</p>}
      <label className="field">目击时间<input type="datetime-local" name="observedAt" defaultValue={defaultTime} required /></label>
      <fieldset><legend>毛孩现在的状态</legend><div className="chips">
        {sightingStatuses.map((item) => <label className="chip radio-chip" key={item}>
          <input type="radio" name="sighting-status" checked={status === item} onChange={() => setStatus(item)} />{item}
        </label>)}
      </div></fieldset>
      <label className="field">备注（可选）<input name="note" maxLength={100} placeholder="例如在路边停了一会儿" /></label>
      <button className="button danger">保存目击线索</button>
    </form>
  );
}

function Walk({ pet, onSave }: { pet: PetCard; onSave: (action: CareAction) => void }) {
  const [slotText, setSlotText] = useState(pet.walkIntent?.slotText);
  const [role, setRole] = useState(pet.walkIntent?.role);
  const routine = pet.neighborProfile?.walkRoutine;
  const walkStops = pet.walkPlaceIds?.map((id) => getPublicPlace(id).name);
  return (
    <form className="form-stack" onSubmit={(event) => {
      event.preventDefault();
      if (!slotText || !role) return;
      const note = String(new FormData(event.currentTarget).get('note')).trim();
      onSave({ type: 'walk', slotText, role, note: note || undefined });
    }}>
      {(routine || walkStops) && <p className="notice"><MapPin size={17} />
        <span><strong>常相遇遛弯点</strong><br />{[routine, walkStops?.join('、')].filter(Boolean).join(' · ')}</span></p>}
      <fieldset><legend>想约的时段</legend><div className="chips">
        {walkSlots.map((slot) => <label className="chip radio-chip" key={slot}>
          <input type="radio" name="walk-slot" checked={slotText === slot} onChange={() => setSlotText(slot)} />{slot}
        </label>)}
      </div></fieldset>
      <fieldset><legend>怎么一起遛</legend><div className="chips">
        {walkRoles.map((option) => <label className="chip radio-chip" key={option}>
          <input type="radio" name="walk-role" checked={role === option} onChange={() => setRole(option)} />{walkRoleLabels[option]}
        </label>)}
      </div></fieldset>
      <label className="field">留言（可选）<input name="note" maxLength={80} defaultValue={pet.walkIntent?.note}
        placeholder="例如在南门草坪碰面" /></label>
      <p className="form-note">{localIntentNotice}</p>
      <button className="button blue" disabled={!slotText || !role}>记录约遛意向</button>
    </form>
  );
}

function Sitting({ pet, onSave }: { pet: PetCard; onSave: (action: CareAction) => void }) {
  const [mode, setMode] = useState(pet.sittingIntent?.mode ?? 'request');
  const [period, setPeriod] = useState<'上午' | '晚上'>('上午');
  const [selected, setSelected] = useState<string[]>([]);
  const isDog = pet.species === 'dog';
  const care = isDog ? '代遛 / 代喂' : '代喂';
  return (
    <form className="form-stack" onSubmit={(event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const schedule = mode === 'request' ? `${form.get('date')} ${period}` : selected.join('、');
      const note = mode === 'request' ? String(form.get('note')).trim() : '';
      onSave({ type: 'sitting', mode, schedule, note });
    }}>
      {pet.sittingIntent && <p className="notice">上次意向 · {pet.sittingIntent.mode === 'request' ? '想请帮忙' : '愿意帮忙'}{care} · {pet.sittingIntent.scheduleText}</p>}
      <div className="segmented" role="group" aria-label="互助意向类型">
        <button type="button" aria-pressed={mode === 'request'} onClick={() => setMode('request')}>想请 TA 帮忙{care}</button>
        <button type="button" aria-pressed={mode === 'offer'} onClick={() => setMode('offer')}>我愿帮 TA {care}</button>
      </div>
      {mode === 'request' ? <>
        <div className="date-row">
          <label className="field">日期<input name="date" type="date" required /></label>
          <div className="field"><span>时段</span><div className="segmented" role="group" aria-label="时段">
            <button type="button" aria-pressed={period === '上午'} onClick={() => setPeriod('上午')}>上午</button>
            <button type="button" aria-pressed={period === '晚上'} onClick={() => setPeriod('晚上')}>晚上</button>
          </div></div>
        </div>
        <label className="field">一句话嘱托（可选）<input name="note" maxLength={120}
          placeholder={isDog ? '例如牵引绳放在门口架子上' : `例如${foodLabels[pet.species]}放在门口架子上`} /></label>
      </> : <fieldset><legend>可帮忙的时段</legend><div className="chips">
        {availability.map((item) => <label className="chip radio-chip" key={item}>
          <input type="checkbox" checked={selected.includes(item)} onChange={(event) => {
            setSelected(event.target.checked ? [...selected, item] : selected.filter((entry) => entry !== item));
          }} />{item}
        </label>)}
      </div></fieldset>}
      <p className="form-note">{localIntentNotice}</p>
      <button className="button blue" disabled={mode === 'offer' && !selected.length}>记录互助意向</button>
    </form>
  );
}

function Neighbor({ pet, onSave }: { pet: PetCard; onSave: (action: CareAction) => void }) {
  const [tab, setTab] = useState<'walk' | 'sitting'>('walk');
  const profile = pet.neighborProfile;
  const isDog = pet.species === 'dog';
  return (
    <div className="form-stack">
      {profile ? <div className="notice blue-notice"><HeartHandshake size={19} /><div>
        <strong>同小区 {profile.building}邻居 · {profile.ownerName}</strong><p>{profile.trustNote}</p>
      </div></div> : <p className="notice">这张档案尚未登记主人和共同照料经历。</p>}
      {isDog ? <>
        <div className="segmented" role="tablist" aria-label="邻里活动" onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          event.currentTarget.querySelector<HTMLButtonElement>('[aria-selected="false"]')!.focus();
          setTab(tab === 'walk' ? 'sitting' : 'walk');
        }}>
          <button type="button" id="walk-tab" role="tab" aria-controls="walk-panel" aria-selected={tab === 'walk'}
            tabIndex={tab === 'walk' ? 0 : -1} onClick={() => setTab('walk')}>约着一起遛狗</button>
          <button type="button" id="sitting-tab" role="tab" aria-controls="sitting-panel" aria-selected={tab === 'sitting'}
            tabIndex={tab === 'sitting' ? 0 : -1} onClick={() => setTab('sitting')}>互助代遛 / 代喂</button>
        </div>
        <div id="walk-panel" role="tabpanel" aria-labelledby="walk-tab" hidden={tab !== 'walk'}>
          <Walk pet={pet} onSave={onSave} />
        </div>
        <div id="sitting-panel" role="tabpanel" aria-labelledby="sitting-tab" hidden={tab !== 'sitting'}>
          <Sitting pet={pet} onSave={onSave} />
        </div>
      </> : <Sitting pet={pet} onSave={onSave} />}
    </div>
  );
}

function Badges({ badges, equippedBadgeId, onToggleBadge }: {
  badges: MilestoneBadge[];
  equippedBadgeId: string | null;
  onToggleBadge: (id: MilestoneBadgeId) => void;
}) {
  return <div className="form-stack badge-sheet">
    <p className="badge-season">{milestoneSeason}</p>
    <p className="form-note">本地演示 · 达成收集条件即可点亮，佩戴记录保存在本机。</p>
    <ul className="badge-list">
      {badges.map((badge) => {
        const equipped = badge.id === equippedBadgeId;
        return <li key={badge.id} className={`badge-card${badge.earned ? ' badge-card-earned' : ''}`}>
          <EnamelBadge id={badge.id} earned={badge.earned} progress={badge.progress / badge.target} />
          <div className="badge-card-details">
            <h3>{badge.badgeLabel}</h3>
            <p className="badge-goal">{badge.goalText}</p>
            <progress className="sr-only" value={badge.progress} max={badge.target}
              aria-label={badge.title} aria-valuetext={badge.progressText} />
            <p className="badge-progress-text">{badge.progressText}</p>
            {badge.earned && <button type="button" className="button badge-equip" aria-pressed={equipped}
              onClick={() => onToggleBadge(badge.id)}>{equipped ? '已佩戴 ✓' : '佩戴为头衔'}</button>}
          </div>
        </li>;
      })}
    </ul>
  </div>;
}

function ProfileEditor({ userName, avatarId, equippedBadge, starterBadge, onSave }: {
  userName: string;
  avatarId: UserAvatarId;
  equippedBadge?: MilestoneBadge;
  starterBadge: MilestoneBadge;
  onSave: (name: string, avatarId: UserAvatarId) => void;
}) {
  const [selected, setSelected] = useState<UserAvatarId>(avatarId);
  const [name, setName] = useState(userName);
  return (
    <form className="form-stack" onSubmit={(event) => {
      event.preventDefault();
      const trimmed = name.trim();
      if (trimmed) onSave(trimmed, selected);
    }}>
      <div className="profile-preview paper">
        <div className={`profile-preview-avatar${equippedBadge ? ' has-badge' : ''}`}>
          <UserAvatar id={selected} />
          {equippedBadge && <span className="avatar-badge-pin" aria-hidden="true">
            <EnamelBadge id={equippedBadge.id} earned />
          </span>}
        </div>
        <div className="profile-preview-copy">
          <strong>{name.trim() || '邻居昵称'}</strong>
          {equippedBadge ? <span className="badge-title-pill"><EnamelBadge id={equippedBadge.id} earned />{equippedBadge.title}</span>
            : <p className="form-note">{starterBadge.earned
              ? '可在限量标签中佩戴已点亮的头衔' : `${starterBadge.goalText}即可点亮街区新手章`}</p>}
        </div>
      </div>
      <fieldset>
        <legend>选择手账头像</legend>
        <div className="avatar-grid">
          {USER_AVATARS.map((item) => (
            <button key={item.id} type="button" className="avatar-option" aria-pressed={selected === item.id}
              onClick={() => setSelected(item.id)}>
              <UserAvatar id={item.id} />
              <span>{item.label}</span>
              {selected === item.id && <i className="avatar-check" aria-hidden="true"><Check size={11} /></i>}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="field">邻居昵称<input name="nickname" value={name} onChange={(event) => setName(event.target.value)}
        maxLength={16} required pattern={'.*\\S.*'} /></label>
      <button className="button primary" disabled={!name.trim()}>保存名片</button>
    </form>
  );
}

export function ActionSheet({ sheet, pets = [], userName, avatarId = DEFAULT_AVATAR_ID, error, onClose, onPick, onClueCapture, onAction, onMap, onRename, onReset,
  badges, equippedBadgeId, onToggleBadge }: {
  sheet: Sheet; pets?: PetCard[]; userName: string; avatarId?: UserAvatarId; error: string | null;
  badges: MilestoneBadge[];
  equippedBadgeId: string | null;
  onToggleBadge: (id: MilestoneBadgeId) => void;
  onClose: () => void;
  onPick: (source: File | string, hintId?: string) => void;
  onClueCapture: (hintId: string) => void;
  onAction: (pet: PetCard, action: CareAction) => boolean;
  onMap: (pet: PetCard) => void;
  onRename: (name: string, avatarId: UserAvatarId) => boolean;
  onReset: () => boolean;
}) {
  const [saved, setSaved] = useState<keyof typeof afterSave | null>(null);
  function save(action: CareAction) {
    if (!('pet' in sheet) || !onAction(sheet.pet, action)) return;
    if (action.type === 'feed' || action.type === 'water') {
      onClose();
      return;
    }
    setSaved(action.type);
  }
  let content: ReactNode;
  if (saved) {
    content = <div className="form-stack">
      <div className="notice green-notice" role="status"><Check size={20} />{afterSave[saved]}</div>
      {sheet.type === 'sighting' && <>
        <CalmTips tips={lostProfileFor(sheet.pet).calmTips} />
        <button className="button primary" onClick={() => onMap(sheet.pet)}><MapPin size={17} />在地图查看线索</button>
      </>}
      <button className={`button ${sheet.type === 'sighting' ? 'secondary' : 'primary'}`} onClick={onClose}>完成</button>
    </div>;
  } else {
    switch (sheet.type) {
      case 'badges': content = <Badges badges={badges} equippedBadgeId={equippedBadgeId} onToggleBadge={onToggleBadge} />; break;
      case 'capture': content = <CapturePicker onPick={(source) => onPick(source, sheet.hintId)} />; break;
      case 'clue': content = <Clue pet={sheet.pet} onCapture={() => onClueCapture(sheet.pet.id)} onMap={() => onMap(sheet.pet)} />; break;
      case 'care': content = <Care pet={sheet.pet} onSave={save} />; break;
      case 'adoption': content = <Adoption pet={sheet.pet} onSave={save} />; break;
      case 'sitting': content = <Neighbor pet={sheet.pet} onSave={save} />; break;
      case 'sighting': {
        const hintPet = sheet.hintId ? pets.find((entry) => entry.id === sheet.hintId) : undefined;
        const hintPlace = hintPet ? petMapPlace(hintPet) : null;
        const defaultLocation: PickedLocation | null = hintPlace
          ? { placeId: hintPlace.id, locationName: hintPlace.name, point: { x: hintPlace.x, y: hintPlace.y } }
          : null;
        content = <Sighting pet={sheet.pet} photo={sheet.photo} defaultLocation={defaultLocation} onSave={save} />;
        break;
      }
      case 'adoption_locked':
        content = <p className="notice warm-notice">再与{sheet.pet.name}相遇 {2 - sheet.pet.myEncounterCount} 次，即可查看救助人的领养卡。</p>; break;
      case 'rename':
        content = <ProfileEditor userName={userName} avatarId={avatarId} starterBadge={badges[0]}
          equippedBadge={badges.find((badge) => badge.id === equippedBadgeId)}
          onSave={(nextName, nextAvatar) => {
            if (onRename(nextName, nextAvatar)) onClose();
          }} />; break;
      case 'reset':
        return <ResetSheet error={error} onReset={onReset} onClose={onClose} />;
    }
  }
  const title = sheet.type === 'sitting' && sheet.pet.species === 'dog' ? '约遛狗 / 互助代遛' : titles[sheet.type];
  return <SheetFrame title={title} onClose={onClose}>
    {error && <p className="inline-error" role="alert">{error}</p>}{content}
  </SheetFrame>;
}
