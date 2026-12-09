import Phaser from 'phaser';
import { BASE_WIDTH, BASE_HEIGHT } from '@config/baseDimensions';
import { DEPTH } from '@config/constants';
import { JumpPatternType } from '@game-types/game';

const SELECTABLE_PATTERNS: JumpPatternType[] = [
  JumpPatternType.PATTERN_1,
  JumpPatternType.PATTERN_2,
  JumpPatternType.PATTERN_3,
];

const PATTERN_NAMES: Record<string, string> = {
  [JumpPatternType.PATTERN_1]: '패턴 1  포물선',
  [JumpPatternType.PATTERN_2]: '패턴 2  드래그',
  [JumpPatternType.PATTERN_3]: '패턴 3  타이밍',
};

export interface CheatSettings {
  pattern: JumpPatternType;
  startWithShield: boolean;
  startWithMagnet: boolean;
  showGuideLines: boolean;
  landingShake: boolean;
  bossMode: boolean;
}

const CX = BASE_WIDTH / 2;
const CY = BASE_HEIGHT / 2;
const PANEL_W = 780;
const PANEL_H = 1350;

export class CheatPopup {
  private objs: Phaser.GameObjects.GameObject[] = [];
  private destroyed = false;

  private pattern: JumpPatternType;
  private shield: boolean;
  private magnet: boolean;
  private guideLines: boolean;

