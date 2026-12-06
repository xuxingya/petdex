'use client';

import { ArrowLeft, Camera, Droplets, Footprints, Heart, HeartHandshake, MapPin, PawPrint, Share2, Soup, Stamp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getPlace, getPublicPlace } from '@/data/places';
import { bond, mapLocationLabels, neighborConnection, petMapPlace, relativeTime, withinTwoHours } from '@/lib/pets';
import type { LogType, PetCard } from '@/types/pet';
import { CalmTips, type Sheet } from './ActionSheet';
import { PetTraits, Photo, Rarity, SpeciesTag, VoiceControls, type VoiceOptions } from './PetVisuals';

const quickComments = ['今天超乖', '正在晒太阳', '刚路过看到它'];
const logDetails = {
  encounter: { icon: PawPrint, text: '相遇' },
  feed: { icon: Soup, text: '投喂' },
  water: { icon: Droplets, text: '换水' },
  sighting: { icon: MapPin, text: '目击线索' },
  adoption: { icon: Heart, text: '领养意向' },
  sitting: { icon: HeartHandshake, text: '互助意向' },
  walk: { icon: Footprints, text: '约遛' },
} satisfies Record<LogType, { icon: typeof PawPrint; text: string }>;

function Status({ pet, now }: { pet: PetCard; now: number }) {
  if (pet.lostProfile) return <div className="status-stack">
    <span className="status-pill urgent">走失第 {pet.lostProfile.lostDays} 天 · 急寻</span>
    {pet.lostProfile.latestSightingReported && <span className="status-pill neutral">已有最新目击线索</span>}
  </div>;
  if (pet.category === 'neighbor') return <div className="status-stack">
    {pet.walkIntent && <span className="status-pill trust">已登记约遛意向 ✓</span>}
    {pet.sittingIntent && <span className="status-pill trust">已登记互助意向 ✓</span>}
    {!pet.walkIntent && !pet.sittingIntent && <span className="status-pill trust">同小区宠友</span>}
  </div>;

  let feeding = '超过 6 小时未见投喂记录';
  let tone = 'warm';
  if (pet.lastFedAt) {
    if (withinTwoHours(pet.lastFedAt, now)) {
      feeding = `刚有投喂记录（${relativeTime(pet.lastFedAt, now)}）`;
      tone = 'positive';
    } else if (now - Date.parse(pet.lastFedAt) <= 6 * 60 * 60_000) {
      feeding = `上次投喂 · ${relativeTime(pet.lastFedAt, now)}`;
      tone = 'amber';
    }
  } else feeding = '暂无投喂记录';
  return <div className="status-stack">
    <span className={`status-pill ${tone}`}>{feeding}</span>
    {pet.lastWateredAt && <span className="status-pill trust"><Droplets size={12} />已换清水 · {relativeTime(pet.lastWateredAt, now)}</span>}
  </div>;
}

