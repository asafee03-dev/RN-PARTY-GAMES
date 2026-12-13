import { showInterstitialIfAvailable } from './interstitialAd';

// The "game over" dialog is a native Modal. On iOS, presenting the full-screen
// ad while that Modal is still closing can leave an invisible Modal on top of
// the screen, which swallows every touch (no drawing, scrolling or typing in
// the next game). So the ad after "New game" waits until the dialog has closed.
const DIALOG_CLOSE_MS = 900;

export const showAdAfterDialogClosed = () => {
  setTimeout(() => showInterstitialIfAvailable(() => {}), DIALOG_CLOSE_MS);
};

export { isNewReset } from './resetAdCore';
