import Phaser from 'phaser';
import { SCENE_KEYS } from '@config/constants';
import { BASE_WIDTH, BASE_HEIGHT } from '@config/gameConfig';
import { CHARACTERS, type CharacterId } from '@config/characters';
import { CHARACTER_ASSETS, getCharacterTextureKey, getCharacterAssetPath } from '@config/characterAssets';
import { SaveManager } from '@managers/SaveManager';
import { profileService } from '@services/ProfileService';

// ─── Slot Policy ───────────────────────────────────────────────────────────
// 최초 빈 슬롯 수. 획득 캐릭터 슬롯 + 빈 슬롯 4개로 시작.
// 모든 캐릭터가 채워진 뒤에는 빈 슬롯 1개만 유지 (미래 캐릭터 예고).
const INITIAL_EMPTY_SLOTS = 4;

// ─── Color Palette ─────────────────────────────────────────────────────────
const C = {
  BG:             0xFFF5E6,
  HEADER:         0xE07000,
  HEADER_BORDER:  0xC05000,
  SLOT_BG:        0xFFE4B5,
  SLOT_BORDER:    0xDDAA66,
  SLOT_SEL:       0xF5C842,
  SLOT_SEL_BDR:   0xDAA520,
  SLOT_EMPTY_BG:  0xF0E8D8,
  SLOT_EMPTY_BDR: 0xCCBBA0,
  COMPANION_DOT:  0xFF4040,
  CARD_BG:        0xFFFBF0,
  CARD_BORDER:    0xEED98C,
  ISLAND:         0xFFFFFF,
  ATTR_PILL:      0xFF8C00,
  BTN_GO:         0xF5C842,
  BTN_GO_BDR:     0xDAA520,
  BTN_ON:         0x88BB44,
  BTN_ON_BDR:     0x669922,
  BTN_LOCKED:     0xBBBBBB,
  BTN_LOCKED_BDR: 0x999999,
} as const;

// ─── Layout Constants ───────────────────────────────────────────────────────
const HUD_H         = 160;
const SLOT_CENTER_Y = 358;
const SLOT_SIZE     = 195;
const SLOT_GAP      = 16;
const LIST_VIEW_W   = 940;
const LIST_VIEW_X   = (BASE_WIDTH - LIST_VIEW_W) / 2;  // 70

const CARD_X        = 40;
const CARD_Y        = 480;
const CARD_W        = BASE_WIDTH - 80;   // 1000
const CARD_H        = 1200;
const CARD_R        = 36;

const CHAR_Y        = 748;
const CHAR_SIZE     = 320;
const ISLAND_Y      = CHAR_Y + 160;

const NAME_Y        = 1020;
const ATTR_PILL_Y   = 1120;
const ATTR_DESC_Y   = 1210;
const COMPANION_Y   = 1360;

const BTN_Y         = BASE_HEIGHT - 100;  // 1820
const BTN_W         = 700;
const BTN_H         = 110;
const BTN_R         = 55;

const DRAG_THRESHOLD = 8;

const CHAR_ORDER: readonly CharacterId[] = [
  'corgi',
  'cocker_spaniel_black',
  'pomeranian_white',
  'poodle_brown',
  'shih_tzu',
] as const;

// ─── Scene Data ─────────────────────────────────────────────────────────────
interface MyPetSceneData { from?: string }

// ─── MyPetScene ─────────────────────────────────────────────────────────────
export class MyPetScene extends Phaser.Scene {
  private fromScene: string = SCENE_KEYS.MAIN;
  private saveManager!: SaveManager;
  private ownedSetCache: Set<string> = new Set();

  private selectedPetId!: CharacterId;
  private activePetId!: CharacterId;
  private ownedChars: CharacterId[] = [];   // 획득한 캐릭터 목록 (CHAR_ORDER 순)

