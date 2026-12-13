'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Sparkles, X } from 'lucide-react';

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

  const totalMatched = apparelCount + accessoryCount;

  return (
    <div className="max-w-7xl w-full mx-auto px-6 sm:px-16 lg:px-32 pt-1 pb-0.5 flex justify-center relative z-20">
      <div className="w-fit max-w-full bg-white/75 backdrop-blur-md border border-stone-300/70 rounded-2xl md:rounded-full px-2.5 py-1 shadow-2xs flex flex-wrap items-center justify-center gap-1">
        <span className="inline-flex items-center gap-1 px-2 text-[10px] font-extrabold uppercase tracking-wider text-stone-500">
          <Sparkles className="w-3 h-3 text-[#9E211F]" />
          Hero
        </span>

        <button
          type="button"
          onClick={() => selectedHeroId && handleSelectHero(selectedHeroId)}
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
            !selectedHeroId
              ? 'bg-neutral-950 text-white'
              : 'text-neutral-600 hover:bg-stone-200/70'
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
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold transition cursor-pointer ${
                isSelected
                  ? 'bg-[#9E211F] text-white shadow-2xs'
                  : 'text-neutral-700 hover:bg-white hover:text-neutral-950'
              }`}
            >
              <span>{hero.name}</span>
              {isSelected && (
                <>
                  <span className="opacity-80">({totalMatched})</span>
                  <X className="w-2.5 h-2.5" />
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
