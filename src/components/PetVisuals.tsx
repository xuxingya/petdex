'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { PawPrint, Sparkles, Volume2, VolumeX } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { speak } from '@/lib/speech';
import type { GeneratedCard, PetSpecies } from '@/types/pet';

export function Photo({ src, alt, sizes = '400px', className = '' }: {
  src: string; alt: string; sizes?: string; className?: string;
}) {
  return <div className={`photo ${className}`}><Image src={src} alt={alt} fill sizes={sizes} unoptimized /></div>;
}

function CatSilhouette() {
  return (
    <svg viewBox="0 0 106 80" fill="currentColor" aria-hidden="true">
      <path d="M40 15 30 4q-3-3-4 2l-3 23q-4 8-2 16 2 10 15 15l-2 9h-2q-6 0-6 5 0 3 5 3h37q10 0 13-10 17 1 22-12 4-10-1-14-3-2-5 3-4 13-15 12-5-13-16-15 1-8-3-14L61 7q-1-5-4-2L47 15q-3-1-7 0Z" />
      <path d="M28 35q4-5 9 0m9 0q4-5 9 0" fill="none" stroke="var(--silhouette-eyes, #e8dbc7)" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function DogSilhouette() {
  return (
    <svg viewBox="0 0 106 80" fill="currentColor" aria-hidden="true">
      <path d="M25 14Q35 6 48 12q13-3 21 10 9 13 3 19-6 5-15-3l-2 11q18-1 24 14 15 2 19-12 2-5 5-2 3 3 0 11-5 13-22 13-3 5-11 5H31q-5 0-5-4 0-5 8-5l2-12Q22 55 20 43q-7 5-11-1-5-6 3-18 6-10 13-10Z" />
      <path d="M25 32q3-4 7 0m12 0q3-4 7 0m-15 6h6l-3 3v4m-5-1q5 5 10 0"
        fill="none" stroke="var(--silhouette-eyes, #e8dbc7)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PetSilhouette({ species }: { species: PetSpecies }) {
  if (species === 'dog') return <DogSilhouette />;
  if (species === 'cat') return <CatSilhouette />;
  return <PawPrint aria-hidden="true" />;
}

const speciesLabels: Record<PetSpecies, string> = { cat: '猫咪', dog: '狗狗', other: '毛孩' };

export function SpeciesTag({ species }: { species: PetSpecies }) {
  return <span className="status-pill neutral">{speciesLabels[species]}</span>;
}

export function Rarity({ rarity }: { rarity: GeneratedCard['rarity'] }) {
  return <span className={`rarity rarity-${rarity.toLowerCase()}`}>{rarity}</span>;
}

export function PetTraits({ card }: { card: GeneratedCard }) {
  const reducedMotion = useReducedMotion();
  return (
    <section className="paper traits">
      <div className="section-heading"><h2><Sparkles size={17} /> AI 趣味设定</h2><Rarity rarity={card.rarity} /></div>
      <p className="coat"><strong>{card.breed}</strong><br />{card.coatFeatures}</p>
      <div className="chips">{card.personalityTags.map((tag, index) => <span className="chip" key={`${tag}-${index}`}>{tag}</span>)}</div>
      <div className="skills">
        {card.skills.map((skill, index) => (
          <div key={`${skill.name}-${index}`} className={`skill skill-${index}`}>
            <div><span>{skill.name}</span><strong>{skill.power}</strong></div>
            <div className="meter" role="progressbar" aria-label={skill.name} aria-valuenow={skill.power}>
              <motion.span initial={{ width: reducedMotion ? `${skill.power}%` : 0 }} whileInView={{ width: `${skill.power}%` }}
                viewport={{ once: true }} transition={{ duration: reducedMotion ? 0 : 0.7, delay: index * 0.08 }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export interface VoiceOptions {
  muted: boolean;
  onMute: (muted: boolean) => void;
}

export function SoundToggle({ muted, onMute }: VoiceOptions) {
  const label = muted ? '取消静音' : '静音';
  const Icon = muted ? VolumeX : Volume2;
  return <button type="button" className="icon-button sound-toggle" aria-label={label} aria-pressed={muted}
    title={label} onClick={() => onMute(!muted)}><Icon size={17} /></button>;
}

export function VoiceControls({ line, muted, onMute, onReplay }: VoiceOptions & {
  line: string; onReplay?: () => void;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="voice-controls">
      <button className={`icon-button voice-button${playing && !muted ? ' speaking' : ''}`} aria-label="重播图鉴语音"
        title="重播图鉴语音" disabled={muted} onClick={() => {
          onReplay?.();
          setPlaying(speak(line, muted, () => setPlaying(false)));
        }}><Volume2 size={17} /></button>
      <SoundToggle muted={muted} onMute={(next) => {
        if (next) setPlaying(false);
        onMute(next);
      }} />
    </div>
  );
}
