"use client";
import { useEffect, useMemo, useRef } from "react";
import { audioClips } from "@/lib/audio.generated";
import { clipsOf } from "@/lib/speech";
import { useAppState } from "@/lib/store";
import { SpeakerIcon } from "./icons";
import { OvozIkon } from "./qismlar";

const ready = new Set(audioClips);
let playing: HTMLAudioElement | null = null;
let turn = 0;

export function stopSpeech() {
  turn++;
  playing?.pause();
  playing = null;
}

async function play(ids: string[]) {
  stopSpeech();
  const mine = turn;
  for (const id of ids) {
    if (mine !== turn) return;
    const audio = new Audio(`/audio/${id}.mp3`);
    playing = audio;
    await new Promise<void>((done) => {
      audio.onended = audio.onerror = audio.onpause = () => done();
      audio.play().catch(() => done()); // brauzer birinchi teginishgacha ruxsat bermasligi mumkin
    });
  }
}

function useOvoz(text: string, auto?: boolean) {
  const ids = useMemo(() => clipsOf(text).map((c) => c.id), [text]);
  const has = ids.length > 0 && ids.every((id) => ready.has(id));
  const sound = useAppState()?.sound ?? false;
  const first = useRef(auto);
  first.current = auto;
  useEffect(() => {
    if (has && first.current && sound) void play(ids);
    return stopSpeech;
  }, [has, ids, sound]);
  return { has, oqi: () => void play(ids) };
}

/** Yangi dizayndagi ovoz tugmasi. Yozuvi hali yo‘q bo‘lsa, "hali bosilmaydigan" ko‘rinishda turadi. */
export function Ovoz({ text, auto, kok }: { text: string; auto?: boolean; kok?: boolean }) {
  const { has, oqi } = useOvoz(text, auto);
  return (
    <button type="button" className={`kichik-tugma kichik-tugma--ovoz bosiladi ${kok ? "kichik-tugma--kok" : ""}`} disabled={!has} aria-label={has ? "Ovozini eshitish" : "Ovozi hali yozilmagan"} onClick={oqi}>
      <OvozIkon />
    </button>
  );
}

/** Ovoz tugmasi. Matnning biror bo‘lagi yozilmagan bo‘lsa, tugma ko‘rinmaydi. */
export function Speak({ text, auto }: { text: string; auto?: boolean }) {
  const { has, oqi } = useOvoz(text, auto);
  if (!has) return null;
  return (
    <button type="button" className="tugma tugma--tilla !px-3" aria-label="Ovoz chiqarib o‘qish" onClick={oqi}>
      <SpeakerIcon />
    </button>
  );
}
