import Phaser from 'phaser';
import { DEPTH } from '@config/constants';
import { UI_LAYOUT, ACTION_AREA_TOP } from '@config/uiLayout';
import { BASE_WIDTH, BASE_HEIGHT } from '@config/gameConfig';

/**
 * 하단 액션(버튼) 영역 배경 패널.
 *
 * ui_action_panel_wood 텍스처를 패널 영역 전체에 맞춰 표시한다.
 * 텍스처가 없으면 기존 반투명 사각형으로 폴백한다.
 */
export class ActionPanel {
  private panelBg: Phaser.GameObjects.Graphics | null = null;
  private panelImg: Phaser.GameObjects.Image | null = null;

  readonly top: number    = ACTION_AREA_TOP;
  readonly height: number = UI_LAYOUT.action.height;
  readonly centerY: number = ACTION_AREA_TOP + UI_LAYOUT.action.height / 2;

  constructor(scene: Phaser.Scene) {
    if (scene.textures.exists('ui_action_panel_wood')) {
      const src = scene.textures.get('ui_action_panel_wood').getSourceImage() as HTMLImageElement;
      const scale = 1.5;
      const panelOffsetY = 120; // 양수 → 아래로 이동 (패널 일부가 화면 밖으로)
      const baseH = src.width > 0 ? Math.round(BASE_WIDTH * src.height / src.width) : UI_LAYOUT.action.height;
      this.panelImg = scene.add.image(BASE_WIDTH / 2, BASE_HEIGHT + panelOffsetY, 'ui_action_panel_wood')
        .setOrigin(0.5, 1)
        .setDisplaySize(Math.round(BASE_WIDTH * scale), Math.round(baseH * scale))
        .setScrollFactor(0)
        .setDepth(DEPTH.HUD - 2);
    } else {
      this.panelBg = scene.add.graphics()
        .setScrollFactor(0)
        .setDepth(DEPTH.HUD - 2);
      this.panelBg.fillStyle(0x000510, 0.52);
      this.panelBg.fillRect(0, ACTION_AREA_TOP, BASE_WIDTH, UI_LAYOUT.action.height);
      this.panelBg.lineStyle(1.5, 0x4466bb, 0.5);
      this.panelBg.lineBetween(0, ACTION_AREA_TOP, BASE_WIDTH, ACTION_AREA_TOP);
    }
  }

  setVisible(visible: boolean): void {
    this.panelImg?.setVisible(visible);
    this.panelBg?.setVisible(visible);
  }

  destroy(): void {
    this.panelImg?.destroy();
    this.panelImg = null;
    this.panelBg?.destroy();
    this.panelBg = null;
  }
}
