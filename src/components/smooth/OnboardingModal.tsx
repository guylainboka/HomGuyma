import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  LocateFixed,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { SmoothAccent, SmoothConfig, WallpaperItem } from '../../types/smooth';
import { SmoothLogoMark } from './AppIcons';

interface OnboardingModalProps {
  open: boolean;
  config: SmoothConfig;
  wallpapers: WallpaperItem[];
  onUpdate: (patch: Partial<SmoothConfig>) => void;
  onRefreshWeather: (city: string) => void;
  onLocateWeather: () => void;
  onComplete: () => void;
}

const ACCENTS: Array<{ id: SmoothAccent; label: string; hex: string }> = [
  { id: 'violet', label: 'Violet', hex: '#7b68ee' },
  { id: 'blue', label: 'Azur', hex: '#2563eb' },
  { id: 'rose', label: 'Aurore', hex: '#d9467e' },
  { id: 'emerald', label: 'Sauge', hex: '#16a34a' },
  { id: 'amber', label: 'Ambre', hex: '#d97706' },
];

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  config,
  wallpapers,
  onUpdate,
  onRefreshWeather,
  onLocateWeather,
  onComplete,
}) => {
  const [step, setStep] = useState(0);
  const [nameInput, setNameInput] = useState(config.userName);
  const [cityInput, setCityInput] = useState(config.city);

  if (!open) return null;

  const starterWallpapers = wallpapers
    .filter((w) => w.remastered || w.id === 'auto')
    .slice(0, 6);

  const handleFinish = () => {
    // The first name is optional: without it the home panel simply shows the greeting.
    const cleanName = nameInput.trim();
    const cleanCity = cityInput.trim() || config.city || 'Paris';
    onUpdate({
      userName: cleanName,
      city: cleanCity,
      onboardingCompleted: true,
    });
    if (cleanCity !== config.city) {
      onRefreshWeather(cleanCity);
    }
    onComplete();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/38 backdrop-blur-[8px]"
      role="dialog"
      aria-modal="true"
      aria-label="Bienvenue sur HomGuyma"
    >
      <div className="smooth-glass w-full max-w-[540px] rounded-[30px] p-6 sm:p-7 animate-smooth-modal flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SmoothLogoMark className="w-6 h-6 shrink-0" />
            <span className="font-headline font-semibold text-[18px] smooth-text">
              HomGuyma
            </span>
          </div>
          <div className="flex items-center gap-1.5" aria-label={`Étape ${step + 1} sur 3`}>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step ? 'w-6' : 'w-1.5 opacity-35'
                }`}
                style={{ backgroundColor: 'var(--smooth-accent)' }}
              />
            ))}
          </div>
        </div>

        {/* Step 0: Identity & Live City */}
        {step === 0 && (
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="font-headline font-semibold text-[24px] leading-tight smooth-text">
                Bienvenue dans votre bureau en verre
              </h2>
              <p className="text-[13.5px] smooth-dim mt-1.5 leading-relaxed">
                Personnalisez HomGuyma en quelques secondes. Tout est sauvegardé localement et modifiable à tout moment.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold smooth-text">Votre prénom</span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex. Guylain"
                  className="w-full px-3.5 py-2.5 rounded-[14px] smooth-well border border-[var(--smooth-line)] text-[13.5px] smooth-text placeholder:text-[var(--smooth-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--smooth-accent)]/50"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-semibold smooth-text">
                  Ville pour la météo en direct
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="Ex. Paris, Kinshasa, Montréal..."
                    className="flex-1 px-3.5 py-2.5 rounded-[14px] smooth-well border border-[var(--smooth-line)] text-[13.5px] smooth-text placeholder:text-[var(--smooth-faint)] focus:outline-none focus:ring-2 focus:ring-[var(--smooth-accent)]/50"
                  />
                  <button
                    type="button"
                    onClick={onLocateWeather}
                    title="Utiliser ma position"
                    className="h-[42px] px-3.5 rounded-[14px] smooth-card hover:bg-[var(--smooth-card-hover)] flex items-center gap-1.5 text-[12px] font-medium smooth-text cursor-pointer shrink-0"
                  >
                    <LocateFixed className="w-4 h-4" />
                    <span className="hidden sm:inline">Auto</span>
                  </button>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* Step 1: Theme & Accent */}
        {step === 1 && (
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="font-headline font-semibold text-[22px] leading-tight smooth-text">
                Choisissez votre ambiance
              </h2>
              <p className="text-[13px] smooth-dim mt-1">
                Sélectionnez le style de verre et la couleur d’accent principale.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {([
                { id: 'light' as const, label: 'Verre Clair', desc: 'Lumineux & épuré', Icon: Sun },
                { id: 'dark' as const, label: 'Verre Sombre', desc: 'Profond & contrasté', Icon: Moon },
              ]).map(({ id, label, desc, Icon }) => {
                const active = config.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdate({ theme: id })}
                    className={`rounded-[18px] p-4 text-left smooth-card transition-all cursor-pointer flex flex-col gap-2 ${
                      active
                        ? 'ring-2 ring-[var(--smooth-accent)] shadow-md'
                        : 'hover:bg-[var(--smooth-card-hover)]'
                    }`}
                  >
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center"
                      style={
                        active
                          ? { backgroundColor: 'var(--smooth-accent)', color: 'var(--smooth-on-accent)' }
                          : { backgroundColor: 'var(--smooth-track)' }
                      }
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-[13.5px] font-semibold smooth-text">{label}</div>
                      <div className="text-[11.5px] smooth-dim">{desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="smooth-card rounded-[16px] p-3.5 flex items-center justify-between gap-3">
              <span className="text-[13px] font-semibold smooth-text">Couleur d’accent</span>
              <div className="flex items-center gap-2.5">
                {ACCENTS.map((acc) => {
                  const active = config.accent === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      title={acc.label}
                      aria-label={acc.label}
                      onClick={() => onUpdate({ accent: acc.id })}
                      style={{ backgroundColor: acc.hex }}
                      className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                        active
                          ? 'ring-2 ring-[var(--smooth-text)] ring-offset-2 ring-offset-transparent scale-110'
                          : 'hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Starter Wallpaper & Glass Blur */}
        {step === 2 && (
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="font-headline font-semibold text-[22px] leading-tight smooth-text">
                Votre premier fond d’écran
              </h2>
              <p className="text-[13px] smooth-dim mt-1">
                Choisissez un fond retouché HD ou importez vos propres photos ensuite dans Paramètres.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {starterWallpapers.map((wp) => {
                const active = config.wallpaperId === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onUpdate({ wallpaperId: wp.id })}
                    className={`relative aspect-[16/10] rounded-[12px] overflow-hidden cursor-pointer border transition-all ${
                      active
                        ? 'ring-2 ring-[var(--smooth-accent)] border-transparent shadow-md'
                        : 'border-[var(--smooth-line)] hover:scale-[1.02]'
                    }`}
                  >
                    <img
                      src={wp.src}
                      alt={wp.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {active && (
                      <span
                        className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center shadow"
                        style={{
                          backgroundColor: 'var(--smooth-accent)',
                          color: 'var(--smooth-on-accent)',
                        }}
                      >
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 px-2 py-1 bg-gradient-to-t from-black/75 to-transparent">
                      <span className="text-[10px] font-semibold text-white truncate block">
                        {wp.title}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="smooth-card rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[12px] smooth-dim">
                <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--smooth-accent)' }} />
                <span>Flou gaussien d’arrière-plan</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={1}
                  value={config.wallpaperBlur}
                  onChange={(e) => onUpdate({ wallpaperBlur: Number(e.target.value) })}
                  className="smooth-scrubber w-24"
                  style={{
                    background: `linear-gradient(to right, var(--smooth-accent) ${(config.wallpaperBlur / 20) * 100}%, rgba(128,128,140,0.28) ${(config.wallpaperBlur / 20) * 100}%)`,
                  }}
                />
                <span className="font-mono text-[11px] smooth-text w-9 text-right tabular-nums">
                  {config.wallpaperBlur} px
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t smooth-divider">
          <button
            type="button"
            onClick={step === 0 ? handleFinish : () => setStep((s) => s - 1)}
            className="px-3.5 py-2 rounded-full text-[12.5px] font-medium smooth-dim hover:smooth-text hover:bg-[var(--smooth-well)] transition-colors cursor-pointer"
          >
            {step === 0 ? 'Passer' : 'Retour'}
          </button>

          {step < 2 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[13px] font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              style={{
                backgroundColor: 'var(--smooth-accent)',
                color: 'var(--smooth-on-accent)',
              }}
            >
              <span>Continuer</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-[13px] font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
              style={{
                backgroundColor: 'var(--smooth-accent)',
                color: 'var(--smooth-on-accent)',
              }}
            >
              <Check className="w-4 h-4" />
              <span>Lancer HomGuyma</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
