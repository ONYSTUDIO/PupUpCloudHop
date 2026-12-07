import Phaser from 'phaser';
import { DEPTH } from '@config/constants';
import { CHARACTER_ASSETS, getCharacterTextureKey } from '@config/characterAssets';

export type CorgiDirection = 'left' | 'right';
export type CorgiState     = 'idle' | 'jumping' | 'idle-anim' | 'shock' | 'gameover' | 'gameover-fly' | 'fly-anim';

// idle_1/idle_2 캔버스(887px) 기준 표시 크기
const DISPLAY_SIZE       = 200;
// 나머지 이미지(1254px 캔버스)를 idle 기준과 동일한 시각 크기로 맞춤
const DISPLAY_SIZE_LARGE = Math.round(DISPLAY_SIZE * 1254 / 887); // ≈ 283
const ANIM_FRAME_MS      = 500; // 프레임 전환 간격 (ms)

// 충격 애니메이션: shock_01, shock_02 각 2회씩 교번 (200ms × 4프레임 = 800ms)
const SHOCK_FRAME_MS    = 200;
const SHOCK_TOTAL_FRAMES = 4; // 01→02→01→02

// gameover-fly 회전 속도 (deg/ms): 600ms 당 360도
const GAMEOVER_FLY_ROT_SPEED = 360 / 600;

function resolveTextureKey(characterId: string, state: 'idle' | 'jumping', dir: CorgiDirection): string {
  if (state === 'jumping') {
    return getCharacterTextureKey(characterId, dir === 'left' ? CHARACTER_ASSETS.JUMP_LEFT : CHARACTER_ASSETS.JUMP_RIGHT);
  }
  return getCharacterTextureKey(characterId, dir === 'left' ? CHARACTER_ASSETS.LEFT : CHARACTER_ASSETS.RIGHT);
}

export class Player {
  x: number;
  y: number;
  vx: number = 0;
  vy: number = 0;
  isOnGround: boolean = false;
  isDead: boolean = false;

  readonly HALF_W = 22;
  readonly HALF_H = 28;

  private characterId: string;
  private sprite: Phaser.GameObjects.Image;
  private _direction: CorgiDirection = 'left';
  private _state: CorgiState = 'idle';

  // idle-anim 전용
  private _animTimer: number = 0;
  private _animFrame: 0 | 1 = 0;
  private _idleFrames: [string, string];

  // shock 전용
  private _shockFrameIdx: number = 0;
  private _shockFrames: [string, string];

  constructor(scene: Phaser.Scene, x: number, y: number, characterId: string) {
    this.x = x;
    this.y = y;
    this.characterId = characterId;
    this._idleFrames = [
      getCharacterTextureKey(characterId, CHARACTER_ASSETS.IDLE_01),
      getCharacterTextureKey(characterId, CHARACTER_ASSETS.IDLE_02),
    ];
    this._shockFrames = [
      getCharacterTextureKey(characterId, CHARACTER_ASSETS.SHOCK_01),
      getCharacterTextureKey(characterId, CHARACTER_ASSETS.SHOCK_02),
    ];
    this.sprite = scene.add.image(x, y, resolveTextureKey(characterId, 'idle', this._direction));
    this.sprite.setDepth(DEPTH.PLAYER);
    this.sprite.setOrigin(0.5, 0.5);
    this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
  }

  /** 매 프레임 호출 — idle-anim / shock 상태일 때 프레임을 전환한다. */
  update(delta: number): void {
    if (this._state === 'idle-anim') {
      this._animTimer += delta;
      if (this._animTimer >= ANIM_FRAME_MS) {
        this._animTimer -= ANIM_FRAME_MS;
        this._animFrame = this._animFrame === 0 ? 1 : 0;
        this.sprite.setTexture(this._idleFrames[this._animFrame]);
        this.sprite.setDisplaySize(DISPLAY_SIZE, DISPLAY_SIZE); // idle: 887px 캔버스
      }
    } else if (this._state === 'gameover-fly' || this._state === 'fly-anim') {
      this.sprite.angle += GAMEOVER_FLY_ROT_SPEED * delta;
    } else if (this._state === 'shock') {
      this._animTimer += delta;
      if (this._animTimer >= SHOCK_FRAME_MS) {
        this._animTimer -= SHOCK_FRAME_MS;
        this._shockFrameIdx++;
        if (this._shockFrameIdx >= SHOCK_TOTAL_FRAMES) {
          // 애니메이션 완료 → idle 복귀
          this._state = 'idle';
          this.sprite.setTexture(resolveTextureKey(this.characterId, 'idle', this._direction));
          this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
        } else {
          this.sprite.setTexture(this._shockFrames[this._shockFrameIdx % 2]!);
          this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
        }
      }
    }
  }

