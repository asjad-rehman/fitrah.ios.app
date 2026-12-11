import type { GuestProgressStore } from './storage';

export type BadgeIconKind = 'compass' | 'book' | 'star' | 'droplet' | 'crescent';

export interface LearningBadge {
  id: string;
  title: string;
  description: string;
  icon: BadgeIconKind;
  earned: boolean;
  progressLabel: string;
}

export interface LearningSummary {
  completedLessons: number;
  inProgressLessons: number;
  rehearsedGuides: number;
  rehearsedStepsTotal: number;
  refreshersCount: number;
  badges: LearningBadge[];
  earnedBadgesCount: number;
}

/**
 * Derives thoughtful learning-only rewards & milestones from guest study activity.
 * Never scores worship, prayer frequency, faith, or personal devotion — and never
 * applies streaks, guilt, or penalties.
 */
export function computeLearningSummary(store: GuestProgressStore): LearningSummary {
  const completedLessons = store.records.filter((r) => r.status === 'completed').length;
  const inProgressLessons = store.records.filter((r) => r.status === 'in_progress').length;

  const guideEntries = Object.entries(store.rehearsedGuideSteps).filter(
    ([, steps]) => steps.length > 0,
  );
  const rehearsedGuides = guideEntries.length;
  const rehearsedStepsTotal = guideEntries.reduce((sum, [, steps]) => sum + steps.length, 0);
  const ramadanRehearsed = (store.rehearsedGuideSteps['guide-first-ramadan']?.length ?? 0) > 0;
  const refreshersCount = store.records.filter(
    (r) => r.status === 'completed' && Boolean(r.reviewDueAt),
  ).length;

  const hasStartedPath = store.startingPoint !== null;

  const badges: LearningBadge[] = [
    {
      id: 'badge-first-step',
      title: 'First Step',
      description: 'Chose your starting focus and opened your learning path.',
      icon: 'compass',
      earned: hasStartedPath,
      progressLabel: hasStartedPath ? 'Earned' : 'Choose a starting focus',
    },
    {
      id: 'badge-careful-reader',
      title: 'Careful Reader',
      description: 'Started reading a lesson and saved your place on this device.',
      icon: 'book',
      earned: store.records.length > 0,
      progressLabel: store.records.length > 0 ? 'Earned' : 'Open any lesson',
    },
    {
      id: 'badge-first-lesson',
      title: 'Lesson Milestone',
      description: 'Completed a lesson and its comprehension check.',
      icon: 'star',
      earned: completedLessons > 0,
      progressLabel: completedLessons > 0 ? 'Earned' : 'Finish 1 lesson',
    },
    {
      id: 'badge-practice-explorer',
      title: 'Hands-On Rehearsal',
      description: 'Walked through a step in a Practice rehearsal guide.',
      icon: 'droplet',
      earned: rehearsedStepsTotal > 0,
      progressLabel:
        rehearsedStepsTotal > 0
          ? `${rehearsedStepsTotal} step${rehearsedStepsTotal === 1 ? '' : 's'} rehearsed`
          : 'Try any Practice step',
    },
    {
      id: 'badge-ramadan-ready',
      title: 'Ramadan Orientation',
      description: 'Explored the First Ramadan pathway guide.',
      icon: 'crescent',
      earned: ramadanRehearsed,
      progressLabel: ramadanRehearsed ? 'Earned' : 'Explore First Ramadan',
    },
  ];

  return {
    completedLessons,
    inProgressLessons,
    rehearsedGuides,
    rehearsedStepsTotal,
    refreshersCount,
    badges,
    earnedBadgesCount: badges.filter((b) => b.earned).length,
  };
}
