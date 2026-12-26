/** Run one job per frame, so a panel full of portraits never blocks the page.
 * A newer job for the same place replaces the one still waiting. */
export function turns(next = (job) => requestAnimationFrame(job)) {
  const line = new Map();
  let going = false;
  function step() {
    const [place, job] = line.entries().next().value ?? [];
    going = line.size > 1;
    if (going) next(step);
    line.delete(place);
    job?.();
  }
  return (place, job) => {
    line.delete(place);
    line.set(place, job);
    if (!going) {
      going = true;
      next(step);
    }
  };
}
