export const CHARACTER_ASSETS = {
  IDLE_01:      'idle_01',
  IDLE_02:      'idle_02',
  LEFT:         'left',
  RIGHT:        'right',
  JUMP_LEFT:    'jump_left',
  JUMP_RIGHT:   'jump_right',
  GAMEOVER:     'gameover',
  GAMEOVER_FLY: 'gameover_fly',
  SHOCK_01:     'shock_01',
  SHOCK_02:     'shock_02',
  THUMBNAIL:    'thumbnail',
} as const;

export type CharacterAsset = typeof CHARACTER_ASSETS[keyof typeof CHARACTER_ASSETS];

/** 인게임 진입 전 반드시 로딩되어야 하는 에셋 목록 (thumbnail 제외) */
export const REQUIRED_GAME_ASSETS: readonly CharacterAsset[] = [
  CHARACTER_ASSETS.IDLE_01,
  CHARACTER_ASSETS.IDLE_02,
  CHARACTER_ASSETS.LEFT,
  CHARACTER_ASSETS.RIGHT,
  CHARACTER_ASSETS.JUMP_LEFT,
  CHARACTER_ASSETS.JUMP_RIGHT,
  CHARACTER_ASSETS.GAMEOVER,
  CHARACTER_ASSETS.GAMEOVER_FLY,
  CHARACTER_ASSETS.SHOCK_01,
  CHARACTER_ASSETS.SHOCK_02,
] as const;

export function getCharacterAssetPath(characterId: string, asset: CharacterAsset): string {
  return `assets/images/characters/${characterId}/${asset}.png`;
}

export function getCharacterTextureKey(characterId: string, asset: CharacterAsset): string {
  return `character_${characterId}_${asset}`;
}
