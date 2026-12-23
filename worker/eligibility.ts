// Discard the exercise payload after deriving the minimum evidence for the portrait.
export function eligibility(workout: unknown): 0 | 1 | null {
  const exercises = (workout as { exercises?: unknown })?.exercises
  if (!Array.isArray(exercises)) return null
  let incomplete = false
  for (const exercise of exercises) {
    if (!Array.isArray(exercise?.sets)) { incomplete = true; continue }
    for (const set of exercise.sets) {
      if (set?.type === 'warmup') continue
      if (!['normal','dropset','failure'].includes(set?.type)) { incomplete = true; continue }
      if ([set.reps, set.duration_seconds, set.distance_meters].some(n => Number.isFinite(n) && n > 0)) return 1
    }
  }
  return incomplete ? null : 0
}