  // Slot scroll state
  private slotContainer!: Phaser.GameObjects.Container;
  private slotContainerBaseX: number = 0;
  private scrollX: number = 0;
  private maxScrollX: number = 0;
  private dragStartX: number = 0;
  private dragStartScrollX: number = 0;
  private dragMoved: boolean = false;
  private isDragging: boolean = false;
  private listMask!: Phaser.Display.Masks.GeometryMask;

  // Per-slot refs (owned slots only)
  private slotGfxMap   = new Map<CharacterId, Phaser.GameObjects.Graphics>();
  private slotBadgeMap = new Map<CharacterId, Phaser.GameObjects.Text>();

  // Preview elements
  private previewImage!: Phaser.GameObjects.Image;
  private petNameText!: Phaser.GameObjects.Text;
  private attrPillBg!: Phaser.GameObjects.Graphics;
  private attrPillText!: Phaser.GameObjects.Text;
  private attrDescText!: Phaser.GameObjects.Text;
  private companionBadge!: Phaser.GameObjects.Text;

  // Action button
  private btnBg!: Phaser.GameObjects.Graphics;
  private btnText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: SCENE_KEYS.MY_PET });
  }

  init(data: MyPetSceneData): void {
    this.fromScene = data?.from ?? SCENE_KEYS.MAIN;
    // init()에서 SaveManager를 미리 생성해 preload/create 양쪽에서 동일한 보유 목록 사용
    this.saveManager    = new SaveManager();
    this.ownedSetCache  = new Set(this.saveManager.getOwnedCharacterIds());
  }

  preload(): void {
    CHAR_ORDER
      .filter(id => this.ownedSetCache.has(id))
      .forEach(id => {
        const key = getCharacterTextureKey(id, CHARACTER_ASSETS.IDLE_01);
        if (!this.textures.exists(key)) {
          this.load.image(key, getCharacterAssetPath(id, CHARACTER_ASSETS.IDLE_01));
        }
      });
  }

  create(): void {
    this.slotGfxMap.clear();
    this.slotBadgeMap.clear();

    this.activePetId   = this.saveManager.getSelectedCharacterId() as CharacterId;
    this.selectedPetId = this.activePetId;
    this.ownedChars    = this.getOwnedCharsInOrder();

    this.drawBg();
    this.drawHud();
    this.buildSlotList();
    this.buildPreviewCard();
    this.buildActionButton();
    this.registerInput();

    this.refreshAllSlotBorders();
    this.refreshCompanionBadges();
    this.updatePreview(this.selectedPetId);
  }

  shutdown(): void {
    this.listMask?.destroy();
    this.input.off('pointerdown', this.onPointerDown, this);
    this.input.off('pointermove', this.onPointerMove, this);
    this.input.off('pointerup',   this.onPointerUp,   this);
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private getOwnedCharsInOrder(): CharacterId[] {
    const ownedSet = new Set(this.saveManager.getOwnedCharacterIds());
    return CHAR_ORDER.filter(id => ownedSet.has(id));
  }

  private getEmptySlotCount(ownedCount: number): number {
    const totalDefined = CHAR_ORDER.length;
    // 모든 캐릭터 획득 후: 빈 슬롯 1개 (미래 캐릭터 예고)
    if (ownedCount >= totalDefined) return 1;
    // 획득 중: 최초 빈 슬롯 4개에서 획득한 수만큼 감소
    return INITIAL_EMPTY_SLOTS + 1 - ownedCount;
  }

  private closeScene(): void {
    this.scene.stop();
    this.scene.resume(this.fromScene);
  }

  // ─── Background ────────────────────────────────────────────────────────────

  private drawBg(): void {
    const g = this.add.graphics();
    g.fillStyle(C.BG, 1);
    g.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
  }

  // ─── HUD ───────────────────────────────────────────────────────────────────

  private drawHud(): void {
    const hg = this.add.graphics();
    hg.fillStyle(C.HEADER, 1);
    hg.fillRect(0, 0, BASE_WIDTH, HUD_H);
    hg.lineStyle(3, C.HEADER_BORDER, 1);
    hg.lineBetween(0, HUD_H, BASE_WIDTH, HUD_H);

    // Back button
    this.add.rectangle(80, HUD_H / 2, 100, 100, 0xffffff, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.closeScene());
    this.add.text(80, HUD_H / 2, '‹', {
      fontSize: '76px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);

    // Title
    this.add.text(BASE_WIDTH / 2, HUD_H / 2, '마이펫', {
      fontSize: '52px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);

    // Coin & Diamond (top-right)
    const coins    = this.saveManager.getCoins();
    const diamonds = this.saveManager.getDiamonds();

    this.add.text(BASE_WIDTH - 320, HUD_H / 2, '🪙', { fontSize: '34px' }).setOrigin(0.5, 0.5);
    this.add.text(BASE_WIDTH - 290, HUD_H / 2, coins.toLocaleString(), {
      fontSize: '32px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0, 0.5);

    this.add.text(BASE_WIDTH - 160, HUD_H / 2, '💎', { fontSize: '34px' }).setOrigin(0.5, 0.5);
    this.add.text(BASE_WIDTH - 130, HUD_H / 2, diamonds.toLocaleString(), {
      fontSize: '32px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0, 0.5);
  }

  // ─── Slot List ─────────────────────────────────────────────────────────────

  private buildSlotList(): void {
    const ownedCount  = this.ownedChars.length;
    const emptyCount  = this.getEmptySlotCount(ownedCount);
    const totalSlots  = ownedCount + emptyCount;
    const totalW      = totalSlots * SLOT_SIZE + Math.max(0, totalSlots - 1) * SLOT_GAP;

    this.maxScrollX = Math.max(0, totalW - LIST_VIEW_W);
    this.scrollX    = 0;

    const centerOffset      = this.maxScrollX === 0 ? (LIST_VIEW_W - totalW) / 2 : 0;
    this.slotContainerBaseX = LIST_VIEW_X + centerOffset;

    // Mask
    const maskGfx = this.make.graphics({ x: 0, y: 0 });
    maskGfx.fillRect(LIST_VIEW_X, SLOT_CENTER_Y - SLOT_SIZE / 2 - 10,
                     LIST_VIEW_W, SLOT_SIZE + 20);
    this.listMask = maskGfx.createGeometryMask();

    // Container
    this.slotContainer = this.add.container(this.slotContainerBaseX, SLOT_CENTER_Y);
    this.slotContainer.setMask(this.listMask);

    // 획득한 캐릭터 슬롯
    this.ownedChars.forEach((id, i) => {
      const slotX = i * (SLOT_SIZE + SLOT_GAP) + SLOT_SIZE / 2;
      this.buildOwnedSlot(id, slotX);
    });

    // 빈 슬롯 (물음표)
    for (let e = 0; e < emptyCount; e++) {
      const i     = ownedCount + e;
      const slotX = i * (SLOT_SIZE + SLOT_GAP) + SLOT_SIZE / 2;
      this.buildEmptySlot(slotX);
    }
  }

  private buildOwnedSlot(id: CharacterId, x: number): void {
    const half = SLOT_SIZE / 2;

    // Background graphics (re-drawn on selection change)
    const gfx = this.add.graphics();
    this.slotGfxMap.set(id, gfx);
    this.slotContainer.add(gfx);

    // Character image
    const texKey = getCharacterTextureKey(id, CHARACTER_ASSETS.IDLE_01);
    if (this.textures.exists(texKey)) {
      this.slotContainer.add(
        this.add.image(x, 0, texKey).setDisplaySize(SLOT_SIZE - 20, SLOT_SIZE - 20),
      );
    } else {
      this.slotContainer.add(
        this.add.text(x, 0, CHARACTERS[id].name[0]!, {
          fontSize: '64px', color: '#BBBBBB',
        }).setOrigin(0.5, 0.5),
      );
    }

    // Companion badge (red dot, top-right corner)
    const badge = this.add.text(x + half - 22, -half + 22, '●', {
      fontSize: '36px', color: '#FF4040',
    }).setOrigin(0.5, 0.5).setVisible(false);
    this.slotBadgeMap.set(id, badge);
    this.slotContainer.add(badge);
  }

  private buildEmptySlot(x: number): void {
    const half = SLOT_SIZE / 2;
    const gfx  = this.add.graphics();

    gfx.fillStyle(C.SLOT_EMPTY_BG, 1);
    gfx.lineStyle(3, C.SLOT_EMPTY_BDR, 1);
    gfx.fillRoundedRect(x - half, -half, SLOT_SIZE, SLOT_SIZE, 18);
    gfx.strokeRoundedRect(x - half, -half, SLOT_SIZE, SLOT_SIZE, 18);

    this.slotContainer.add(gfx);
    this.slotContainer.add(
      this.add.text(x, 0, '?', {
        fontSize: '90px', color: '#C8B89A', fontStyle: 'bold',
      }).setOrigin(0.5, 0.5),
    );
  }

  private drawSlotBorder(gfx: Phaser.GameObjects.Graphics, x: number, selected: boolean): void {
    const half = SLOT_SIZE / 2;
    gfx.clear();
    if (selected) {
      gfx.fillStyle(C.SLOT_SEL, 0.35);
      gfx.lineStyle(5, C.SLOT_SEL_BDR, 1);
    } else {
      gfx.fillStyle(C.SLOT_BG, 1);
      gfx.lineStyle(3, C.SLOT_BORDER, 1);
    }
    gfx.fillRoundedRect(x - half, -half, SLOT_SIZE, SLOT_SIZE, 18);
    gfx.strokeRoundedRect(x - half, -half, SLOT_SIZE, SLOT_SIZE, 18);
  }

  private refreshAllSlotBorders(): void {
    this.ownedChars.forEach((id, i) => {
      const gfx = this.slotGfxMap.get(id);
      if (!gfx) return;
      const x = i * (SLOT_SIZE + SLOT_GAP) + SLOT_SIZE / 2;
      this.drawSlotBorder(gfx, x, id === this.selectedPetId);
    });
  }

  private refreshCompanionBadges(): void {
    this.slotBadgeMap.forEach((badge, charId) => {
      badge.setVisible(charId === this.activePetId);
    });
  }

  // ─── Preview Card ──────────────────────────────────────────────────────────

  private buildPreviewCard(): void {
    const g = this.add.graphics();
    g.fillStyle(C.CARD_BG, 1);
    g.fillRoundedRect(CARD_X, CARD_Y, CARD_W, CARD_H, CARD_R);
    g.lineStyle(3, C.CARD_BORDER, 1);
    g.strokeRoundedRect(CARD_X, CARD_Y, CARD_W, CARD_H, CARD_R);

    // Cloud island
    const islandGfx = this.add.graphics();
    islandGfx.fillStyle(C.ISLAND, 0.95);
    islandGfx.fillEllipse(BASE_WIDTH / 2, ISLAND_Y, 440, 90);
    islandGfx.fillStyle(0xF0EEE8, 0.6);
    islandGfx.fillEllipse(BASE_WIDTH / 2, ISLAND_Y + 10, 400, 60);

    // Character image (updated in updatePreview)
    this.previewImage = this.add.image(BASE_WIDTH / 2, CHAR_Y, '');
    this.previewImage.setDisplaySize(CHAR_SIZE, CHAR_SIZE).setVisible(false);

    // Divider
    const divG = this.add.graphics();
    divG.lineStyle(2, C.CARD_BORDER, 0.6);
    divG.lineBetween(CARD_X + 60, NAME_Y - 48, CARD_X + CARD_W - 60, NAME_Y - 48);

    // "웰시코기 · 구름이"
    this.petNameText = this.add.text(BASE_WIDTH / 2, NAME_Y, '', {
      fontSize: '50px', color: '#3D2B1F', fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);

    // Attribute pill
    this.attrPillBg   = this.add.graphics();
    this.attrPillText = this.add.text(BASE_WIDTH / 2, ATTR_PILL_Y, '', {
      fontSize: '34px', color: '#FFFFFF', fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);

    // Description
    this.attrDescText = this.add.text(BASE_WIDTH / 2, ATTR_DESC_Y, '', {
      fontSize: '34px', color: '#886644',
    }).setOrigin(0.5, 0.5);

    // Companion status
    this.companionBadge = this.add.text(BASE_WIDTH / 2, COMPANION_Y, '현재 동행 중 ♥', {
      fontSize: '34px', color: '#FFFFFF', fontStyle: 'bold',
      backgroundColor: '#FF4040',
      padding: { x: 28, y: 10 },
    }).setOrigin(0.5, 0.5).setVisible(false);
  }

  // ─── Action Button ─────────────────────────────────────────────────────────

  private buildActionButton(): void {
    this.btnBg   = this.add.graphics();
    this.btnText = this.add.text(BASE_WIDTH / 2, BTN_Y, '', {
      fontSize: '46px', color: '#3D2B1F', fontStyle: 'bold',
    }).setOrigin(0.5, 0.5);

    this.add.rectangle(BASE_WIDTH / 2, BTN_Y, BTN_W, BTN_H, 0xffffff, 0)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.onActionBtnPress());
  }

  private drawActionButton(state: 'go' | 'active' | 'locked'): void {
    const bx = BASE_WIDTH / 2 - BTN_W / 2;
    const by = BTN_Y - BTN_H / 2;
    this.btnBg.clear();

    if (state === 'go') {
      this.btnBg.fillStyle(C.BTN_GO, 1);
      this.btnBg.lineStyle(4, C.BTN_GO_BDR, 1);
      this.btnText.setText('동행하기').setColor('#3D2B1F');
    } else if (state === 'active') {
      this.btnBg.fillStyle(C.BTN_ON, 1);
      this.btnBg.lineStyle(4, C.BTN_ON_BDR, 1);
      this.btnText.setText('동행 중 ✓').setColor('#FFFFFF');
    } else {
      this.btnBg.fillStyle(C.BTN_LOCKED, 1);
      this.btnBg.lineStyle(4, C.BTN_LOCKED_BDR, 1);
      this.btnText.setText('준비 중').setColor('#888888');
    }
    this.btnBg.fillRoundedRect(bx, by, BTN_W, BTN_H, BTN_R);
    this.btnBg.strokeRoundedRect(bx, by, BTN_W, BTN_H, BTN_R);
  }

  private onActionBtnPress(): void {
    const char = CHARACTERS[this.selectedPetId];
    if (!char.isEnabled) return;
    if (this.selectedPetId === this.activePetId) return;

    this.activePetId = this.selectedPetId;
    this.saveManager.selectCharacter(this.activePetId);
    profileService.setSelectedCharacter(this.activePetId).catch(() => { /* 로컬 저장 완료, DB 실패 무시 */ });
    this.refreshAllSlotBorders();
    this.refreshCompanionBadges();
    this.updatePreview(this.activePetId);
  }

  // ─── Select Pet ────────────────────────────────────────────────────────────

  private selectPet(id: CharacterId): void {
    if (this.selectedPetId === id) return;
    const prev = this.selectedPetId;
    this.selectedPetId = id;

    const prevGfx = this.slotGfxMap.get(prev);
    if (prevGfx) {
      const prevIdx = this.ownedChars.indexOf(prev);
      this.drawSlotBorder(prevGfx, prevIdx * (SLOT_SIZE + SLOT_GAP) + SLOT_SIZE / 2, false);
    }

    const newGfx = this.slotGfxMap.get(id);
    if (newGfx) {
      const newIdx = this.ownedChars.indexOf(id);
      this.drawSlotBorder(newGfx, newIdx * (SLOT_SIZE + SLOT_GAP) + SLOT_SIZE / 2, true);
    }

    this.updatePreview(id);
  }

  // ─── Update Preview ────────────────────────────────────────────────────────

  private updatePreview(id: CharacterId): void {
    const char    = CHARACTERS[id];
    const texKey  = getCharacterTextureKey(id, CHARACTER_ASSETS.IDLE_01);
    const isActive = id === this.activePetId;

    // Character image (setDisplaySize must be re-applied after setTexture)
    if (this.textures.exists(texKey)) {
      this.previewImage.setTexture(texKey).setDisplaySize(CHAR_SIZE, CHAR_SIZE).setVisible(true);
    } else {
      this.previewImage.setVisible(false);
    }

    // Name
    this.petNameText.setText(`${char.name} · ${char.petName}`);

    // Attribute pill (auto-width)
    const pillPadX = 40;
    const pillH    = 62;
    this.attrPillText.setText(char.attribute);
    const pillW = this.attrPillText.width + pillPadX * 2;
    const px    = BASE_WIDTH / 2 - pillW / 2;
    const py    = ATTR_PILL_Y - pillH / 2;
    this.attrPillBg.clear();
    this.attrPillBg.fillStyle(C.ATTR_PILL, 1);
    this.attrPillBg.fillRoundedRect(px, py, pillW, pillH, pillH / 2);

    // Description
    this.attrDescText.setText(char.attributeDesc);

    // Companion status
    this.companionBadge.setVisible(isActive);

    // Button state
    if (!char.isEnabled) {
      this.drawActionButton('locked');
    } else if (isActive) {
      this.drawActionButton('active');
    } else {
      this.drawActionButton('go');
    }
  }

  // ─── Input (scroll + tap) ──────────────────────────────────────────────────

  private registerInput(): void {
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup',   this.onPointerUp,   this);
  }

  private onPointerDown = (ptr: Phaser.Input.Pointer): void => {
    const slotTop    = SLOT_CENTER_Y - SLOT_SIZE / 2 - 10;
    const slotBottom = SLOT_CENTER_Y + SLOT_SIZE / 2 + 10;
    if (ptr.y < slotTop || ptr.y > slotBottom) return;
    if (ptr.x < LIST_VIEW_X || ptr.x > LIST_VIEW_X + LIST_VIEW_W) return;

    this.isDragging       = true;
    this.dragMoved        = false;
    this.dragStartX       = ptr.x;
    this.dragStartScrollX = this.scrollX;
  };

  private onPointerMove = (ptr: Phaser.Input.Pointer): void => {
    if (!this.isDragging) return;
    const dx = this.dragStartX - ptr.x;
    if (Math.abs(dx) > DRAG_THRESHOLD) this.dragMoved = true;
    if (!this.dragMoved) return;

    this.scrollX = Phaser.Math.Clamp(this.dragStartScrollX + dx, 0, this.maxScrollX);
    this.slotContainer.x = this.slotContainerBaseX - this.scrollX;
  };

  private onPointerUp = (ptr: Phaser.Input.Pointer): void => {
    if (!this.isDragging) return;

    if (!this.dragMoved) {
      // 탭: 획득한 캐릭터 슬롯 범위 내일 때만 선택
      const localX   = ptr.x - this.slotContainer.x;
      const stepW    = SLOT_SIZE + SLOT_GAP;
      const slotIdx  = Math.floor(localX / stepW);
      const leftEdge = slotIdx * stepW;
      if (
        slotIdx >= 0 &&
        slotIdx < this.ownedChars.length &&   // 빈 슬롯 범위는 무시
        localX >= leftEdge &&
        localX <= leftEdge + SLOT_SIZE
      ) {
        this.selectPet(this.ownedChars[slotIdx]!);
      }
    }

    this.isDragging = false;
    this.dragMoved  = false;
  };
}