  sync(): void {
    this.sprite.setPosition(this.x, this.y);
  }

  get bottom(): number { return this.y + this.HALF_H; }
  get top():    number { return this.y - this.HALF_H; }
  get left():   number { return this.x - this.HALF_W; }
  get right():  number { return this.x + this.HALF_W; }

  /** 착지/대기 상태로 전환하고 방향을 설정한다. idle-anim도 해제된다. 충격/게임오버 연출 중이면 무시한다. */
  setIdleDirection(dir: CorgiDirection): void {
    if (this._state === 'shock' || this._state === 'gameover' || this._state === 'gameover-fly') return;
    this._direction = dir;
    this._state = 'idle';
    this._animTimer = 0;
    this.sprite.angle = 0; // fly-anim에서 복귀 시 회전 초기화
    this.sprite.setTexture(resolveTextureKey(this.characterId, 'idle', dir));
    this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
  }

  /** 점프 시작 — 방향을 확정하고 점프 이미지로 전환한다. 충격/게임오버 연출 중이면 무시한다. */
  startJump(dir: CorgiDirection): void {
    if (this._state === 'shock' || this._state === 'gameover' || this._state === 'gameover-fly') return;
    this._direction = dir;
    this._state = 'jumping';
    this._animTimer = 0;
    this.sprite.setTexture(resolveTextureKey(this.characterId, 'jumping', dir));
    this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
  }

  /** idle-anim 시작 — 이미 애니메이션 중이거나 충격/게임오버 연출 중이면 무시한다. */
  startIdleAnimation(): void {
    if (this._state === 'idle-anim' || this._state === 'shock' || this._state === 'gameover' || this._state === 'gameover-fly') return;
    this._state = 'idle-anim';
    this._animTimer = 0;
    this._animFrame = 0;
    this.sprite.setTexture(this._idleFrames[0]);
    this.sprite.setDisplaySize(DISPLAY_SIZE, DISPLAY_SIZE); // idle: 887px 캔버스
  }

  /** 게임오버 이미지로 전환 — 이후 상태 변경 불가 */
  playGameOver(): void {
    this._state = 'gameover';
    this.sprite.setTexture(getCharacterTextureKey(this.characterId, CHARACTER_ASSETS.GAMEOVER));
    this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
  }

  /** 카메라 줌인 비행 연출: fly 이미지 + 연속 회전. 착지 성공 시 setIdleDirection()으로 복귀 가능. */
  startFlyAnim(): void {
    if (this._state === 'shock' || this._state === 'gameover' || this._state === 'gameover-fly') return;
    this._state = 'fly-anim';
    this.sprite.angle = 0;
    this.sprite.setTexture(getCharacterTextureKey(this.characterId, CHARACTER_ASSETS.GAMEOVER_FLY));
    this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
  }

  /** 낙사·풍선 튕김 게임오버: fly 이미지로 전환 + 연속 회전 — 이후 상태 변경 불가 */
  playGameOverFly(): void {
    this._state = 'gameover-fly';
    this.sprite.angle = 0;
    this.sprite.setTexture(getCharacterTextureKey(this.characterId, CHARACTER_ASSETS.GAMEOVER_FLY));
    this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
  }

  /** 충격 애니메이션 시작 (shock_01→02→01→02, 각 200ms, 총 800ms 후 idle 복귀) */
  playShock(): void {
    this._state         = 'shock';
    this._animTimer     = 0;
    this._shockFrameIdx = 0;
    this.sprite.setTexture(this._shockFrames[0]);
    this.sprite.setDisplaySize(DISPLAY_SIZE_LARGE, DISPLAY_SIZE_LARGE);
  }

  get direction(): CorgiDirection { return this._direction; }
  get state(): CorgiState         { return this._state; }

  destroy(): void {
    this.sprite.destroy();
  }
}
