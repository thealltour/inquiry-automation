export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * `shouldStop` 이 true 가 되면 남은 시간을 기다리지 않고 반환합니다.
 */
export async function interruptibleSleep(
  ms: number,
  shouldStop: () => boolean,
  chunkMs = 250
): Promise<void> {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (shouldStop()) return;
    const remaining = end - Date.now();
    await sleep(Math.min(chunkMs, Math.max(0, remaining)));
  }
}
