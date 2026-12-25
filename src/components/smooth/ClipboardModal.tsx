import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  FileText,
  Globe,
  KeyRound,
  Link2,
  Pin,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ClipFilter, StashClipItem } from '../../types/smooth';
import { SpatialImage } from '../ui/SpatialImage';

interface ClipboardModalProps {
  open: boolean;
  clips: StashClipItem[];
  onClose: () => void;
  onPaste: (item: StashClipItem) => void;
  onCopy: (item: StashClipItem) => void;
  onTogglePin: (id: string) => void;
  onDelete: (id: string) => void;
}

export const ClipboardModal: React.FC<ClipboardModalProps> = ({
  open,
  clips,
  onClose,
  onPaste,
  onCopy,
  onTogglePin,
  onDelete,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ClipFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('c4');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clips.filter((item) => {
      if (filter === 'pictures' && item.kind !== 'picture') return false;
      if (filter === 'texts' && !['text', 'code', 'link', 'color'].includes(item.kind)) return false;
      if (filter === 'files' && item.kind !== 'file') return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.value.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
      );
    });
  }, [clips, filter, query]);

  const selected = useMemo(
    () => filtered.find((c) => c.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' && selected) {
        if (e.ctrlKey || e.metaKey) onCopy(selected);
        else onPaste(selected);
      } else if (e.key === 'Delete' && selected) {
        onDelete(selected.id);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && selected) {
        e.preventDefault();
        onTogglePin(selected.id);
      } else if (e.key === 'ArrowDown' && filtered.length > 0) {
        e.preventDefault();
        const idx = filtered.findIndex((c) => c.id === selected?.id);
        setSelectedId(filtered[(idx + 1) % filtered.length].id);
      } else if (e.key === 'ArrowUp' && filtered.length > 0) {
        e.preventDefault();
        const idx = filtered.findIndex((c) => c.id === selected?.id);
        setSelectedId(filtered[(idx - 1 + filtered.length) % filtered.length].id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, selected, filtered, onClose, onPaste, onCopy, onDelete, onTogglePin]);

  if (!open) return null;

  const keptItems = filtered.filter((c) => c.pinned);
  const recentItems = filtered.filter((c) => !c.pinned);

  const renderGlyph = (item: StashClipItem) => {
    if (item.kind === 'color') {
      return (
        <span
          className="w-8 h-8 rounded-[10px] shrink-0 shadow-sm"
          style={{ backgroundColor: item.value }}
        />
      );
    }
    if (item.kind === 'picture' && item.imageUrl) {
      return (
        <div className="w-8 h-8 rounded-[9px] overflow-hidden shrink-0">
          <SpatialImage src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
        </div>
      );
    }
    return (
      <span className="w-8 h-8 rounded-[10px] smooth-track flex items-center justify-center shrink-0 smooth-dim">
        {item.kind === 'code' ? (
          <KeyRound className="w-4 h-4" />
        ) : item.kind === 'link' ? (
          <Link2 className="w-4 h-4" />
        ) : item.kind === 'file' ? (
          <FileText className="w-4 h-4" />
        ) : (
          <span className="text-[11px] font-semibold">Aa</span>
        )}
      </span>
    );
  };

  const renderRow = (item: StashClipItem) => {
    const isSel = selected?.id === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setSelectedId(item.id)}
        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-[14px] text-left transition-all cursor-pointer border ${
          isSel
            ? 'bg-[var(--smooth-card)] border-[var(--smooth-accent)] shadow-sm'
            : 'border-transparent hover:bg-[var(--smooth-card)]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {renderGlyph(item)}
          <div className="min-w-0">
            <div className="text-[13px] font-semibold smooth-text truncate">{item.title}</div>
            <div className="text-[11.5px] smooth-dim truncate">
              {item.time}
              {item.meta ? ` · ${item.meta}` : ''}
            </div>
          </div>
        </div>
        {item.pinned && <Pin className="w-3.5 h-3.5 text-[var(--smooth-accent)] shrink-0" />}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Presse-papiers"
        className="smooth-glass w-full max-w-[820px] rounded-[28px] p-5 flex flex-col gap-4 animate-smooth-modal max-h-[88vh]"
      >
        {/* Top bar: Search + Segmented Filter */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
          <div className="smooth-well flex-1 min-w-[200px] rounded-[13px] px-3.5 py-2.5 flex items-center gap-2.5 border border-[var(--smooth-line)]">
            <Search className="w-4 h-4 smooth-dim shrink-0" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher ce que vous avez copié"
              className="w-full bg-transparent text-[13.5px] smooth-text placeholder:text-[var(--smooth-faint)] focus:outline-none"
            />
          </div>

          <div className="smooth-well rounded-[13px] p-1 flex items-center gap-0.5 shrink-0">
            {([
              ['all', 'Tout'],
              ['pictures', 'Images'],
              ['texts', 'Textes'],
              ['files', 'Fichiers'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-[9px] text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                  filter === key ? 'smooth-raised smooth-text' : 'smooth-dim hover:smooth-text'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="w-9 h-9 rounded-full smooth-card flex items-center justify-center smooth-dim hover:smooth-text cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left List + Right Detail Preview */}
        <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4 min-h-[380px] overflow-hidden">
          <div className="overflow-y-auto no-scrollbar pr-1 flex flex-col gap-3">
            {filtered.length === 0 ? (
              <div className="h-full flex items-center justify-center text-[13px] smooth-faint">
                Aucun élément trouvé.
              </div>
            ) : (
              <>
                {keptItems.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <div className="text-[11.5px] font-medium smooth-dim px-2">Gardés</div>
                    {keptItems.map(renderRow)}
                  </div>
                )}
                {recentItems.length > 0 && (
                  <div className="flex flex-col gap-1">
                    <div className="text-[11.5px] font-medium smooth-dim px-2">Récents</div>
                    {recentItems.map(renderRow)}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Preview Card */}
          <div className="smooth-card rounded-[22px] p-5 flex flex-col justify-between gap-4">
            {selected ? (
              <>
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-3">
                  {selected.kind === 'picture' && selected.imageUrl ? (
                    <div className="w-full h-44 rounded-[16px] overflow-hidden shadow-sm">
                      <SpatialImage
                        src={selected.imageUrl}
                        alt={selected.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : selected.kind === 'color' ? (
                    <div
                      className="w-24 h-24 rounded-[22px] shadow-md"
                      style={{ backgroundColor: selected.value }}
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-[18px] smooth-track flex items-center justify-center smooth-dim">
                      {selected.kind === 'link' ? (
                        <Link2 className="w-7 h-7" />
                      ) : selected.kind === 'code' ? (
                        <KeyRound className="w-7 h-7" />
                      ) : selected.kind === 'file' ? (
                        <FileText className="w-7 h-7" />
                      ) : (
                        <span className="text-xl font-semibold">Aa</span>
                      )}
                    </div>
                  )}

                  <div className="space-y-1 max-w-full px-2">
                    <div className="font-title font-semibold text-[16px] smooth-text break-words">
                      {selected.title}
                    </div>
                    <div className="text-[12.5px] text-[var(--smooth-accent)] break-all">
                      {selected.value}
                    </div>
                  </div>

                  <span className="text-[11.5px] smooth-faint mt-2">{selected.time}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPaste(selected)}
                    className="flex-1 py-2.5 px-4 rounded-full text-[13px] font-semibold shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
                    style={{
                      backgroundColor: 'var(--smooth-accent)',
                      color: 'var(--smooth-on-accent)',
                    }}
                  >
                    Coller
                  </button>
                  <button
                    type="button"
                    aria-label="Copier seulement"
                    onClick={() => onCopy(selected)}
                    className="w-9 h-9 rounded-full hover:bg-[var(--smooth-track)] flex items-center justify-center smooth-dim hover:smooth-text transition-colors cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  {selected.kind === 'link' && (
                    <a
                      href={selected.value}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Ouvrir le lien"
                      className="w-9 h-9 rounded-full hover:bg-[var(--smooth-track)] flex items-center justify-center smooth-dim hover:smooth-text transition-colors"
                    >
                      <Globe className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    type="button"
                    aria-label={selected.pinned ? 'Désépingler' : 'Garder'}
                    onClick={() => onTogglePin(selected.id)}
                    className={`w-9 h-9 rounded-full hover:bg-[var(--smooth-track)] flex items-center justify-center transition-colors cursor-pointer ${
                      selected.pinned ? 'text-[var(--smooth-accent)]' : 'smooth-dim hover:smooth-text'
                    }`}
                  >
                    <Pin className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Supprimer"
                    onClick={() => onDelete(selected.id)}
                    className="w-9 h-9 rounded-full hover:bg-[var(--smooth-track)] flex items-center justify-center smooth-dim hover:text-danger transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-[13px] smooth-faint">
                Sélectionnez un élément.
              </div>
            )}
          </div>
        </div>

        {/* Footer keyboard hints */}
        <footer className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] smooth-faint pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded-md smooth-track font-mono text-[10.5px] smooth-dim">Entrée</kbd>
              Coller
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded-md smooth-track font-mono text-[10.5px] smooth-dim">Ctrl + Entrée</kbd>
              Copier
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded-md smooth-track font-mono text-[10.5px] smooth-dim">Ctrl + P</kbd>
              Garder
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded-md smooth-track font-mono text-[10.5px] smooth-dim">Suppr</kbd>
              Effacer
            </span>
            <span className="inline-flex items-center gap-1.5">
              <kbd className="px-1.5 py-0.5 rounded-md smooth-track font-mono text-[10.5px] smooth-dim">Échap</kbd>
              Fermer
            </span>
          </div>
          <span className="tabular-nums">{clips.length} éléments</span>
        </footer>
      </div>
    </div>
  );
};