export function PetDetail({ pet, communityName, error, voice, backLabel, onBack, onMap, onResnap, onSheet, onComment }: {
  pet: PetCard; communityName: string; error: string | null; voice: VoiceOptions; onBack: () => void;
  backLabel: string; onMap: () => void; onResnap: () => void;
  onSheet: (sheet: Sheet) => void; onComment: (comment: string) => boolean;
}) {
  const [showLine, setShowLine] = useState(false);
  const [comment, setComment] = useState('');
  const [now, setNow] = useState(Date.now);
  const [shareFeedback, setShareFeedback] = useState<{ copied: boolean; text: string } | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!shareFeedback?.copied) return;
    const timer = window.setTimeout(() => setShareFeedback(null), 2000);
    return () => window.clearTimeout(timer);
  }, [shareFeedback]);
  const lost = pet.lostProfile;
  const foil = pet.rarity === 'SR' || pet.rarity === 'SSR';
  const logs = [...pet.logs].sort((first, second) =>
    Date.parse(second.observedAt ?? second.timestamp) - Date.parse(first.observedAt ?? first.timestamp));
  const neighborCount = new Set(logs.map((log) => log.userName)).size;
  const place = petMapPlace(pet);
  const connection = neighborConnection(pet);
  const walkStops = pet.walkPlaceIds?.map((id) => getPublicPlace(id).name);
  const canAdopt = pet.adoptable && pet.myEncounterCount >= 2;
  const neighborActionLabel = pet.species === 'dog'
    ? (pet.walkIntent || pet.sittingIntent ? '查看约遛 / 互助意向 ✓' : '约遛狗 / 互助代遛')
    : (pet.sittingIntent ? '查看 / 更新代喂意向' : '邻里互助代喂');

  async function shareEncounter() {
    if (!navigator.clipboard) {
      setShareFeedback({ copied: false, text: '当前浏览器无法访问剪贴板。' });
      return;
    }
    const [first, second] = pet.skills;
    const skill = second.power > first.power ? second : first;
    const message = lost
      ? `我在「碰爪 · PetDex」看到了${communityName}的走失毛孩 ${pet.name}。附近的邻居帮忙留意一下`
      : `我在${communityName}和 ${pet.rarity} ${pet.name} 碰爪啦！必杀技「${skill.name}」${skill.power} 分，快来「碰爪 · PetDex」街区地图找它`;
    try {
      await navigator.clipboard.writeText(`${message}（来体验：${window.location.origin}）`);
    } catch {
      setShareFeedback({ copied: false, text: '复制失败，请检查浏览器的剪贴板权限。' });
      return;
    }
    setShareFeedback({ copied: true, text: '已复制相遇文案 ✓' });
  }

  return (
    <main className="detail-page">
      <header className="back-bar"><button className="back-link" onClick={onBack}><ArrowLeft size={18} />{backLabel}</button>
        {pet.unlocked && <button type="button" className="detail-quick-button" onClick={shareEncounter}>
          <Share2 size={15} />复制相遇文案
        </button>}
      </header>
      {shareFeedback && <p className={shareFeedback.copied ? 'detail-share-success' : 'inline-error'}
        role={shareFeedback.copied ? 'status' : 'alert'}>{shareFeedback.text}</p>}
      {error && <p className="inline-error" role="alert">{error}</p>}
      <article className={`deluxe paper${lost ? ' deluxe-lost' : ''}${foil ? ' foil-tilt' : ''}`}>
        <div className="deluxe-top">
          <div className="card-id"><span className="dex-number">{pet.dexNumber}</span><Rarity rarity={pet.rarity} /><SpeciesTag species={pet.species} /></div>
          <Status pet={pet} now={now} />
        </div>
        <div className="deluxe-image">
          <Photo src={pet.imageUrl} alt={`${pet.name}的图鉴照片`} />
          <VoiceControls line={pet.voiceLine} {...voice} onReplay={() => setShowLine(true)} />
          {pet.stampLabel && <span className="ink-stamp"><Stamp size={15} />{pet.stampLabel}</span>}
        </div>
        {showLine && <p className="detail-quote" role="status">「{pet.voiceLine}」</p>}
        <div className="deluxe-title"><h1>{pet.name}</h1><span>{pet.rarityTitle}</span></div>
        {pet.unlocked && !lost && <div className="bond">
          <div className="bond-progress">
            <div className="bond-label"><strong>{bond(pet.myEncounterCount)}</strong><span>个人相遇 {pet.myEncounterCount} 次</span></div>
            <div className="meter" role="progressbar" aria-label="相遇缘分" aria-valuemin={0} aria-valuemax={6}
              aria-valuenow={Math.min(6, pet.myEncounterCount)}>
              <span style={{ width: `${Math.min(6, pet.myEncounterCount) / 6 * 100}%` }} />
            </div>
          </div>
          <button type="button" className="detail-quick-button resnap-button" onClick={onResnap}><Camera size={15} />再拍 TA</button>
        </div>}
        {foil && <span className="card-foil" aria-hidden="true" />}
      </article>

      {lost && <section className="paper lost-profile">
        <div className="section-heading"><h2><MapPin size={17} />走失档案</h2><span className="status-pill urgent">走失急寻</span></div>
        <dl className="facts"><dt>失主</dt><dd>{lost.ownerName} · 走失第 {lost.lostDays} 天</dd>
          <dt>最后出现</dt><dd>{getPlace(lost.lastSeenPlaceId).name} · {relativeTime(lost.lastSeenAt, now)}</dd>
          <dt>辨识特征</dt><dd>{lost.distinctiveMarks}</dd>
        </dl>
        <button className="button secondary detail-map-link" onClick={onMap}><MapPin size={16} />在地图上看相遇位置</button>
        <CalmTips tips={lost.calmTips} />
      </section>}

      {pet.adoptionProfile?.story && <section className="paper rescue-story">
        <div className="section-heading">
          <h2><Heart size={17} />真实社区救助故事</h2>
          <span className="status-pill warm">正在找家</span>
        </div>
        <div className="rescue-story-body">
          {pet.adoptionProfile.storyPhoto && <Photo className="rescue-story-photo" src={pet.adoptionProfile.storyPhoto} alt={`${pet.name}伸出小爪打招呼`} sizes="124px" />}
          <p>{pet.adoptionProfile.story}</p>
        </div>
        {canAdopt && <button className="button primary detail-map-link" onClick={() => onSheet({ type: 'adoption', pet })}>
          <Heart size={16} />{pet.adoptionSubmitted ? '已记录领养意向 ✓' : `我想给 ${pet.name} 一个家`}
        </button>}
      </section>}

      {!lost && place && pet.mapLocation && <section className="paper detail-location">
        {connection && <p className="neighbor-connection"><HeartHandshake size={16} />{connection}</p>}
        <dl className="facts">
          <dt>{mapLocationLabels[pet.mapLocation.meaning]}</dt><dd>{place.name}</dd>
          {walkStops && <><dt>常相遇遛弯点</dt><dd>{[pet.neighborProfile?.walkRoutine, walkStops.join('、')].filter(Boolean).join(' · ')}</dd></>}
        </dl>
        <button className="button secondary detail-map-link" onClick={onMap}><MapPin size={16} />在地图上看相遇位置</button>
      </section>}

      <PetTraits card={pet} />
      <section className="paper timeline">
        <div className="section-heading"><h2><PawPrint size={17} /><span>街区相遇记录<wbr />（共 {logs.length} 条 · 已有 {neighborCount} 位邻居与 TA 相遇）</span></h2></div>
        {logs.length ? <ol className="timeline-list">
          {logs.map((log) => {
            const { icon: Icon, text } = logDetails[log.type];
            const time = log.observedAt ?? log.timestamp;
            return <li key={log.id}>
              <span className={`log-icon log-${log.type}`}><Icon size={16} /></span>
              <div className="log-body"><div className="log-top"><strong>{log.userName}</strong>
                <span>{log.commentOnly ? '弹幕' : text} · <time dateTime={time}>{relativeTime(time, now)}</time></span></div>
                <p>{log.comment}</p><small>{log.location}</small>
                {log.photo && <Photo className="log-photo" src={log.photo} alt={log.type === 'sighting' ? '目击线索照片' : '相遇实拍照片'} sizes="112px" />}
              </div>
            </li>;
          })}
        </ol> : <p className="empty-state">暂无街区相遇记录。</p>}
        <form className="comment-form" onSubmit={(event) => {
          event.preventDefault();
          if (comment.trim() && onComment(comment.trim())) setComment('');
        }}>
          <div className="chips">{quickComments.map((phrase) => <button key={phrase} type="button" className="chip"
            aria-pressed={comment === phrase} onClick={() => setComment(phrase)}>{phrase}</button>)}</div>
          <div className="comment-row"><input aria-label="写一句相遇弹幕" placeholder="写一句相遇弹幕" value={comment}
            onChange={(event) => setComment(event.target.value)} maxLength={100} />
            <button className="button secondary" disabled={!comment.trim()}>发布</button></div>
        </form>
      </section>

      <div className="fixed-bar detail-actions">
        {pet.category === 'stray' && <>
          <button className={`button ${pet.adoptable ? 'secondary' : 'green'}`} onClick={() => onSheet({ type: 'care', pet })}>
            <Droplets size={17} />投喂 / 换水记录
          </button>
          {pet.adoptable && <button className={`button ${canAdopt ? 'primary' : 'muted-button'}`}
            onClick={() => onSheet({ type: canAdopt ? 'adoption' : 'adoption_locked', pet })}>
            <Heart size={16} />{pet.adoptionSubmitted ? '已记录领养意向 ✓' : canAdopt ? '轻领养意向' : `再遇 ${2 - pet.myEncounterCount} 次亮起领养`}
          </button>}
        </>}
        {pet.category === 'lost' && <button className="button danger" onClick={() => onSheet({ type: 'sighting', pet })}>
          <MapPin size={17} />我看到它了！记录目击线索
        </button>}
        {pet.category === 'neighbor' && <button className="button blue" onClick={() => onSheet({ type: 'sitting', pet })}>
          <HeartHandshake size={18} />{neighborActionLabel}
        </button>}
      </div>
    </main>
  );
}
