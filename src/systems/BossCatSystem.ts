import Phaser from 'phaser';
import { BOSS_CAT, DEPTH } from '@config/constants';
import { BASE_WIDTH, BASE_HEIGHT } from '@config/baseDimensions';

export enum BossCatState {
  IDLE     = 'idle',
  ENTERING = 'entering',
  ACTIVE   = 'active',
  EXITING  = 'exiting',
}

/**
 * 고양이 보스 등장 연출 시스템.
 *
 * - 화면 하단에서 올라왔다가 내려가는 세 단계 연출(Enter / Active / Exit)을 관리한다.
 * - 활성 중 화살표 진자 운동 속도 증가(Time Boost와 동일한 wheelDelta 배율)를 알린다.
 * - 활성 중 화면 위로 추가 스크롤할 양(px)을 update()에서 반환한다.
 * - GameScene의 카메라 / 화살표 로직이 이 값을 소비한다.
 */
export class BossCatSystem {
  private scene: Phaser.Scene;
  private state: BossCatState = BossCatState.IDLE;

  private bossImage:  Phaser.GameObjects.Image | null = null;
  private cloudImage: Phaser.GameObjects.Image | null = null;
  private enterTween: Phaser.Tweens.Tween | null = null;
  private exitTween:  Phaser.Tweens.Tween | null = null;
  private bobTween:   Phaser.Tweens.Tween | null = null;
  private biteTimer:  Phaser.Time.TimerEvent | null = null;
  private activeTimer: Phaser.Time.TimerEvent | null = null;

  private displayWidth:  number = 0;
  private displayHeight: number = 0;
  private targetScreenY: number = BASE_HEIGHT;
  private offscreenY:    number = BASE_HEIGHT;

  // 스크롤 단계 (가속 → 정속 → 감속)
  private scrollPhase: 'none' | 'accel' | 'steady' | 'decel' = 'none';
  private scrollElapsed: number = 0;
  private scrollCurrentSpeed: number = 0;

  // 프레임 교번용
  private biteIsFrame2: boolean = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  // ─── 공개 API ────────────────────────────────────────────────

  get isArrowBoostActive(): boolean {
    return this.state === BossCatState.ACTIVE;
  }

  get currentState(): BossCatState {
    return this.state;
  }

  /**
   * 매 프레임 호출 (GameScene.update() 내부, isDangerSlow 이후에만 도달).
   * 반환값: 이번 프레임에 카메라를 위로 움직여야 할 양(px). 0이면 무시.
   */
  update(delta: number): number {
    if (this.state === BossCatState.IDLE) return 0;
    return this.updateScroll(delta);
  }

  /** 보스 등장 트리거. IDLE 상태일 때만 동작. */
  trigger(): void {
    if (!BOSS_CAT.ENABLED) return;
    if (this.state !== BossCatState.IDLE) return;
    this.startEntering();
  }

  /** 씬 종료·게임오버 시 모든 상태와 오브젝트를 즉시 정리한다. */
  clearAll(): void {
    this.cleanup();
  }

  // ─── Phase 1: 등장 ───────────────────────────────────────────

  private startEntering(): void {
    this.state = BossCatState.ENTERING;
    this.createBossImage();

    if (!this.bossImage) return;

    this.bossImage.y = this.offscreenY;
    this.bossImage.setVisible(true);

    this.enterTween = this.scene.tweens.add({
      targets: this.bossImage,
      y: this.targetScreenY,
      duration: BOSS_CAT.ENTER_DURATION_MS,
      ease: 'Sine.easeOut',
      onComplete: () => {
        this.enterTween = null;
        this.startActive();
      },
    });
  }

  // ─── Phase 2: 활성 ───────────────────────────────────────────

  private startActive(): void {
    this.state = BossCatState.ACTIVE;

    this.startBiteAnimation();
    this.startBobbing();

    this.scrollPhase  = 'accel';
    this.scrollElapsed = 0;
    this.scrollCurrentSpeed = 0;

    this.activeTimer = this.scene.time.addEvent({
      delay: BOSS_CAT.ACTIVE_DURATION_MS,
      callback: this.startExiting,
      callbackScope: this,
    });
  }

