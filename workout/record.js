/* jeremylasne.com/workout: the top sets of each week, given by hand in a
   Claude Code chat and added here, one week per line. A lift I do not
   report in a past week means I did the same as before: the page repeats
   my last set there, marked "same". Each set is [kg, reps]; pull-up
   and dips count the weight added. The page adds them to the log's sets:
   the maxes, the chart and the table read both. */
export const RECORD = {
  1: { squat: [[90, 1]], dip: [[50, 1]], 'pull-up': [[32.5, 1]], deadlift: [[130, 1]], bench: [[90, 1]] },
  2: { squat: [[90, 3]], dip: [[30, 3]], 'pull-up': [[20, 3]], deadlift: [[100, 3]], bench: [[80, 3]] },
  3: { squat: [[80, 5]], dip: [[20, 5]], 'pull-up': [[12.5, 5]], deadlift: [[90, 5]], bench: [[70, 5]] },
  4: { 'pull-up': [[15, 5], [11.25, 7]], deadlift: [[100, 5], [90, 7]], /* pull, 13 Nov */
       dip: [[25, 7], [30, 5]], bench: [[75, 7], [80, 5]], /* push */
       squat: [[90, 7], [95, 5]] }, /* legs; hip thrust: first loading, no top set yet */
  5: { 'pull-up': [[7.5, 9], [12.5, 7]], deadlift: [[80, 9]], dip: [[22.5, 9]], bench: [[72.5, 9], [75, 7]], squat: [[80, 9]] }, /* pull, 20 Nov */
  7: { 'pull-up': [[11.25, 9]], deadlift: [[90, 9], [95, 7]], /* pull, 5 Dec */
       dip: [[30, 7], [27.5, 9]], /* push, 7 Dec */
       squat: [[82.5, 9]], /* legs */
       bench: [[72.5, 9]] },
  8: { 'pull-up': [[13.75, 7], [17.5, 5], [16.25, 7]], /* 12 Dec */
       dip: [[33.75, 7], [37.5, 5], [35, 7]], /* 14 Dec */
       bench: [[77.5, 7]], squat: [[92.5, 7]] },
  9: { 'pull-up': [[22.5, 5], [25, 3]], /* 19 Dec */
       deadlift: [[120, 5]], dip: [[42.5, 5], [47.5, 3], [43.75, 5]],
       bench: [[87.5, 5], [87.5, 3]], squat: [[90, 5], [100, 3]] },
  10: { 'pull-up': [[30, 3]], deadlift: [[130, 3]], /* 26 Dec */
        dip: [[52.5, 3]], bench: [[92.5, 3]], squat: [[110, 3]] },
};

/* the goals of the test day, week 12 (week 11 is the deload): one rep each. */
export const FINAL = { bench: 100, 'pull-up': 37.5, dip: 60, deadlift: 140, squat: 110 };

/* the week I am in. I move it by hand when I start the next one, so a week
   lasts until I say so, not until Sunday. */
export const WEEK = 10;
