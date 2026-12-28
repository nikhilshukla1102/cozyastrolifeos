import type { PlanetId } from './types';

export const SIGN_VIBES: Record<number, { tagline: string; gift: string; element: string }> = {
  0: { tagline: 'Bold starter energy', gift: 'Courage, initiative, and fresh momentum', element: 'Fire' },
  1: { tagline: 'Grounded & steady heart', gift: 'Patience, warmth, and an eye for comfort', element: 'Earth' },
  2: { tagline: 'Curious conversationalist', gift: 'Adaptability, wit, and lively ideas', element: 'Air' },
  3: { tagline: 'Gentle protective spirit', gift: 'Empathy, intuition, and deep care for home', element: 'Water' },
  4: { tagline: 'Warm creative presence', gift: 'Generosity, confidence, and heartfelt leadership', element: 'Fire' },
  5: { tagline: 'Thoughtful problem solver', gift: 'Careful craft, kindness, and clear thinking', element: 'Earth' },
  6: { tagline: 'Graceful peacemaker', gift: 'Harmony, fairness, and natural aesthetic sense', element: 'Air' },
  7: { tagline: 'Deep & devoted soul', gift: 'Focus, resilience, and emotional honesty', element: 'Water' },
  8: { tagline: 'Optimistic truth-seeker', gift: 'Big-picture hope, curiosity, and generosity', element: 'Fire' },
  9: { tagline: 'Calm & dedicated builder', gift: 'Integrity, quiet ambition, and staying power', element: 'Earth' },
  10: { tagline: 'Original community thinker', gift: 'Independent vision, friendship, and curiosity', element: 'Air' },
  11: { tagline: 'Dreamy compassionate heart', gift: 'Imagination, softness, and spiritual depth', element: 'Water' },
};

export const HOUSE_PLAIN: Record<number, { title: string; theme: string }> = {
  1: { title: 'Self & First Impressions', theme: 'How you naturally enter a room and meet life' },
  2: { title: 'Voice, Values & Comfort', theme: 'Resources, family roots, and what feels secure' },
  3: { title: 'Curiosity & Courage', theme: 'Daily learning, siblings, writing, and small trips' },
  4: { title: 'Home & Inner Peace', theme: 'Your sanctuary, emotional base, and belonging' },
  5: { title: 'Joy, Creativity & Romance', theme: 'Playfulness, self-expression, and heartfelt sparks' },
  6: { title: 'Daily Rhythm & Wellness', theme: 'Routines, work habits, and caring for your body' },
  7: { title: 'Partnerships & Mirrors', theme: 'Close relationships, trust, and teamwork' },
  8: { title: 'Change & Deep Trust', theme: 'Renewal, shared depths, and quiet intuition' },
  9: { title: 'Wisdom & Big Horizons', theme: 'Beliefs, travel, mentors, and life philosophy' },
  10: { title: 'Calling & Contribution', theme: 'Career path, reputation, and what you build' },
  11: { title: 'Friends & Future Wishes', theme: 'Community, supportive allies, and long-term hopes' },
  12: { title: 'Rest, Dreams & Solitude', theme: 'Quiet recharge, reflection, and spiritual peace' },
};

export const PLANET_COZY: Record<PlanetId, { role: string; prompt: string }> = {
  Sun: { role: 'Your Core Spark', prompt: 'Where you shine with quiet confidence and purpose.' },
  Moon: { role: 'Your Emotional Weather', prompt: 'What soothes your mind and helps you feel at home.' },
  Mars: { role: 'Your Drive & Energy', prompt: 'How you take action, protect what matters, and push forward.' },
  Mercury: { role: 'Your Mind & Voice', prompt: 'How you think, listen, learn, and connect ideas.' },
  Jupiter: { role: 'Your Blessing & Growth', prompt: 'Where optimism, wisdom, and doors naturally open.' },
  Venus: { role: 'Your Love & Aesthetics', prompt: 'What brings delight, warmth, beauty, and affection.' },
  Saturn: { role: 'Your Quiet Mastery', prompt: 'Where patience turns steady effort into lasting strength.' },
  Rahu: { role: 'Your Curious Edge', prompt: 'New paths that invite you to grow beyond old habits.' },
  Ketu: { role: 'Your Old-Soul Wisdom', prompt: 'Natural gifts you already carry deep within.' },
  Uranus: { role: 'Your Fresh Perspective', prompt: 'Surprising sparks of originality and renewal.' },
  Neptune: { role: 'Your Dreamy Muse', prompt: 'Soft intuition, art, and quiet wonder.' },
  Pluto: { role: 'Your Deep Renewal', prompt: 'Profound inner shifts and lasting resilience.' },
};

export function getTimeGreeting(hour = new Date().getHours()): string {
  if (hour < 5) return 'Quiet night';
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  if (hour < 21) return 'Good evening';
  return 'Peaceful night';
}

export function getInitials(name: string): string {
  const parts = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '★';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
