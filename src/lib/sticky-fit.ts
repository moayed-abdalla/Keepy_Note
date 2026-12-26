export const MIN_STICKY_HEIGHT = 160;
const HEIGHT_CHANGE_PX = 2;

export function clampFitHeight(contentHeight: number, maxHeight: number): number {
  const max = Math.max(MIN_STICKY_HEIGHT, maxHeight);
  return Math.min(max, Math.max(MIN_STICKY_HEIGHT, Math.round(contentHeight)));
}

export function heightChanged(previousHeight: number, nextHeight: number): boolean {
  return Math.abs(nextHeight - previousHeight) >= HEIGHT_CHANGE_PX;
}

export function shouldLockAutoHeight(input: {
  autoHeight: boolean;
  applyingFit: boolean;
  previousHeight: number;
  nextHeight: number;
}): boolean {
  if (!input.autoHeight || input.applyingFit) return false;
  return heightChanged(input.previousHeight, input.nextHeight);
}
