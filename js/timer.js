export function formatTime(ms) {
  const seconds = Math.ceil(Math.max(0, ms) / 1000);
  const pad = (number) => String(number).padStart(2, '0');
  return `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
}

export function createTimer(duration, onTick, onEnd, now = () => performance.now()) {
  const deadline = now() + duration;
  let active = true;
  const interval = setInterval(check, 100);

  function stop() {
    active = false;
    clearInterval(interval);
  }

  function check() {
    if (!active) return false;
    const remaining = Math.max(0, deadline - now());
    onTick(remaining);
    if (remaining > 0) return true;
    stop();
    onEnd();
    return false;
  }

  return { check, stop };
}
