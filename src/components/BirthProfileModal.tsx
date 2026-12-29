import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { DEFAULT_CITIES } from '../astro/constants';
import type { BirthProfile, ProfileGender } from '../astro/types';
import { birthplaceTimezone, validCoordinates, type Birthplace } from '../astro/birthplace';
import { BirthplaceMapPicker } from './BirthplaceMapPicker';

export const GENDER_OPTIONS: Array<{ value: ProfileGender; label: string }> = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export function formatGenderLabel(gender?: ProfileGender): string | null {
  if (!gender || gender === 'prefer_not_to_say') return null;
  return GENDER_OPTIONS.find((g) => g.value === gender)?.label ?? null;
}

interface BirthProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (profile: BirthProfile) => void;
  isFirstProfile?: boolean;
}

export const BirthProfileModal: React.FC<BirthProfileModalProps> = ({
  open,
  onClose,
  onSave,
  isFirstProfile = false,
}) => {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<ProfileGender | undefined>(undefined);
  const [date, setDate] = useState('1995-08-18');
  const [time, setTime] = useState('09:30');
  const [uncertainty, setUncertainty] = useState(0);
  const [unknownTime, setUnknownTime] = useState(false);
  const [place, setPlace] = useState<Birthplace>({
    placeName: DEFAULT_CITIES[0].name,
    latitude: DEFAULT_CITIES[0].latitude,
    longitude: DEFAULT_CITIES[0].longitude,
  });
  const [choosingPlace, setChoosingPlace] = useState(false);
  const birthTime = unknownTime ? '12:00' : time || '12:00';
  const zone = useMemo(() => birthplaceTimezone(place, date, birthTime), [place, date, birthTime]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter your name or a profile nickname.');
      return;
    }
    if (!gender) {
      setError('Please select a gender option (or choose Prefer not to say).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Please enter a valid date (YYYY-MM-DD).');
      return;
    }
    if (!unknownTime && !time) {
      setError('Enter the local birth time or choose “Not sure”.');
      return;
    }
    if (choosingPlace) return;
    if (!validCoordinates(place.latitude, place.longitude)) {
      setError('Latitude must be in [-90, 90] and longitude in [-180, 180].');
      return;
    }
    if (!Number.isInteger(zone.utcOffsetMinutes) || zone.utcOffsetMinutes < -720 || zone.utcOffsetMinutes > 840) {
      setError('Please verify the UTC offset in minutes.');
      return;
    }
    setError(null);
    onSave({
      id: `profile-${Date.now()}`,
      name: trimmedName,
      gender,
      date,
      time: birthTime,
      placeName: place.placeName,
      latitude: place.latitude,
      longitude: place.longitude,
      ...zone,
      unknownBirthTime: unknownTime,
      uncertaintyMinutes: unknownTime ? undefined : uncertainty,
      createdAt: new Date().toISOString(),
    });
    setName('');
    setGender(undefined);
    setUncertainty(0);
    setUnknownTime(false);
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
        <div className="flex items-center justify-between px-6 sm:px-7 py-5 border-b border-[var(--border-hairline)] bg-[#F6EDE0]/60 dark:bg-[#272038]/60">
          <div>
            <h2
              id="new-chart-title"
              className="text-2xl font-display font-semibold text-[#26211D] dark:text-[#F3EEE7]"
            >
              {isFirstProfile ? 'Create your profile' : 'Create a new profile'}
            </h2>
            <p className="text-xs text-[#584E45] dark:text-[#CEC5BB] mt-0.5">
              Saved privately on this device and calculated from real astronomical positions.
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

        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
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

            {/* Gender Specification */}
            <div className="sm:col-span-2">
              <span className="block text-xs font-semibold text-[#584E45] dark:text-[#CEC5BB] mb-1.5">
                Gender
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Gender">
                {GENDER_OPTIONS.map((opt) => {
                  const selected = gender === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setGender(opt.value)}
                      className={`min-h-[42px] px-3 rounded-2xl text-xs font-medium transition-all cursor-pointer border ${
                        selected
                          ? 'bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] border-transparent font-semibold shadow-sm'
                          : 'border-[var(--border-hairline)] bg-[#F7F4EE]/60 dark:bg-[#16131D]/70 text-[#534941] dark:text-[#CFC6BC] hover:border-[#A87332]/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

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

          {!unknownTime && <label className="flex flex-wrap gap-2 items-center justify-between text-xs font-semibold">
            Birth time accuracy
            <select className="astro-small" value={uncertainty} onChange={e => setUncertainty(Number(e.target.value))}>
              <option value={0}>Recorded time</option>
              {[5,15,30,60,120].map(m => <option key={m} value={m}>Within ±{m} minutes</option>)}
            </select>
          </label>}
          <BirthplaceMapPicker
            value={place}
            zone={zone}
            onChange={setPlace}
            onChoosingChange={setChoosingPlace}
          />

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
              disabled={choosingPlace}
              className="px-6 py-2.5 rounded-full bg-[#3D325A] dark:bg-[#E0B46E] text-[#FFFDF9] dark:text-[#16131D] text-sm font-semibold hover:opacity-92 transition-opacity cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isFirstProfile ? 'Create & Enter' : 'Create My Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
