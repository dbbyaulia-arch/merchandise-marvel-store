'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Sparkles, Check, RotateCcw } from 'lucide-react';

export const MARVEL_HEROES = [
  {
    id: 'spider-man',
    name: 'Spider-Man',
    tagline: 'Koleksi Web-Slinger & Miles Morales',
    keywords: ['spider-man', 'spiderman', 'spider man', 'peter parker', 'miles', 'venom'],
  },
  {
    id: 'iron-man',
    name: 'Iron Man',
    tagline: 'Armor Stark Industries & Arc Reactor',
    keywords: ['iron man', 'ironman', 'tony stark', 'stark', 'war machine'],
  },
  {
    id: 'captain-america',
    name: 'Captain America',
    tagline: 'Perisai Vibranium & First Avenger',
    keywords: ['captain america', 'steve rogers', 'shield', 'perisai', 'winter soldier'],
  },
  {
    id: 'thor',
    name: 'Thor',
    tagline: 'Mjolnir, Stormbreaker & Asgard',
    keywords: ['thor', 'mjolnir', 'asgard', 'loki', 'odin'],
  },
  {
    id: 'avengers',
    name: 'Avengers',
    tagline: 'Earth’s Mightiest Heroes',
    keywords: ['avengers', 'avenger', 'endgame', 'infinity', 'thanos', 'hulk', 'black widow'],
  },
  {
    id: 'deadpool',
    name: 'Deadpool',
    tagline: 'Merc with a Mouth & Wolverine',
    keywords: ['deadpool', 'wade wilson', 'wolverine', 'x-men', 'xmen'],
  },
  {
    id: 'doctor-strange',
    name: 'Doctor Strange',
    tagline: 'Multiverse & Sanctum Sanctorum',
    keywords: ['doctor strange', 'strange', 'multiverse', 'wanda', 'scarlet witch'],
  },
  {
    id: 'black-panther',
    name: 'Black Panther',
    tagline: 'Wakanda Forever',
    keywords: ['black panther', 'wakanda', 'tchalla', 'shuri'],
  },
];

export default function FavoriteHeroSelector({ onHeroChange }) {
  const [selectedHeroId, setSelectedHeroId] = useState(null);
  const [userId, setUserId] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const initHeroPreference = async () => {
      const localHero = localStorage.getItem('marvel_favorite_hero');
      if (localHero) {
        setSelectedHeroId(localHero);
        if (onHeroChange) {
          onHeroChange(MARVEL_HEROES.find((h) => h.id === localHero) || null);
        }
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
        if (onHeroChange) {
          onHeroChange(MARVEL_HEROES.find((h) => h.id === profile.favorite_hero) || null);
        }
      } else if (localHero) {
        // Sinkronkan pilihan tamu ke akun saat user baru login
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

    if (onHeroChange) {
      onHeroChange(MARVEL_HEROES.find((h) => h.id === nextHeroId) || null);
    }

    if (userId) {
      setSaving(true);
      await supabase
        .from('profiles')
        .update({ favorite_hero: nextHeroId })
        .eq('id', userId);
      setSaving(false);
    }
  };

  const activeHero = MARVEL_HEROES.find((h) => h.id === selectedHeroId) || null;

  return (
    <div className="bg-[#FAF9F6] border border-stone-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#9E211F]" />
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-neutral-950">
              {activeHero
                ? `Mode Fans ${activeHero.name} Aktif`
                : 'Pilih Hero Marvel Favoritmu'}
            </h2>
            <p className="text-xs text-stone-500">
              {activeHero
                ? `${activeHero.tagline} — Katalog otomatis memprioritaskan koleksi ${activeHero.name}.`
                : 'Personalisasi tampilan showroom agar koleksi hero favoritmu muncul paling atas.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {saving && (
            <span className="text-[11px] font-semibold text-stone-500">Menyimpan...</span>
          )}
          {activeHero && (
            <button
              type="button"
              onClick={() => handleSelectHero(activeHero.id)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-stone-100 border border-stone-300 text-neutral-800 text-[11px] font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Pilihan
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {MARVEL_HEROES.map((hero) => {
          const isSelected = selectedHeroId === hero.id;
          return (
            <button
              key={hero.id}
              type="button"
              onClick={() => handleSelectHero(hero.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition cursor-pointer border ${
                isSelected
                  ? 'bg-[#9E211F] text-white border-[#9E211F] shadow-sm'
                  : 'bg-white text-neutral-800 border-stone-300 hover:border-neutral-950'
              }`}
            >
              {isSelected && <Check className="w-3.5 h-3.5" />}
              {hero.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}