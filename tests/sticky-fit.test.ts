import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MIN_STICKY_HEIGHT,
  clampFitHeight,
  heightChanged,
  shouldLockAutoHeight
} from '../src/lib/sticky-fit.ts';

describe('clampFitHeight', () => {
  it('grows to the measured content height', () => {
    assert.equal(clampFitHeight(248, 900), 248);
  });

  it('does not shrink below the sticky minimum height', () => {
    assert.equal(clampFitHeight(90, 900), MIN_STICKY_HEIGHT);
  });

  it('caps at the screen work-area height', () => {
    assert.equal(clampFitHeight(1400, 900), 900);
  });
});

describe('heightChanged', () => {
  it('ignores 1px resize noise', () => {
    assert.equal(heightChanged(360, 361), false);
  });

  it('detects a real height change', () => {
    assert.equal(heightChanged(360, 420), true);
  });
});

describe('shouldLockAutoHeight', () => {
  it('keeps auto-fit when the app itself resized the window', () => {
    assert.equal(
      shouldLockAutoHeight({
        autoHeight: true,
        applyingFit: true,
        previousHeight: 280,
        nextHeight: 340
      }),
      false
    );
  });

  it('keeps auto-fit when the user only changes width', () => {
    assert.equal(
      shouldLockAutoHeight({
        autoHeight: true,
        applyingFit: false,
        previousHeight: 280,
        nextHeight: 280
      }),
      false
    );
  });

  it('locks height after the user manually resizes vertically', () => {
    assert.equal(
      shouldLockAutoHeight({
        autoHeight: true,
        applyingFit: false,
        previousHeight: 280,
        nextHeight: 410
      }),
      true
    );
  });

  it('stays locked once auto-fit is already off', () => {
    assert.equal(
      shouldLockAutoHeight({
        autoHeight: false,
        applyingFit: false,
        previousHeight: 410,
        nextHeight: 450
      }),
      false
    );
  });
});
