import Phaser from 'phaser';
import { DEPTH, CAPSULE_FLY_CONFIG } from '@config/constants';

/** 월드→스크린 좌표 변환 (카메라 scroll 기준, zoom=1 전제) */
function worldToScreen(
  worldX: number,
  worldY: number,
  camera: Phaser.Cameras.Scene2D.Camera,
): { x: number; y: number } {
  const zoom = camera.zoom;
  const halfW = camera.width / 2;
  const halfH = camera.height / 2;
  return {
    x: (worldX - camera.scrollX - halfW) * zoom + halfW,
    y: (worldY - camera.scrollY - halfH) * zoom + halfH,
  };
}

/** 이미지를 HUD 레이어(scrollFactor=0)로 추가하는 헬퍼 */
function addHudImage(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  depth: number,
): Phaser.GameObjects.Image {
  return scene.add.image(x, y, key)
    .setScrollFactor(0)
    .setDepth(depth)
    .setInteractive(false);
}

// ─── FlyToHudSystem ─────────────────────────────────────────────────────────

export class FlyToHudSystem {
  private scene: Phaser.Scene;

  private objects: Phaser.GameObjects.Image[] = [];
  private timers: Phaser.Time.TimerEvent[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /**
   * 캐릭터 캡슐 Fly-to-HUD 연출 실행.
   *
   * @param worldX          캡슐 월드 X (획득 순간)
   * @param worldY          캡슐 월드 Y (획득 순간)
   * @param camera          인게임 메인 카메라
   * @param targetScreenX   목표 HUD 아이콘 스크린 X
   * @param targetScreenY   목표 HUD 아이콘 스크린 Y
   * @param targetContainer 도착 시 Bounce 효과 대상 Container (nullable)
   * @param onComplete      연출 완료 콜백
   */
  playCapsuleFly(
    worldX: number,
    worldY: number,
    camera: Phaser.Cameras.Scene2D.Camera,
    targetScreenX: number,
    targetScreenY: number,
    targetContainer: Phaser.GameObjects.Container | undefined,
    onComplete?: () => void,
  ): void {
    if (!this.scene.scene.isActive()) return;

    const start = worldToScreen(worldX, worldY, camera);
    this.phase1(start.x, start.y, targetScreenX, targetScreenY, targetContainer, onComplete);
  }

  /** Scene 종료 / 재시작 시 진행 중인 연출 모두 정리 */
  clearAll(): void {
    this.timers.forEach(t => t.remove(false));
    this.timers = [];
    this.objects.forEach(o => { if (o.active) o.destroy(); });
    this.objects = [];
  }

  // ─── Phase 1: 획득 강조 ────────────────────────────────────────────────────

  private phase1(
    sx: number, sy: number,
    tx: number, ty: number,
    targetContainer: Phaser.GameObjects.Container | undefined,
    onComplete?: () => void,
  ): void {
    const cfg  = CAPSULE_FLY_CONFIG;
    const D    = DEPTH.HUD + 10;

    // 버스트 이펙트 (독립 실행)
    const burst = addHudImage(this.scene, sx, sy, 'effect_capsule_acquire', D)
      .setAlpha(0.9)
      .setScale(cfg.ACQUIRE_BURST_START_SCALE)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.track(burst);
    this.scene.tweens.add({
      targets: burst,
      scale: cfg.ACQUIRE_BURST_END_SCALE,
      alpha: 0,
      duration: cfg.ACQUIRE_BURST_DURATION_MS,
      ease: 'Quad.easeOut',
      onComplete: () => this.destroyObj(burst),
    });

    // Glow (캡슐 뒤에 배치)
    const glow = addHudImage(this.scene, sx, sy, 'effect_capsule_glow', D - 1)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.track(glow);

    // 연출용 캡슐
    const capsule = addHudImage(this.scene, sx, sy, 'item_character_capsule', D + 1)
      .setDisplaySize(144, 144);
    this.track(capsule);
    const baseScale = capsule.scaleX;

    // Glow 페이드인
    this.scene.tweens.add({
      targets: glow,
      alpha: cfg.GLOW_ALPHA,
      scale: baseScale * cfg.FLY_START_SCALE * cfg.GLOW_SCALE_RATIO,
      duration: cfg.ACQUIRE_DURATION_MS,
      ease: 'Sine.easeOut',
    });

    // 캡슐 확대 + 부상
    this.scene.tweens.add({
      targets: capsule,
      scaleX: baseScale * cfg.FLY_START_SCALE,
      scaleY: baseScale * cfg.FLY_START_SCALE,
      y: sy - cfg.ACQUIRE_LIFT_Y,
      duration: cfg.ACQUIRE_DURATION_MS,
      ease: 'Back.easeOut',
      onComplete: () => {
        glow.setPosition(capsule.x, capsule.y);
        this.phase2(capsule, glow, baseScale, sx, capsule.y, tx, ty, targetContainer, onComplete);
      },
    });
  }

  // ─── Phase 2+3: 비행 + Sparkle / Glow 잔상 ─────────────────────────────────

  private phase2(
    capsule: Phaser.GameObjects.Image,
    glow: Phaser.GameObjects.Image,
    baseScale: number,
    sx: number, sy: number,
    tx: number, ty: number,
    targetContainer: Phaser.GameObjects.Container | undefined,
    onComplete?: () => void,
  ): void {
    const cfg  = CAPSULE_FLY_CONFIG;
    const D    = DEPTH.HUD + 10;

    // 2차 Bezier 제어점: 출발점 위로 솟았다가 목표로 꺾이는 호
    const controlX = sx + (tx - sx) * 0.2;
    const controlY = Math.min(sy, ty) - cfg.FLY_CURVE_OFFSET;

    // Sparkle 타이머
    const sparkleTimer = this.scene.time.addEvent({
      delay: cfg.SPARKLE_EMIT_INTERVAL_MS,
      loop: true,
      callback: () => {
        if (!capsule.active) return;
        const scale = Phaser.Math.FloatBetween(cfg.SPARKLE_SCALE_MIN, cfg.SPARKLE_SCALE_MAX);
        const sp = addHudImage(this.scene, capsule.x, capsule.y, 'effect_capsule_sparkle', D - 1)
          .setScale(scale)
          .setAlpha(1)
          .setAngle(Phaser.Math.Between(0, 360))
          .setBlendMode(Phaser.BlendModes.ADD);
        this.track(sp);
        this.scene.tweens.add({
          targets: sp,
          alpha: 0,
          scale: scale * 0.3,
          x: sp.x + Phaser.Math.Between(-cfg.SPARKLE_SPREAD, cfg.SPARKLE_SPREAD),
          y: sp.y + Phaser.Math.Between(-cfg.SPARKLE_SPREAD, cfg.SPARKLE_SPREAD),
          duration: cfg.SPARKLE_LIFESPAN_MS,
          ease: 'Quad.easeOut',
          onComplete: () => this.destroyObj(sp),
        });
      },
    });
    this.timers.push(sparkleTimer);

    // Glow 잔상 타이머
    const glowTrailTimer = this.scene.time.addEvent({
      delay: cfg.GLOW_TRAIL_INTERVAL_MS,
      loop: true,
      callback: () => {
        if (!capsule.active) return;
        const trail = addHudImage(this.scene, capsule.x, capsule.y, 'effect_capsule_glow', D - 2)
          .setAlpha(cfg.GLOW_ALPHA * 0.4)
          .setScale(glow.scaleX * 0.75)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.track(trail);
        this.scene.tweens.add({
          targets: trail,
          alpha: 0,
          scale: trail.scaleX * 1.4,
          duration: cfg.GLOW_TRAIL_LIFESPAN_MS,
          ease: 'Quad.easeOut',
          onComplete: () => this.destroyObj(trail),
        });
      },
    });
    this.timers.push(glowTrailTimer);

    // Bezier 이동 Tween
    const tweenObj = { t: 0 };
    const startScale = baseScale * cfg.FLY_START_SCALE;
    const endScale   = baseScale * cfg.FLY_END_SCALE;

    this.scene.tweens.add({
      targets: tweenObj,
      t: 1,
      duration: cfg.FLY_DURATION_MS,
      ease: 'Quad.easeIn',
      onUpdate: () => {
        const t  = tweenObj.t;
        const mt = 1 - t;
        const bx = mt * mt * sx + 2 * mt * t * controlX + t * t * tx;
        const by = mt * mt * sy + 2 * mt * t * controlY + t * t * ty;

        capsule.setPosition(bx, by);
        const sc = Phaser.Math.Linear(startScale, endScale, t);
        capsule.setScale(sc);
        capsule.setAngle(t * cfg.FLY_ROTATION_DEG);

        const gs = sc * cfg.GLOW_SCALE_RATIO;
        glow.setPosition(bx, by);
        glow.setScale(gs);
      },
      onComplete: () => {
        // 파티클 타이머 중단
        sparkleTimer.remove(false);
        glowTrailTimer.remove(false);
        this.removeTimer(sparkleTimer);
        this.removeTimer(glowTrailTimer);

        this.phase4(capsule, glow, tx, ty, targetContainer, onComplete);
      },
    });
  }

  // ─── Phase 4: 도착 연출 ────────────────────────────────────────────────────

  private phase4(
    capsule: Phaser.GameObjects.Image,
    glow: Phaser.GameObjects.Image,
    tx: number, ty: number,
    targetContainer: Phaser.GameObjects.Container | undefined,
    onComplete?: () => void,
  ): void {
    const cfg  = CAPSULE_FLY_CONFIG;
    const D    = DEPTH.HUD + 10;

    // 캡슐 흡수
    this.scene.tweens.add({
      targets: [capsule, glow],
      scale: 0.05,
      alpha: 0,
      duration: cfg.ABSORB_DURATION_MS,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.destroyObj(capsule);
        this.destroyObj(glow);
      },
    });

    // 충격파 링
    const ring = addHudImage(this.scene, tx, ty, 'effect_capsule_arrival_ring', D + 2)
      .setAlpha(0.9)
      .setScale(cfg.ARRIVAL_RING_START_SCALE)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.track(ring);
    this.scene.tweens.add({
      targets: ring,
      scale: cfg.ARRIVAL_RING_END_SCALE,
      alpha: 0,
      duration: cfg.ARRIVAL_RING_DURATION_MS,
      ease: 'Quad.easeOut',
      onComplete: () => this.destroyObj(ring),
    });

    // 별 버스트
    for (let i = 0; i < cfg.ARRIVAL_SPARKLE_COUNT; i++) {
      const angle = (i / cfg.ARRIVAL_SPARKLE_COUNT) * Math.PI * 2;
      const dist  = Phaser.Math.Between(30, cfg.ARRIVAL_SPARKLE_SPREAD);
      const sp = addHudImage(this.scene, tx, ty, 'effect_capsule_sparkle', D + 1)
        .setScale(Phaser.Math.FloatBetween(0.15, 0.3))
        .setAlpha(1)
        .setAngle(Phaser.Math.Between(0, 360))
        .setBlendMode(Phaser.BlendModes.ADD);
      this.track(sp);
      this.scene.tweens.add({
        targets: sp,
        x: tx + Math.cos(angle) * dist,
        y: ty + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.05,
        duration: cfg.ARRIVAL_SPARKLE_LIFESPAN_MS,
        ease: 'Quad.easeOut',
        onComplete: () => this.destroyObj(sp),
      });
    }

    // HUD Bounce
    if (targetContainer && targetContainer.active) {
      const dur = cfg.HUD_BOUNCE_DURATION_MS / 3;
      this.scene.tweens.add({
        targets: targetContainer,
        scaleX: cfg.HUD_BOUNCE_MAX_SCALE,
        scaleY: cfg.HUD_BOUNCE_MAX_SCALE,
        duration: dur,
        ease: 'Sine.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: targetContainer,
            scaleX: cfg.HUD_BOUNCE_MIN_SCALE,
            scaleY: cfg.HUD_BOUNCE_MIN_SCALE,
            duration: dur,
            ease: 'Sine.easeIn',
            onComplete: () => {
              this.scene.tweens.add({
                targets: targetContainer,
                scaleX: 1,
                scaleY: 1,
                duration: dur,
                ease: 'Sine.easeOut',
                onComplete: () => {
                  targetContainer.setScale(1); // 보정
                  onComplete?.();
                },
              });
            },
          });
        },
      });
    } else {
      this.scene.time.delayedCall(cfg.HUD_BOUNCE_DURATION_MS, () => onComplete?.());
    }
  }

  // ─── 유틸 ──────────────────────────────────────────────────────────────────

  private track(obj: Phaser.GameObjects.Image): void {
    this.objects.push(obj);
  }

  private destroyObj(obj: Phaser.GameObjects.Image): void {
    const idx = this.objects.indexOf(obj);
    if (idx !== -1) this.objects.splice(idx, 1);
    if (obj.active) obj.destroy();
  }

  private removeTimer(timer: Phaser.Time.TimerEvent): void {
    const idx = this.timers.indexOf(timer);
    if (idx !== -1) this.timers.splice(idx, 1);
  }
}
