import React, { useState } from 'react';
import { Check, Gem, Lock, Sparkles, Store, X } from 'lucide-react';
import {
  CatalogItem,
  SHOP_ACCESSORIES,
  SHOP_GLASSES,
  SHOP_HATS,
  SHOP_SKINS,
  SHOP_SPECIES,
} from '../../data/gameContent';
import { KiboCompanionWidget } from '../../three/KiboCompanionWidget';
import { PetCustomization, PetReaction } from '../../types/game';
import { soundEngine } from '../../utils/soundEffects';
import { ToyButton } from '../ui/ToyButton';

interface Props {
  customization: PetCustomization;
  unlockedItems: string[];
  gems: number;
  calmMotion: boolean;
  devMode?: boolean;
  onUpdateCustomization: (next: PetCustomization) => void;
  onPurchaseWithGems: (itemId: string, gemCost: number, patch: Partial<PetCustomization>) => void;
  onOpenArmario?: () => void;
  onClose: () => void;
}

type ShopTabId = 'species' | 'skin' | 'hat' | 'glasses' | 'accessory';

export const ShopModal: React.FC<Props> = ({
  customization,
  unlockedItems,
  gems,
  calmMotion,
  devMode = false,
  onUpdateCustomization,
  onPurchaseWithGems,
  onOpenArmario,
  onClose,
}) => {
  const [tab, setTab] = useState<ShopTabId>('species');
  const [reaction, setReaction] = useState<PetReaction>('admire');
  const [reactionTrigger, setReactionTrigger] = useState(0);
  const [statusMsg, setStatusMsg] = useState(
    '¡Bienvenido a la Tienda de Gemas! Prueba al Gato Neko y cosméticos exclusivos.'
  );

  const tabs: { id: ShopTabId; label: string }[] = [
    { id: 'species', label: '🐱 Mascotas' },
    { id: 'skin', label: '🎨 Pelajes' },
    { id: 'hat', label: '🎩 Sombreros' },
    { id: 'glasses', label: '🕶️ Lentes' },
    { id: 'accessory', label: '🎸 Accesorios' },
  ];

  const items: CatalogItem[] =
    tab === 'species'
      ? SHOP_SPECIES
      : tab === 'skin'
      ? SHOP_SKINS
      : tab === 'hat'
      ? SHOP_HATS
      : tab === 'glasses'
      ? SHOP_GLASSES
      : SHOP_ACCESSORIES;

  const currentVal = customization[tab];

  const triggerReaction = (r: PetReaction, msg: string) => {
    setReaction(r);
    setReactionTrigger((n) => n + 1);
    setStatusMsg(msg);
  };

  const handleSelectItem = (item: CatalogItem) => {
    const key = `${tab}:${item.id}`;
    const isUnlocked = devMode || item.cost === 0 || unlockedItems.includes(key);
    const patch: Partial<PetCustomization> = { [tab]: item.id };
    if (tab === 'skin' && item.id === 'golden_dog') {
      patch.species = 'dog';
    }
    if (isUnlocked) {
      soundEngine.playUiClick();
      onUpdateCustomization({ ...customization, ...patch });
      triggerReaction(
        'admire',
        tab === 'species' && item.id === 'neko'
          ? '¡Miau! ¡Ahora exploras con el Gato Neko Rayado!'
          : tab === 'species' && item.id === 'dog'
          ? '¡Guau! ¡Ahora exploras con el Perrito Aventurero!'
          : tab === 'species' && item.id === 'sheep'
          ? '¡Beee! ¡Ahora exploras con la Oveja Esponjosa!'
          : tab === 'skin' && item.id === 'golden_dog'
          ? '¡WOW! ¡Equipaste la skin exclusiva Perro Dorado Supremo 24K!'
          : `¡Qué increíble luce ${item.label} en ${customization.name}!`
      );
    } else if (gems >= item.cost) {
      soundEngine.playUnlock();
      onPurchaseWithGems(key, item.cost, patch);
      triggerReaction(
        'excited',
        `¡Compraste ${item.label} por ${item.cost} 💎! ¡Gira a tu mascota para admirarlo!`
      );
    } else {
      soundEngine.playGentleOops();
      triggerReaction(
        'oops',
        `Te faltan ${item.cost - gems} 💎. ¡Recoge gemas en el parque, salta en el trampolín o completa misiones!`
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-4xl rounded-3xl border-4 border-cyan-400 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Store className="w-6 h-6" />
            <h2 className="text-xl sm:text-2xl font-extrabold">Tienda Exclusiva de Gemas</h2>
            {devMode && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-amber-950 text-xs font-black">
                🛠️ Modo Dev
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <div className="bg-cyan-950/35 text-white border-2 border-cyan-200 px-3.5 py-1 rounded-xl font-extrabold text-sm flex items-center gap-1.5 tabular-nums shadow-sm">
              <Gem className="w-4 h-4 text-cyan-200" />
              {gems} 💎
            </div>
            {onOpenArmario && (
              <ToyButton color="amber" size="sm" onClick={onOpenArmario}>
                <Sparkles className="w-4 h-4" />
                Armario ⭐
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
          <div className="md:col-span-5 flex flex-col items-center gap-4 bg-cyan-50 rounded-3xl p-5 border-2 border-b-4 border-cyan-200">
            <KiboCompanionWidget
              customization={customization}
              reaction={reaction}
              reactionTrigger={reactionTrigger}
              calmMotion={calmMotion}
              size="lg"
              message={statusMsg}
              onTapPet={() => {
                soundEngine.playPetGiggle();
                triggerReaction('admire', `¡${customization.name} está listo para estrenar look!`);
              }}
            />
            <div className="w-full bg-white rounded-2xl border-2 border-cyan-200 p-3 text-xs font-bold text-slate-700 leading-relaxed">
              <div className="font-extrabold text-cyan-800 mb-1 flex items-center gap-1">
                <Gem className="w-4 h-4 text-cyan-600" />
                ¿Cómo ganar más Gemas 💎?
              </div>
              <ul className="space-y-0.5 text-[11px] sm:text-xs">
                <li>• Completa retos de Mates, Inglés, Planetas o Cuerpo (+6 a +15 💎)</li>
                <li>• Recoge diamantes cian flotantes en el parque (+2 💎)</li>
                <li>• Salta alto en el trampolín del parque (+1 💎)</li>
                <li>• Completa dibujos guiados en Estudio de Arte (+6 a +10 💎)</li>
              </ul>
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
                    onClick={() => handleSelectItem(item)}
                    className={`p-3.5 rounded-2xl border-2 border-b-[5px] text-left flex items-center justify-between gap-3 transition-all cursor-pointer active:border-b-2 active:translate-y-[3px] shadow-sm ${
                      equipped
                        ? 'bg-emerald-50 border-emerald-500'
                        : unlocked
                        ? 'bg-white hover:bg-cyan-50 border-slate-300'
                        : 'bg-cyan-50/70 hover:bg-cyan-100 border-cyan-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-10 h-10 rounded-xl border-2 border-white shadow-md shrink-0 flex items-center justify-center text-base"
                        style={{
                          background: `radial-gradient(circle at 30% 30%, #ffffff88, ${
                            item.color ?? '#06B6D4'
                          })`,
                        }}
                      >
                        {tab === 'species'
                          ? item.id === 'neko'
                            ? '🐱'
                            : item.id === 'dog'
                            ? '🐶'
                            : item.id === 'sheep'
                            ? '🐑'
                            : '🦜'
                          : null}
                      </span>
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
                        <div className="text-xs font-bold text-slate-500 line-clamp-2">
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
                        <span className="text-xs font-extrabold text-cyan-800 bg-cyan-100 border border-cyan-300 px-2.5 py-1 rounded-xl">
                          Usar
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-cyan-950 bg-cyan-300 border border-cyan-500 px-2.5 py-1 rounded-xl tabular-nums">
                          <Lock className="w-3.5 h-3.5" />
                          {item.cost} 💎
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
