import Phaser from 'phaser';
import type { CloudIsland } from '@entities/CloudIsland';
import { DEPTH, ITEM_CONFIG } from '@config/constants';

export class CharacterCapsuleItemSystem {
  private scene: Phaser.Scene;

  private attachedCloud: CloudIsland | null = null;
  private capsuleImage: Phaser.GameObjects.Image | null = null;
  private capsuleActive: boolean = false;
  private floatTime: number = 0;

  private p1CloudCount: number = 0;
  private nextSpawnAt: number;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.nextSpawnAt = ITEM_CONFIG.CAPSULE_ITEM_FIRST_SPAWN;
  }

  get attachedCloudId(): string | null { return this.attachedCloud?.id ?? null; }

  onPattern1CloudSpawned(
    cloud: CloudIsland,
    ...occupiedCloudIds: (string | null)[]
  ): void {
    this.p1CloudCount++;
    if (this.capsuleActive || this.p1CloudCount < this.nextSpawnAt) return;

    if (occupiedCloudIds.some((id) => id !== null && id === cloud.id)) {
      this.nextSpawnAt = this.p1CloudCount + 1;
      return;
    }

    this.attachToCloud(cloud);
    this.scheduleNext();
  }

  update(delta: number, cameraScrollY: number): void {
    if (!this.capsuleActive || !this.capsuleImage || !this.attachedCloud) return;

    if (this.attachedCloud.isFalling) {
      this.removeCapsule();
      return;
    }

    this.floatTime += delta / 1000;
    const floatOffset = Math.sin(this.floatTime * Math.PI * 1.2) * 8;

    this.capsuleImage.setPosition(
      this.attachedCloud.x,
      this.attachedCloud.topY - ITEM_CONFIG.CAPSULE_ITEM_HOVER_Y + floatOffset,
    );

    if (this.attachedCloud.y > cameraScrollY + 2100) {
      this.removeCapsule();
    }
  }

  /** 플레이어가 구름에 착지했을 때 호출. 해당 구름에 캡슐이 있으면 true 반환. */
  checkLanding(cloud: CloudIsland): boolean {
    if (!this.capsuleActive || this.attachedCloud?.id !== cloud.id) return false;
    this.removeCapsule();
    return true;
  }

  onCloudRemoved(cloud: CloudIsland): void {
    if (this.attachedCloud?.id === cloud.id) {
      this.removeCapsule();
    }
  }

  clearAll(): void {
    this.removeCapsule();
  }

  // ─── private ───────────────────────────────────────────

  private attachToCloud(cloud: CloudIsland): void {
    this.attachedCloud = cloud;
    this.capsuleActive = true;
    this.floatTime = 0;

    this.capsuleImage = this.scene.add
      .image(cloud.x, cloud.topY - ITEM_CONFIG.CAPSULE_ITEM_HOVER_Y, 'item_character_capsule')
      .setDisplaySize(144, 144)
      .setDepth(DEPTH.ITEM);
  }

  private removeCapsule(): void {
    this.capsuleActive = false;
    this.attachedCloud = null;
    this.capsuleImage?.destroy();
    this.capsuleImage = null;
  }

  private scheduleNext(): void {
    const interval = Phaser.Math.Between(
      ITEM_CONFIG.CAPSULE_ITEM_SPAWN_MIN,
      ITEM_CONFIG.CAPSULE_ITEM_SPAWN_MAX,
    );
    this.nextSpawnAt = this.p1CloudCount + Math.max(1, interval);
  }
}