  private startBobbing(): void {
    if (!this.bossImage) return;
    // targetScreenY를 중심으로 위아래 BOB_AMPLITUDE_PX만큼 진동
    this.bobTween = this.scene.tweens.add({
      targets: this.bossImage,
      y: this.targetScreenY - BOSS_CAT.BOB_AMPLITUDE_PX,
      duration: BOSS_CAT.BOB_DURATION_MS,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
  }

  private stopBobbing(): void {
    if (this.bobTween) {
      this.bobTween.stop();
      this.bobTween = null;
      // 퇴장 Tween 시작 전 Y를 targetScreenY로 복구
      if (this.bossImage) this.bossImage.y = this.targetScreenY;
    }
  }

  private startBiteAnimation(): void {
    this.biteIsFrame2 = true;
    this.bossImage?.setTexture('boss_cat_02');

    this.biteTimer = this.scene.time.addEvent({
      delay: BOSS_CAT.BITE_FRAME_DURATION_MS,
      loop: true,
      callback: () => {
        if (!this.bossImage) return;
        this.biteIsFrame2 = !this.biteIsFrame2;
        this.bossImage.setTexture(this.biteIsFrame2 ? 'boss_cat_02' : 'boss_cat_03');
      },
    });
  }

  private stopBiteAnimation(): void {
    this.biteTimer?.remove();
    this.biteTimer = null;
  }

  // ─── Phase 3: 퇴장 ───────────────────────────────────────────

  private startExiting(): void {
    this.state = BossCatState.EXITING;
    this.activeTimer = null;

    this.stopBiteAnimation();
    this.stopBobbing();
    this.bossImage?.setTexture('boss_cat_01');

    // 감속 완료 후 화면 아래로 퇴장
    this.scrollPhase   = 'decel';
    this.scrollElapsed = 0;

    this.scene.time.delayedCall(BOSS_CAT.SCROLL_DECEL_DURATION_MS, () => {
      this.startExitTween();
    });
  }

  private startExitTween(): void {
    if (!this.bossImage) {
      this.cleanup();
      return;
    }

    this.exitTween = this.scene.tweens.add({
      targets: this.bossImage,
      y: this.offscreenY,
      duration: BOSS_CAT.EXIT_DURATION_MS,
      ease: 'Sine.easeIn',
      onComplete: () => {
        this.exitTween = null;
        this.cleanup();
      },
    });
  }

  // ─── 스크롤 계산 ─────────────────────────────────────────────

  private updateScroll(delta: number): number {
    if (this.scrollPhase === 'none') return 0;

    const target = BOSS_CAT.SCROLL_SPEED_PX_PER_SEC;

    if (this.scrollPhase === 'accel') {
      this.scrollElapsed += delta;
      const t = Math.min(this.scrollElapsed / BOSS_CAT.SCROLL_ACCEL_DURATION_MS, 1);
      this.scrollCurrentSpeed = t * target;
      if (t >= 1) this.scrollPhase = 'steady';
    } else if (this.scrollPhase === 'steady') {
      this.scrollCurrentSpeed = target;
    } else if (this.scrollPhase === 'decel') {
      this.scrollElapsed += delta;
      const t = Math.min(this.scrollElapsed / BOSS_CAT.SCROLL_DECEL_DURATION_MS, 1);
      this.scrollCurrentSpeed = (1 - t) * target;
      if (t >= 1) {
        this.scrollPhase = 'none';
        this.scrollCurrentSpeed = 0;
      }
    }

    return this.scrollCurrentSpeed * (delta / 1000);
  }

  // ─── 보스 이미지 생성 ────────────────────────────────────────

  private createBossImage(): void {
    this.bossImage?.destroy();
    this.bossImage = null;
    this.cloudImage?.destroy();
    this.cloudImage = null;

    this.bossImage = this.scene.add.image(BASE_WIDTH / 2, 0, 'boss_cat_01')
      .setOrigin(0.5, 1)   // 기준점: 하단 중앙
      .setScrollFactor(0)  // 화면(뷰포트) 고정
      .setDepth(DEPTH.BOSS);

    // 가로세로 비율 유지: WIDTH_RATIO로 가로를 결정하고, 세로는 비율로 계산
    const src = this.bossImage.texture.getSourceImage() as HTMLImageElement;
    const aspectRatio = src.width > 0 ? src.width / src.height : 1;
    this.displayWidth  = BASE_WIDTH * BOSS_CAT.WIDTH_RATIO;
    this.displayHeight = this.displayWidth / aspectRatio;

    this.bossImage.setDisplaySize(this.displayWidth, this.displayHeight);

    // origin(0.5, 1) 기준: Y = 이미지 하단 위치
    this.targetScreenY = BASE_HEIGHT - 100;                 // 양수 → 위로 이동
    this.offscreenY    = BASE_HEIGHT + this.displayHeight; // 화면 아래 완전히 숨김

    // 보스 위를 덮는 구름 오버레이 (화면 고정, 보스보다 위 / 하단 UI보다 아래)
    if (this.scene.textures.exists('boss_cat_cloud')) {
      const cloudSrc = this.scene.textures.get('boss_cat_cloud').getSourceImage() as HTMLImageElement;
      const cloudScale = 1.8;    // ← 가로·세로 동일 배율
      const cloudOffsetY = 80;   // ← 양수 → 아래로 이동 (일부 화면 밖으로)
      const cloudBaseH = cloudSrc.width > 0 ? Math.round(BASE_WIDTH * cloudSrc.height / cloudSrc.width) : 200;
      this.cloudImage = this.scene.add.image(BASE_WIDTH / 2, BASE_HEIGHT + cloudOffsetY, 'boss_cat_cloud')
        .setOrigin(0.5, 1)
        .setDisplaySize(Math.round(BASE_WIDTH * cloudScale), Math.round(cloudBaseH * cloudScale))
        .setScrollFactor(0)
        .setDepth(DEPTH.BOSS_CLOUD);
    }
  }

  // ─── 정리 ────────────────────────────────────────────────────

  private cleanup(): void {
    this.state = BossCatState.IDLE;

    this.scrollPhase = 'none';
    this.scrollCurrentSpeed = 0;
    this.scrollElapsed = 0;

    this.enterTween?.stop();
    this.enterTween = null;
    this.exitTween?.stop();
    this.exitTween = null;
    this.bobTween?.stop();
    this.bobTween = null;

    this.stopBiteAnimation();

    this.activeTimer?.remove();
    this.activeTimer = null;

    this.bossImage?.destroy();
    this.bossImage = null;
    this.cloudImage?.destroy();
    this.cloudImage = null;
  }
}
