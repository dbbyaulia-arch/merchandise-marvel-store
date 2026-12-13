'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Sparkles, Check, X } from 'lucide-react';

export const MARVEL_HEROES = [
  {
    id: 'spider-man',
    name: 'Spider-Man',
    keywords: ['spider-man', 'spiderman', 'spider man', 'peter parker', 'miles', 'venom'],
  },
  {
    id: 'iron-man',
    name: 'Iron Man',
    keywords: ['iron man', 'ironman', 'tony stark', 'stark', 'war machine'],
  },
  {
    id: 'captain-america',
    name: 'Captain America',
    keywords: ['captain america', 'steve rogers', 'shield', 'perisai', 'winter soldier'],
  },
  {
    id: 'thor',
    name: 'Thor',
    keywords: ['thor', 'mjolnir', 'stormbreaker', 'asgard', 'loki', 'odin'],
  },
  {
    id: 'avengers',
    name: 'Avengers',
    keywords: ['avengers', 'avenger', 'endgame', 'infinity', 'thanos', 'hulk', 'black widow'],
  },
  {
    id: 'deadpool',
    name: 'Deadpool',
    keywords: ['deadpool', 'wade wilson', 'wolverine', 'x-men', 'xmen'],
  },
  {
    id: 'doctor-strange',
    name: 'Doctor Strange',
    keywords: ['doctor strange', 'strange', 'multiverse', 'wanda', 'scarlet witch'],
  },
  {
    id: 'black-panther',
    name: 'Black Panther',
    keywords: ['black panther', 'wakanda', 'tchalla', 'shuri'],
  },
];

export default function FavoriteHeroSelector({
  onHeroChange,
  apparelCount = 0,
  accessoryCount = 0,
}) {
  const [selectedHeroId, setSelectedHeroId] = useState(null);
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const initHeroPreference = async () => {
      const localHero = localStorage.getItem('marvel_favorite_hero');
      if (localHero) {
        setSelectedHeroId(localHero);
        if (onHeroChange) onHeroChange(localHero);
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData?.session?.user;
      if (!user) return;

      setUserId(user.id);
      const { data: profile } = await supabase
        .from('profiles')
        .select('favorite_hero')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.favorite_hero) {
        setSelectedHeroId(profile.favorite_hero);
        localStorage.setItem('marvel_favorite_hero', profile.favorite_hero);
        if (onHeroChange) onHeroChange(profile.favorite_hero);
      } else if (localHero) {
        await supabase
          .from('profiles')
          .update({ favorite_hero: localHero })
          .eq('id', user.id);
      }
    };

    initHeroPreference();
  }, []);

  const handleSelectHero = async (heroId) => {
    const nextHeroId = selectedHeroId === heroId ? null : heroId;
    setSelectedHeroId(nextHeroId);

    if (nextHeroId) {
      localStorage.setItem('marvel_favorite_hero', nextHeroId);
    } else {
      localStorage.removeItem('marvel_favorite_hero');
    }

    if (onHeroChange) onHeroChange(nextHeroId);

    if (userId) {
      await supabase
        .from('profiles')
        .update({ favorite_hero: nextHeroId })
        .eq('id', userId);
    }
  };

  const activeHero = MARVEL_HEROES.find((h) => h.id === selectedHeroId) || null;

  return (
    <div className="max-w-7xl w-full mx-auto px-6 sm:px-16 lg:px-32 pt-1.5 pb-1 relative z-20">
      <div className="w-full overflow-hidden bg-white/80 backdrop-blur-md border border-stone-300/75 rounded-2xl xl:rounded-full px-3.5 py-2 shadow-2xs flex flex-col xl:flex-row xl:items-center justify-between gap-2">
        {/* Label Kiri */}
        <div className="flex items-center justify-between xl:justify-start gap-2 shrink-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#9E211F] shrink-0" />
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-neutral-900">
              {activeHero ? `Fans ${activeHero.name}` : 'Filter Hero'}
            </span>
          </div>

          {activeHero && (
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#9E211F]/10 text-[#9E211F] whitespace-nowrap">
              {apparelCount} Pakaian • {accessoryCount} Aksesoris
            </span>
          )}
        </div>

        {/* Daftar Pil Karakter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 xl:pb-0">
          <button
            type="button"
            onClick={() => handleSelectHero(selectedHeroId)}
            className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition cursor-pointer border ${
              !selectedHeroId
                ? 'bg-neutral-950 text-white border-neutral-950'
                : 'bg-white/80 hover:bg-white text-neutral-700 border-stone-300/80'
            }`}
          >
            Semua
          </button>

          {MARVEL_HEROES.map((hero) => {
            const isSelected = selectedHeroId === hero.id;
            return (
              <button
                key={hero.id}
                type="button"
                onClick={() => handleSelectHero(hero.id)}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition cursor-pointer border ${
                  isSelected
                    ? 'bg-[#9E211F] text-white border-[#9E211F] shadow-2xs'
                    : 'bg-white/80 hover:bg-white text-neutral-800 border-stone-300/80 hover:border-neutral-950'
                }`}
              >
                {isSelected && <Check className="w-3 h-3" />}
                {hero.name}
              </button>
            );
          })}

          {activeHero && (
            <button
              type="button"
              onClick={() => handleSelectHero(activeHero.id)}
              title="Reset Filter Hero"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-stone-100 hover:bg-stone-200 text-neutral-800 border border-stone-300 whitespace-nowrap transition cursor-pointer"
            >
              <X className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}