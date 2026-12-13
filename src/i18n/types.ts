import type { DifficultyLevel } from '@/src/domain/types';

export interface TranslationDictionary {
  meta: {
    title: string;
    description: string;
  };
  brand: {
    name: string;
    title: string;
    subtitle: string;
  };
  header: {
    soundMute: string;
    soundUnmute: string;
    languageLabel: string;
    openSettings: string;
    openHelp: string;
  };
  modes: {
    label: string;
    vsAi: string;
  };
  difficulties: Record<DifficultyLevel, string>;
  difficultyLabel: string;
  setup: {
    yourSymbol: string;
    whoStarts: string;
    starterYou: string;
    starterAi: string;
    starterRandom: string;
  };
  scoreboard: {
    label: string;
    you: string;
    draws: string;
    machine: string;
  };
  game: {
    boardLabel: string;
    yourTurn: string;
    aiThinking: string;
    humanWin: string;
    aiWin: string;
    draw: string;
    playAgainHint: string;
    newMatch: string;
    resetScore: string;
    cellLabelEmpty: string;
    cellLabelOccupied: string;
  };
  settings: {
    title: string;
    playerName: string;
    playerNamePlaceholder: string;
    preferredSymbol: string;
    whoStarts: string;
    starterYou: string;
    starterAi: string;
    starterRandom: string;
    language: string;
    sound: string;
    volume: string;
    animations: string;
    on: string;
    off: string;
    resetDefaults: string;
    done: string;
  };
  help: {
    title: string;
    intro: string;
    rules: [string, string, string];
    examplesTitle: string;
    exampleRow: string;
    exampleDiag: string;
    exampleDraw: string;
    keyboardTip: string;
    gotIt: string;
  };
  common: {
    close: string;
    offlineBadge: string;
    updateAvailable: string;
    updateAction: string;
    installApp: string;
    installIOS: string;
    iosInstallTitle: string;
    iosInstallStep1: string;
    iosInstallStep2: string;
    footerSignature: string;
  };
}
