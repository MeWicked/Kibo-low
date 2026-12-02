import React, { useState } from 'react';
import { Check, Lock, Sparkles, Star, Store, X } from 'lucide-react';
import {
  PET_ACCESSORIES,
  PET_GLASSES,
  PET_HATS,
  PET_SKINS,
  WORLD_THEMES,
} from '../../data/gameContent';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { PetCustomization, PetReaction } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';
import { validatePetName } from '../../utils/validation';
import { ToyButton } from '../ui/ToyButton';

interface Props {
  customization: PetCustomization;
  unlockedItems: string[];
  stars: number;
  gems?: number;
  calmMotion: boolean;
  devMode?: boolean;
  onUpdateCustomization: (next: PetCustomization) => void;
  onUnlockAndEquip: (itemId: string, cost: number, patch: Partial<PetCustomization>) => void;
  onOpenShop?: () => void;
  onClose: () => void;
}

type TabId = 'skin' | 'hat' | 'glasses' | 'accessory' | 'worldTheme';

export const CustomizeModal: React.FC<Props> = ({
  customization,
  unlockedItems,
  stars,
  gems = 0,
  calmMotion,
  devMode = false,
  onUpdateCustomization,
  onUnlockAndEquip,
  onOpenShop,
  onClose,
}) => {
  const [tab, setTab] = useState<TabId>('skin');
  const [reaction, setReaction] = useState<PetReaction>('admire');
  const [reactionTrigger, setReactionTrigger] = useState(0);
  const [nameDraft, setNameDraft] = useState<string>(customization.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState(
    '¡Desliza a Lumi para girarlo y admirar cada prenda!'
  );

  const tabs: { id: TabId; label: string }[] = [
    { id: 'skin', label: 'Colores' },
    { id: 'hat', label: 'Sombreros' },
    { id: 'glasses', label: 'Lentes' },
    { id: 'accessory', label: 'Alas y Mochila' },
    { id: 'worldTheme', label: 'Mundo 3D' },
  ];

  const items =
    tab === 'skin'
      ? PET_SKINS
      : tab === 'hat'
      ? PET_HATS
      : tab === 'glasses'
      ? PET_GLASSES
      : tab === 'accessory'
      ? PET_ACCESSORIES
      : WORLD_THEMES;

  const currentVal = customization[tab];

  const triggerReaction = (r: PetReaction, msg: string) => {
    setReaction(r);
    setReactionTrigger((n) => n + 1);
    setStatusMsg(msg);
  };

  const handleSelectItem = (id: string, cost: number, label: string) => {
    const key = `${tab}:${id}`;
    const isUnlocked = devMode || cost === 0 || unlockedItems.includes(key);
    const patch: Partial<PetCustomization> = { [tab]: id };
    if (tab === 'skin' && id === 'golden_dog') {
      patch.species = 'dog';
    }
    if (isUnlocked) {
      soundEngine.playUiClick();
      onUpdateCustomization({ ...customization, ...patch });
      triggerReaction('admire', `¡Qué increíble se ve ${label} en ${customization.name}!`);
    } else if (stars >= cost) {
      soundEngine.playUnlock();
      onUnlockAndEquip(key, cost, patch);
      triggerReaction('admire', `¡Estrenando ${label}! ¡Gira y admira el nuevo look!`);
    } else {
      soundEngine.playGentleOops();
      triggerReaction('oops', `Necesitas ${cost - stars} estrellas más. ¡Juega una lección!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-3xl border-4 border-sky-300 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-sky-500 to-indigo-600 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Armario y Mundo 3D</h2>
            {devMode && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-amber-950 text-xs font-black">
                🛠️ Modo Dev
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <div className="bg-amber-300 text-slate-950 border-2 border-amber-500 px-3 py-1 rounded-xl font-extrabold text-sm flex items-center gap-1.5 tabular-nums shadow-sm">
              <Star className="w-4 h-4 fill-amber-500 text-amber-700" />
              {stars}
            </div>
            {onOpenShop && (
              <ToyButton color="emerald" size="sm" onClick={onOpenShop}>
                <Store className="w-4 h-4" />
                Tienda ({gems} 💎)
              </ToyButton>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="p-2 rounded-xl bg-white/20 hover:bg-white/30 cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6 overflow-y-auto">
          <div className="md:col-span-5 flex flex-col items-center gap-4 bg-sky-50 rounded-3xl p-5 border-2 border-b-4 border-sky-200">
            <KiboCompanionWidget
              customization={customization}
              reaction={reaction}
              reactionTrigger={reactionTrigger}
              calmMotion={calmMotion}
              size="lg"
              message={statusMsg}
              onTapPet={() => {
                soundEngine.playPetGiggle();
                triggerReaction('admire', `¡${customization.name} modela su estilo genial!`);
              }}
            />
            <div className="w-full">
              <label htmlFor="pet-name-input" className="block text-xs font-extrabold text-slate-600 mb-1">
                Nombre de tu Mascota (2–14 letras):
              </label>
              <input
                id="pet-name-input"
                type="text"
                maxLength={14}
                value={nameDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setNameDraft(raw);
                  const check = validatePetName(raw);
                  if (check.valid) {
                    setNameError(null);
                    onUpdateCustomization({ ...customization, name: check.sanitized });
                  } else {
                    setNameError(check.error ?? 'Nombre no válido');
                  }
                }}
                onBlur={() => {
                  const check = validatePetName(nameDraft);
                  if (!check.valid) {
                    setNameDraft(customization.name);
                    setNameError(null);
                  } else {
                    setNameDraft(check.sanitized);
                  }
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl bg-white border-2 font-extrabold text-slate-900 focus:outline-none ${
                  nameError ? 'border-rose-500 focus:border-rose-600' : 'border-sky-300 focus:border-sky-500'
                }`}
              />
              {nameError && (
                <p className="mt-1.5 text-xs font-extrabold text-rose-600" role="alert">
                  {nameError}
                </p>
              )}
            </div>

            <div className="w-full space-y-2">
              <div className="text-xs font-extrabold text-slate-600">Elige tu Personaje:</div>
              <div className="w-full flex flex-wrap gap-2">
                <ToyButton
                  color={customization.species === 'lumi' ? 'sky' : 'white'}
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    onUpdateCustomization({ ...customization, species: 'lumi' });
                    triggerReaction('admire', '¡Volviste con Lumi Loro!');
                  }}
                >
                  🦜 Loro
                </ToyButton>
                <ToyButton
                  color={customization.species === 'dog' ? 'amber' : 'white'}
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    onUpdateCustomization({ ...customization, species: 'dog' });
                    triggerReaction('admire', '¡Guau! ¡Cambiaste al Perrito Aventurero!');
                  }}
                >
                  🐶 Perrito
                </ToyButton>
                <ToyButton
                  color={customization.species === 'sheep' ? 'amber' : 'white'}
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    onUpdateCustomization({ ...customization, species: 'sheep' });
                    triggerReaction('admire', '¡Beee! ¡Cambiaste a la Oveja Esponjosa!');
                  }}
                >
                  🐑 Oveja
                </ToyButton>
                {devMode || unlockedItems.includes('species:neko') ? (
                  <ToyButton
                    color={customization.species === 'neko' ? 'amber' : 'white'}
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      onUpdateCustomization({ ...customization, species: 'neko' });
                      triggerReaction('admire', '¡Miau! ¡Cambiaste al Gato Neko!');
                    }}
                  >
                    🐱 Neko
                  </ToyButton>
                ) : (
                  onOpenShop && (
                    <ToyButton
                      color="emerald"
                      size="sm"
                      onClick={() => {
                        soundEngine.playUiClick();
                        onOpenShop();
                      }}
                    >
                      🐱 💎
                    </ToyButton>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {tabs.map((t) => (
                <ToyButton
                  key={t.id}
                  color={tab === t.id ? 'sky' : 'slate'}
                  size="sm"
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </ToyButton>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {items.map((item) => {
                const key = `${tab}:${item.id}`;
                const unlocked = devMode || item.cost === 0 || unlockedItems.includes(key);
                const equipped = currentVal === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectItem(item.id, item.cost, item.label)}
                    className={`p-3.5 rounded-2xl border-2 border-b-[5px] text-left flex items-center justify-between gap-3 transition-all cursor-pointer active:border-b-2 active:translate-y-[3px] shadow-sm ${
                      equipped
                        ? 'bg-emerald-50 border-emerald-500'
                        : unlocked
                        ? 'bg-white hover:bg-sky-50 border-slate-300'
                        : 'bg-amber-50 hover:bg-amber-100 border-amber-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl border-2 border-white shadow-md shrink-0"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, #ffffff88, ${
                            item.color ?? '#94A3B8'
                          })`,
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-extrabold text-sm text-slate-900 truncate">
                            {item.label}
                          </span>
                          {item.badge && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-200 text-amber-950 text-[10px] font-black leading-none shrink-0">
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-500 truncate">
                          {item.description}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {equipped ? (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-white bg-emerald-500 px-2.5 py-1 rounded-xl shadow-sm">
                          <Check className="w-4 h-4" />
                          Puesto
                        </span>
                      ) : unlocked ? (
                        <span className="text-xs font-extrabold text-sky-800 bg-sky-100 border border-sky-300 px-2.5 py-1 rounded-xl">
                          Usar
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-950 bg-amber-300 border border-amber-500 px-2.5 py-1 rounded-xl tabular-nums">
                          <Lock className="w-3.5 h-3.5" />
                          {item.cost} ⭐
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