  private patternLbl!: Phaser.GameObjects.Text;
  private shieldBtn!: Phaser.GameObjects.Text;
  private magnetBtn!: Phaser.GameObjects.Text;
  private guideLinesBtn!: Phaser.GameObjects.Text;
  private landingShake: boolean;
  private landingShakeBtn!: Phaser.GameObjects.Text;
  private bossMode: boolean;
  private bossModeBtn!: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    initial: CheatSettings,
    onClose: (s: CheatSettings) => void,
    onResetMissions: () => void,
    onAddRevivalItem: () => void,
    onResetAttendance: () => void,
    onResetMyPet: () => void,
  ) {
    this.pattern = initial.pattern;
    this.shield = initial.startWithShield;
    this.magnet = initial.startWithMagnet;
    this.guideLines = initial.showGuideLines;
    this.landingShake = initial.landingShake;
    this.bossMode = initial.bossMode;

    // PT = 패널 상단 기준점. 모든 Y 위치는 PT + offset 으로 계산.
    const PT = CY - PANEL_H / 2;

    // ── dim overlay ──────────────────────────────────────────
    this.reg(
      scene.add.rectangle(0, 0, BASE_WIDTH, BASE_HEIGHT, 0x000020, 0.65)
        .setOrigin(0).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );

    // ── 패널 ─────────────────────────────────────────────────
    this.reg(
      scene.add.rectangle(CX, CY, PANEL_W, PANEL_H, 0x0d1b33, 0.97)
        .setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
        .setStrokeStyle(4, 0x4488cc),
    );

    // ── 제목 ─────────────────────────────────────────────────
    this.reg(
      scene.add.text(CX, PT + 55, '테스트 설정', {
        fontSize: '48px', fontStyle: 'bold',
        color: '#ffee44', stroke: '#443300', strokeThickness: 4,
      }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );

    // ── 패턴 선택 ────────────────────────────────────────────
    this.reg(
      scene.add.text(CX, PT + 118, '조작 방식', {
        fontSize: '32px', color: '#99aaee',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );

    this.reg(
      scene.add.text(CX - 300, PT + 185, '◀', {
        fontSize: '50px', color: '#ffffff',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.cyclePattern(-1))
        .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.7); })
        .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); }),
    );

    this.patternLbl = scene.add.text(CX, PT + 185, '', {
      fontSize: '38px', fontStyle: 'bold', color: '#ffffff',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP);
    this.reg(this.patternLbl);
    this.updatePatternLabel();

    this.reg(
      scene.add.text(CX + 300, PT + 185, '▶', {
        fontSize: '50px', color: '#ffffff',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.cyclePattern(1))
        .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.7); })
        .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); }),
    );

    // ── 구분선 1 ─────────────────────────────────────────────
    const divG = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.POPUP);
    divG.lineStyle(1, 0x334466, 0.7);
    divG.beginPath();
    divG.moveTo(CX - PANEL_W / 2 + 40, PT + 240);
    divG.lineTo(CX + PANEL_W / 2 - 40, PT + 240);
    divG.strokePath();
    this.reg(divG);

    // ── 방어막 토글 ──────────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 293, '방어막 시작', {
        fontSize: '36px', color: '#ccddff',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    this.shieldBtn = this.makeToggleBtn(scene, CX + 110, PT + 293, this.shield, () => {
      this.shield = !this.shield;
      this.refreshToggle(this.shieldBtn, this.shield);
    });

    // ── 자석 토글 ────────────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 365, '자석 시작', {
        fontSize: '36px', color: '#ccddff',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    this.magnetBtn = this.makeToggleBtn(scene, CX + 110, PT + 365, this.magnet, () => {
      this.magnet = !this.magnet;
      this.refreshToggle(this.magnetBtn, this.magnet);
    });

    // ── UI 가이드선 토글 ─────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 437, 'UI 가이드선 표시', {
        fontSize: '36px', color: '#ccddff',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    this.guideLinesBtn = this.makeToggleBtn(scene, CX + 110, PT + 437, this.guideLines, () => {
      this.guideLines = !this.guideLines;
      this.refreshToggle(this.guideLinesBtn, this.guideLines);
    });

    // ── 착지 화면 흔들림 토글 ────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 509, '착지 화면 흔들림', {
        fontSize: '36px', color: '#ccddff',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    this.landingShakeBtn = this.makeToggleBtn(scene, CX + 110, PT + 509, this.landingShake, () => {
      this.landingShake = !this.landingShake;
      this.refreshToggle(this.landingShakeBtn, this.landingShake);
    });

    // ── 보스 모드 토글 ───────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 581, '보스 모드', {
        fontSize: '36px', color: '#ffbbbb',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    this.bossModeBtn = this.makeToggleBtn(scene, CX + 110, PT + 581, this.bossMode, () => {
      this.bossMode = !this.bossMode;
      this.refreshToggle(this.bossModeBtn, this.bossMode);
    });

    // ── 구분선 2 ─────────────────────────────────────────────
    const divG2 = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.POPUP);
    divG2.lineStyle(1, 0x334466, 0.7);
    divG2.beginPath();
    divG2.moveTo(CX - PANEL_W / 2 + 40, PT + 638);
    divG2.lineTo(CX + PANEL_W / 2 - 40, PT + 638);
    divG2.strokePath();
    this.reg(divG2);

    // ── 미션 초기화 ──────────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 692, '미션 초기화', {
        fontSize: '36px', color: '#ffccaa',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    const resetBtn = scene.add.text(CX + 110, PT + 692, '초기화', {
      fontSize: '36px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#883311', padding: { x: 20, y: 9 },
      fixedWidth: 130, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.85); })
      .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); })
      .on('pointerdown', () => {
        onResetMissions();
        resetBtn.setText('완료!');
        scene.time.delayedCall(1200, () => {
          if (!this.destroyed) resetBtn.setText('초기화');
        });
      });
    this.reg(resetBtn);

    // ── 부활 아이템 지급 ─────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 764, '부활 아이템', {
        fontSize: '36px', color: '#ddbbff',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    const revivalBtn = scene.add.text(CX + 110, PT + 764, '지급 (+1)', {
      fontSize: '36px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#553388', padding: { x: 20, y: 9 },
      fixedWidth: 165, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.85); })
      .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); })
      .on('pointerdown', () => {
        onAddRevivalItem();
        revivalBtn.setText('완료!');
        scene.time.delayedCall(1200, () => {
          if (!this.destroyed) revivalBtn.setText('지급 (+1)');
        });
      });
    this.reg(revivalBtn);

    // ── 출석 초기화 ──────────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 836, '출석 초기화', {
        fontSize: '36px', color: '#aaddcc',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    const attendanceResetBtn = scene.add.text(CX + 110, PT + 836, '초기화', {
      fontSize: '36px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#226644', padding: { x: 20, y: 9 },
      fixedWidth: 130, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.85); })
      .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); })
      .on('pointerdown', () => {
        onResetAttendance();
        attendanceResetBtn.setText('완료!');
        scene.time.delayedCall(1200, () => {
          if (!this.destroyed) attendanceResetBtn.setText('초기화');
        });
      });
    this.reg(attendanceResetBtn);

    // ── 마이펫 초기화 ─────────────────────────────────────────
    this.reg(
      scene.add.text(CX - 80, PT + 908, '마이펫 초기화', {
        fontSize: '36px', color: '#ffaacc',
      }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(DEPTH.POPUP),
    );
    const myPetResetBtn = scene.add.text(CX + 110, PT + 908, '초기화', {
      fontSize: '36px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: '#883344', padding: { x: 20, y: 9 },
      fixedWidth: 130, align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.85); })
      .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); })
      .on('pointerdown', () => {
        onResetMyPet();
        myPetResetBtn.setText('완료!');
        scene.time.delayedCall(1200, () => {
          if (!this.destroyed) myPetResetBtn.setText('초기화');
        });
      });
    this.reg(myPetResetBtn);

    // ── 닫기 버튼 ────────────────────────────────────────────
    this.reg(
      scene.add.text(CX, PT + 1008, '닫기', {
        fontSize: '44px', fontStyle: 'bold', color: '#ffffff',
        backgroundColor: '#2a5a80', padding: { x: 64, y: 16 },
      }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.85); })
        .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); })
        .on('pointerdown', () => {
          if (this.destroyed) return;
          onClose({
            pattern: this.pattern,
            startWithShield: this.shield,
            startWithMagnet: this.magnet,
            showGuideLines: this.guideLines,
            landingShake: this.landingShake,
            bossMode: this.bossMode,
          });
          this.destroy();
        }),
    );
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const o of this.objs) o.destroy();
    this.objs = [];
  }

  // ─── private ────────────────────────────────────────────────

  private reg(obj: Phaser.GameObjects.GameObject): Phaser.GameObjects.GameObject {
    this.objs.push(obj);
    return obj;
  }

  private makeToggleBtn(
    scene: Phaser.Scene,
    x: number,
    y: number,
    initialOn: boolean,
    onClick: () => void,
  ): Phaser.GameObjects.Text {
    const btn = scene.add.text(x, y, initialOn ? 'ON' : 'OFF', {
      fontSize: '36px', fontStyle: 'bold', color: '#ffffff',
      backgroundColor: initialOn ? '#1a7a38' : '#7a2222',
      padding: { x: 20, y: 9 },
      fixedWidth: 125,
      align: 'center',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.POPUP)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.85); })
      .on('pointerout',  function (this: Phaser.GameObjects.Text) { this.setAlpha(1); })
      .on('pointerdown', onClick);
    this.reg(btn);
    return btn;
  }

  private refreshToggle(btn: Phaser.GameObjects.Text, on: boolean): void {
    btn.setText(on ? 'ON' : 'OFF');
    btn.setStyle({ backgroundColor: on ? '#1a7a38' : '#7a2222' });
  }

  private cyclePattern(dir: 1 | -1): void {
    const idx = SELECTABLE_PATTERNS.indexOf(this.pattern);
    const next = (idx + dir + SELECTABLE_PATTERNS.length) % SELECTABLE_PATTERNS.length;
    this.pattern = SELECTABLE_PATTERNS[next]!;
    this.updatePatternLabel();
  }

  private updatePatternLabel(): void {
    this.patternLbl.setText(PATTERN_NAMES[this.pattern] ?? '');
  }
}
