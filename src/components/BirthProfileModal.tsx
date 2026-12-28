import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_CITIES } from '../astro/constants';
import type { BirthProfile } from '../astro/types';
import { BirthplaceMapPicker, type SelectedBirthplace } from './BirthplaceMapPicker';

interface BirthProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (profile: BirthProfile) => void;
}

export const BirthProfileModal: React.FC<BirthProfileModalProps> = ({ open, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [date, setDate] = useState('1995-08-18');
  const [time, setTime] = useState('09:30');
  const [unknownTime, setUnknownTime] = useState(false);
  const [place, setPlace] = useState<SelectedBirthplace>({
    placeName: DEFAULT_CITIES[0].name,
    latitude: DEFAULT_CITIES[0].latitude,
    longitude: DEFAULT_CITIES[0].longitude,
    utcOffsetMinutes: DEFAULT_CITIES[0].utcOffsetMinutes,
    timezoneId: DEFAULT_CITIES[0].timezoneId,
    timezoneLabel: DEFAULT_CITIES[0].timezoneLabel,
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a profile name.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Please enter a valid date (YYYY-MM-DD).');
      return;
    }
    if (
      !Number.isFinite(place.latitude) ||
      place.latitude < -90 ||
      place.latitude > 90 ||
      !Number.isFinite(place.longitude) ||
      place.longitude < -180 ||
      place.longitude > 180
    ) {
      setError('Latitude must be in [-90, 90] and longitude in [-180, 180].');
      return;
    }
    setError(null);
    onSave({
      id: `profile-${Date.now()}`,
      name: trimmedName,
      date,
      time: unknownTime ? '12:00' : time || '12:00',
      placeName: place.placeName,
      latitude: place.latitude,
      longitude: place.longitude,
      utcOffsetMinutes: place.utcOffsetMinutes,
      timezoneId: place.timezoneId,
      timezoneLabel: place.timezoneLabel,
      unknownBirthTime: unknownTime,
      createdAt: new Date().toISOString(),
    });
    setName('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#26211D]/45 dark:bg-black/65 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-chart-title"
    >
      <div className="w-full max-w-2xl rounded-[28px] cozy-card shadow-2xl my-auto overflow-hidden">
        <div className="flex items-center justify-between px-7 py-5 border-b border-[var(--border-hairline)] bg-[#F6EDE0]/60 dark:bg-[#272038]/60">
          <div>
            <h2 id="new-chart-title" className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]">
              Add someone’s birth sky
            </h2>
            <p className="text-xs text-[#584E45] dark:text-[#CEC5BB] mt-0.5">
              Saved privately in your browser and calculated from real astronomical positions.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full text-[#584E45] dark:text-[#CEC5BB] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-5">
          {error && (
            <div
              role="alert"
              className="px-4 py-2.5 rounded-2xl bg-[#F6EBE9] dark:bg-[#3A2227] border border-rose-300/60 dark:border-rose-500/30 text-xs text-rose-800 dark:text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block sm:col-span-2">
              <span className="block text-xs font-semibold text-[#584E45] dark:text-[#CEC5BB] mb-1.5">
                Name or nickname
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Priya Nair"
                className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE]/70 dark:bg-[#16131D] text-sm text-[#26211D] dark:text-[#F3EEE7] placeholder:text-[#7C7166] focus:outline-none focus:border-[#A87332] dark:focus:border-[#E0B46E]"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-[#584E45] dark:text-[#CEC5BB] mb-1.5">
                Birthday
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE]/70 dark:bg-[#16131D] text-sm font-mono text-[#26211D] dark:text-[#F3EEE7] focus:outline-none focus:border-[#A87332] dark:focus:border-[#E0B46E]"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-[#584E45] dark:text-[#CEC5BB]">
                  Birth time
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#7C7166] dark:text-[#A1968C]">
                  <input
                    type="checkbox"
                    checked={unknownTime}
                    onChange={(e) => setUnknownTime(e.target.checked)}
                    className="accent-[#3D325A] dark:accent-[#E0B46E]"
                  />
                  Not sure
                </span>
              </div>
              <input
                type="time"
                value={time}
                disabled={unknownTime}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[#F7F4EE]/70 dark:bg-[#16131D] text-sm font-mono text-[#26211D] dark:text-[#F3EEE7] disabled:opacity-50 focus:outline-none focus:border-[#A87332] dark:focus:border-[#E0B46E]"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#584E45] dark:text-[#CEC5BB]">
                Birthplace &amp; timezone
              </span>
              <span className="text-[11px] font-mono text-[#7C7166] dark:text-[#A1968C] truncate max-w-[60%]">
                {place.placeName}
              </span>
            </div>
            <BirthplaceMapPicker
              value={place}
              birthDate={date}
              birthTime={unknownTime ? '12:00' : time}
              onChange={setPlace}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[var(--border-hairline)] text-sm font-medium text-[#584E45] dark:text-[#CEC5BB] hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[#3D325A] dark:bg-[#E0B46E] text-[#FFFDF9] dark:text-[#16131D] text-sm font-semibold hover:opacity-92 transition-opacity cursor-pointer"
            >
              Create My Chart
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
