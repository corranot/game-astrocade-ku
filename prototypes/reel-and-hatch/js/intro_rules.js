// Pure timing and skip rules for the opening camera tour.
export const FIRST_RUN_TOUR_DURATIONS = Object.freeze([0.7, 0.55, 0.55, 0.7, 0.5]);
export const REPEAT_TOUR_DURATION = 1.1;
export const TOUR_SKIP_AFTER_SECONDS = 0.25;

export const firstRunTourSeconds = () => FIRST_RUN_TOUR_DURATIONS.reduce((sum, seconds) => sum + seconds, 0);
export const canSkipTour = (active, elapsedSeconds) => Boolean(active) && elapsedSeconds >= TOUR_SKIP_AFTER_SECONDS;
