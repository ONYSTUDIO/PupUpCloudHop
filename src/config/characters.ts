export const CHARACTERS = {
  corgi: {
    id: 'corgi',
    name: '웰시코기',
    isDefault: true,
    isEnabled: true,
  },
  cocker_spaniel_black: {
    id: 'cocker_spaniel_black',
    name: '블랙 코카스파니엘',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
  pomeranian_white: {
    id: 'pomeranian_white',
    name: '화이트 포메라니안',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
  poodle_brown: {
    id: 'poodle_brown',
    name: '브라운 푸들',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
  shih_tzu: {
    id: 'shih_tzu',
    name: '시츄',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
} as const;

export type CharacterId = keyof typeof CHARACTERS;

export const DEFAULT_CHARACTER_ID: CharacterId = 'corgi';
