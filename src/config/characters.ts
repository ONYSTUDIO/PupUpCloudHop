/**
 * 캐릭터 정의.
 * petName / attribute / attributeDesc 는 기획 미확정 임시값 (기획 확정 후 수정 필요).
 */
export const CHARACTERS = {
  corgi: {
    id: 'corgi',
    name: '웰시코기',
    petName: '구름이',
    attribute: '점프형',
    attributeDesc: '높이 뛰는 걸 좋아해요',
    isDefault: true,
    isEnabled: true,
  },
  cocker_spaniel_black: {
    id: 'cocker_spaniel_black',
    name: '블랙 코카스파니엘',
    petName: '짜장이',
    attribute: '행운형',
    attributeDesc: '행복을 나눠주는 반려견',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
  pomeranian_white: {
    id: 'pomeranian_white',
    name: '화이트 포메라니안',
    petName: '꼬미',
    attribute: '회복형',
    attributeDesc: '포근한 솜털로 힘을 줘요',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
  poodle_brown: {
    id: 'poodle_brown',
    name: '브라운 푸들',
    petName: '나니',
    attribute: '밸런스형',
    attributeDesc: '뭐든지 균형이 잘 맞아요',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
  shih_tzu: {
    id: 'shih_tzu',
    name: '시츄',
    petName: '축복이',
    attribute: '행운형',
    attributeDesc: '귀여움으로 운을 불러요',
    isDefault: false,
    isEnabled: false, // 필수 리소스 미완성 — 완성 후 true로 변경
  },
} as const;

export type CharacterId = keyof typeof CHARACTERS;

export const DEFAULT_CHARACTER_ID: CharacterId = 'corgi';
