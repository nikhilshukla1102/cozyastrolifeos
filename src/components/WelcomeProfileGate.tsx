import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Moon, Plus, ShieldCheck, Sun, Trash2, UserPlus } from 'lucide-react';
import { getInitials } from '../astro/friendlyGuides';
import type { BirthProfile } from '../astro/types';
import { CozyAstroWordmark } from './CozyAstroOrbitLogo';
import { formatGenderLabel } from './BirthProfileModal';
import { SpotlightCard } from './SpotlightCard';

interface WelcomeProfileGateProps {
  profiles: BirthProfile[];
  restoreButton: React.ReactNode;
  isDark: boolean;
  onToggleTheme: () => void;
  onSelectProfile: (profileId: string) => void;
  onCreateNew: () => void;
  onDeleteProfile: (profileId: string) => void;
}

const AVATAR_TONES = [
  'bg-[#E6D4B8] text-[#4E3718] dark:bg-[#493A27] dark:text-[#F4DEBA]',
  'bg-[#D7E4D5] text-[#28452A] dark:bg-[#273A2B] dark:text-[#CFE5CE]',
  'bg-[#DDD5EC] text-[#3B2E58] dark:bg-[#362C4B] dark:text-[#E2DAF7]',
  'bg-[#EBD5D2] text-[#5B2E29] dark:bg-[#492C2B] dark:text-[#F4D8D5]',
];

/**
 * Calm, clutter-free welcome entry page showing the orbiting CozyAstro LifeOS wordmark
 * and letting visitors choose their saved profile or create a new one (no confusing reference charts).
 */
export const WelcomeProfileGate: React.FC<WelcomeProfileGateProps> = ({
  profiles,restoreButton,
  isDark,
  onToggleTheme,
  onSelectProfile,
  onCreateNew,
  onDeleteProfile,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5F0E9] dark:bg-[#0F0D18] cozy-paper-bg text-[#241F1C] dark:text-[#F5F0EA] transition-colors duration-300">
      {/* Minimal corner theme toggle */}
      <div className="w-full max-w-[1120px] mx-auto px-5 pt-5 flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="min-h-[40px] min-w-[40px] rounded-full glass-subtle text-[#534941] dark:text-[#E4B872] flex items-center justify-center hover:opacity-85 cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      {/* Centered Entry Experience */}
      <main className="flex-1 w-full max-w-[920px] mx-auto px-5 py-8 sm:py-12 flex flex-col items-center justify-center gap-8 sm:gap-10">
        {/* Orbiting Brand Wordmark Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col items-center text-center gap-4"
        >
          <CozyAstroWordmark variant="lg" />
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-4xl font-display font-semibold tracking-tight text-[#241F1C] dark:text-[#F5F0EA]">
              Choose your profile or create a new one
            </h1>
            <p className="text-sm sm:text-base text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
              Your personal daily habits, planner, career verdict, and Vedic birth chart — tailored strictly to your own birth details.
            </p>
          </div>
        </motion.div>

        {/* Profiles Grid or Clean First-Run Card */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="w-full"
          aria-label="Profile selection"
        >
          {profiles.length === 0 ? (
            <SpotlightCard tone="honey" className="max-w-md mx-auto p-7 sm:p-9 text-center">
              <div className="flex flex-col items-center gap-5">
                <div className="w-14 h-14 rounded-full glass-strong flex items-center justify-center text-[#3D3160] dark:text-[#E4B872]">
                  <UserPlus className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA]">
                    Start with your own sky
                  </h2>
                  <p className="text-xs sm:text-sm text-[#534941] dark:text-[#CFC6BC] leading-relaxed">
                    Add your name, gender, birth date, time, and city once. Everything stays saved privately on this device.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="min-h-[46px] w-full inline-flex items-center justify-center gap-2 px-6 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create New Profile
                </button>
              </div>
            </SpotlightCard>
          ) : (
            <div className="space-y-6">
              <div
                className={
                  profiles.length === 1
                    ? 'max-w-md mx-auto'
                    : 'grid grid-cols-1 sm:grid-cols-2 gap-4'
                }
              >
                {profiles.map((p, idx) => {
                  const genderLabel = formatGenderLabel(p.gender);
                  const city = p.placeName.split(',')[0];
                  return (
                    <SpotlightCard
                      key={p.id}
                      tone={idx % 2 === 0 ? 'default' : 'lavender'}
                      className="p-5 sm:p-6 group"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSelectProfile(p.id)}
                          className="flex items-center gap-4 text-left flex-1 min-w-0 cursor-pointer focus:outline-none"
                        >
                          <span
                            aria-hidden="true"
                            className={`w-12 h-12 rounded-full inline-flex items-center justify-center text-sm font-semibold shrink-0 ${
                              AVATAR_TONES[idx % AVATAR_TONES.length]
                            }`}
                          >
                            {getInitials(p.name)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-base font-display font-semibold text-[#241F1C] dark:text-[#F5F0EA] truncate">
                              {p.name}
                            </span>
                            <span className="block text-xs font-mono text-[#786D63] dark:text-[#B9AFA6] mt-0.5 truncate">
                              {p.date} · {city}
                            </span>
                            {genderLabel && (
                              <span className="block text-[11px] text-[#534941] dark:text-[#CFC6BC] mt-0.5">
                                {genderLabel}
                              </span>
                            )}
                          </span>
                          <ArrowRight className="w-4 h-4 text-[#3D3160] dark:text-[#E4B872] opacity-70 group-hover:translate-x-0.5 transition-transform shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteProfile(p.id)}
                          aria-label={`Delete profile ${p.name}`}
                          className="p-2 rounded-full text-[#786D63] hover:text-[#944644] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </SpotlightCard>
                  );
                })}
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={onCreateNew}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 px-7 rounded-full bg-[#3D3160] dark:bg-[#E4B872] text-[#FFFDF9] dark:text-[#120F1C] text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Create New Profile
                </button>
              </div>
            </div>
          )}
        </motion.section>

        {restoreButton}
        {/* Quiet privacy note */}
        <p className="inline-flex items-center gap-1.5 text-xs text-[#786D63] dark:text-[#9E938A] text-center">
          <ShieldCheck className="w-3.5 h-3.5 text-[#2E5D40] dark:text-[#9ED5B2] shrink-0" />
          Private by default — your profiles and plans stay right in your browser.
        </p>
      </main>
    </div>
  );
};
