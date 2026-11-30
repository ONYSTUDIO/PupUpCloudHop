import Phaser from 'phaser';
import type { CloudIsland } from '@entities/CloudIsland';
import { DEPTH, ITEM_CONFIG } from '@config/constants';

interface CapsuleEntry {
  cloud: CloudIsland;
  image: Phaser.GameObjects.Image;
  floatTime: number;
}

export class CharacterCapsuleItemSystem {
  private scene: Phaser.Scene;

  private capsules: CapsuleEntry[] = [];

  private p1CloudCount: number = 0;
  private nextSpawnAt: number;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.nextSpawnAt = ITEM_CONFIG.CAPSULE_ITEM_FIRST_SPAWN;
  }

  /** GameScene에서 충돌 체크용 — 현재 활성 캡슐이 붙은 구름 ID 목록 */
  get attachedCloudIds(): string[] {
    return this.capsules.map(c => c.cloud.id);
  }

  /** 기존 단일 ID 호환용 (충돌 체크 첫 번째 항목) */
  get attachedCloudId(): string | null {
    return this.capsules[0]?.cloud.id ?? null;
  }

  onPattern1CloudSpawned(
    cloud: CloudIsland,
    ...occupiedCloudIds: (string | null)[]
  ): void {
    this.p1CloudCount++;
    if (this.p1CloudCount < this.nextSpawnAt) return;

    if (occupiedCloudIds.some((id) => id !== null && id === cloud.id)) {
      this.nextSpawnAt = this.p1CloudCount + 1;
      return;
    }
    // 이미 이 구름에 캡슐이 있으면 스킵
    if (this.capsules.some(c => c.cloud.id === cloud.id)) {
      this.nextSpawnAt = this.p1CloudCount + 1;
      return;
    }

    this.attachToCloud(cloud);
    this.scheduleNext();
  }

  update(delta: number, cameraScrollY: number): void {
    for (let i = this.capsules.length - 1; i >= 0; i--) {
      const entry = this.capsules[i]!;

      if (entry.cloud.isFalling) {
        this.removeEntry(i);
        continue;
      }

      entry.floatTime += delta / 1000;
      const floatOffset = Math.sin(entry.floatTime * Math.PI * 1.2) * 8;

      entry.image.setPosition(
        entry.cloud.x,
        entry.cloud.topY - ITEM_CONFIG.CAPSULE_ITEM_HOVER_Y + floatOffset,
      );

      if (entry.cloud.y > cameraScrollY + 2100) {
        this.removeEntry(i);
      }
    }
  }

  /**
   * 플레이어가 구름에 착지했을 때 호출.
   * 캡슐이 있으면 월드 좌표(연출용)를 반환하고 캡슐을 제거한다. 없으면 null.
   */
  checkLanding(cloud: CloudIsland): { worldX: number; worldY: number } | null {
    const idx = this.capsules.findIndex(c => c.cloud.id === cloud.id);
    if (idx === -1) return null;

    const entry = this.capsules[idx]!;
    const worldX = entry.cloud.x;
    const worldY = entry.cloud.topY - ITEM_CONFIG.CAPSULE_ITEM_HOVER_Y;
    this.removeEntry(idx);
    return { worldX, worldY };
  }

  onCloudRemoved(cloud: CloudIsland): void {
    const idx = this.capsules.findIndex(c => c.cloud.id === cloud.id);
    if (idx !== -1) this.removeEntry(idx);
  }

  clearAll(): void {
    for (let i = this.capsules.length - 1; i >= 0; i--) {
      this.removeEntry(i);
    }
  }

  // ─── private ───────────────────────────────────────────

  private attachToCloud(cloud: CloudIsland): void {
    const image = this.scene.add
      .image(cloud.x, cloud.topY - ITEM_CONFIG.CAPSULE_ITEM_HOVER_Y, 'item_character_capsule')
      .setDisplaySize(144, 144)
      .setDepth(DEPTH.ITEM);

    this.capsules.push({ cloud, image, floatTime: 0 });
  }

  private removeEntry(idx: number): void {
    const entry = this.capsules[idx];
    if (entry) {
      entry.image.destroy();
      this.capsules.splice(idx, 1);
    }
  }

  private scheduleNext(): void {
    const interval = Phaser.Math.Between(
      ITEM_CONFIG.CAPSULE_ITEM_SPAWN_MIN,
      ITEM_CONFIG.CAPSULE_ITEM_SPAWN_MAX,
    );
    this.nextSpawnAt = this.p1CloudCount + Math.max(1, interval);
  }
}
