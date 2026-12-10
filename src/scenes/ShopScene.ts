import Phaser from 'phaser';
import { SCENE_KEYS } from '@config/constants';
import { BASE_WIDTH, BASE_HEIGHT } from '@config/gameConfig';
import { SaveManager } from '@managers/SaveManager';

// ─── 색상 팔레트 ───────────────────────────────────────────────
const C = {
  BG:           0x1a1a2e,
  PANEL:        0x16213e,
  CARD:         0x0f3460,
  CARD_OWNED:   0x1a4a2a,
  CARD_COIN_PKG:0x1e1800,   // 코인 패키지 카드
  CARD_MISC:    0x1e1028,   // 광고제거·스타터 카드
  ACCENT:       0x4fc3f7,
  GOLD:         0xffd700,
  GREEN:        0x4caf50,
  PURPLE:       0xab47bc,
  WHITE:        0xffffff,
  TAB_ACTIVE:   0x4fc3f7,
} as const;

// ─── 레이아웃 상수 ─────────────────────────────────────────────
const HEADER_H  = 200;
const TABBAR_H  = 110;
const CONTENT_Y = HEADER_H + TABBAR_H;
const CARD_W    = 470;
const CARD_H    = 230;
const CARD_GAP_X = 30;
const CARD_GAP_Y = 24;
const CARD_PAD_X = 55;

// ─── 탭 정의 ──────────────────────────────────────────────────
type TabKey = 'skin' | 'passive' | 'booster' | 'currency';

interface TabDef { key: TabKey; label: string }
const TABS: TabDef[] = [
  { key: 'skin',     label: '스킨'    },
  { key: 'passive',  label: '패시브'  },
  { key: 'booster',  label: '부스터'  },
  { key: 'currency', label: '재화'    },
];

// ─── 아이템 타입 ───────────────────────────────────────────────
type CurrencyType = 'free' | 'coin' | 'iap';
type CardCategory = 'default' | 'coin_pkg' | 'frag_pkg' | 'misc';

interface ShopItem {
  id: string;
  name: string;
  desc: string;
  icon: string;
  price: number | string;
  currency: CurrencyType;
  category?: CardCategory;
}

// ─── 아이템 데이터 ─────────────────────────────────────────────

const SKIN_ITEMS: ShopItem[] = [
  { id: 'dog_default',   name: '갈색 강아지',      desc: '기본 캐릭터',              icon: '🐶', price: 0,       currency: 'free' },
  { id: 'golden',        name: '골든 리트리버',     desc: '황금빛 털을 가진 친구',    icon: '🐕', price: 500,     currency: 'coin' },
  { id: 'dalmatian',     name: '달마시안',          desc: '점박이 패션 리더',         icon: '🐾', price: 800,     currency: 'coin' },
  { id: 'border_collie', name: '흑백 보더콜리',     desc: '영리한 눈빛',              icon: '🐩', price: 800,     currency: 'coin' },
  { id: 'corgi',         name: '웰시코기',          desc: '짧은 다리의 귀요미',       icon: '🦮', price: 1200,    currency: 'coin' },
  { id: 'cat',           name: '고양이',            desc: '어쩌다 구름에 오른 고양이', icon: '🐱', price: 1500,   currency: 'coin' },
  { id: 'space_dog',     name: '우주복 강아지',     desc: '별을 향해 출발!',          icon: '🚀', price: '$1.99', currency: 'iap'  },
  { id: 'angel_dog',     name: '천사 강아지',       desc: '하늘에서 내려온 강아지',   icon: '👼', price: '$1.99', currency: 'iap'  },
  { id: 'wizard_dog',    name: '마법사 강아지',     desc: '마법으로 구름을 타다',     icon: '🧙', price: '$2.99', currency: 'iap'  },
];

const PASSIVE_ITEMS: ShopItem[] = [
  { id: 'shield',       name: '🫧 방어막',    desc: '번개 충돌 1회 무효 · 비눗방울 비주얼', icon: '🫧', price: 0,    currency: 'free' },
  { id: 'double_jump',  name: '🦅 더블 점프', desc: '공중에서 1회 추가 점프 가능',            icon: '🦅', price: 800,  currency: 'coin' },
  { id: 'cloud_summon', name: '💫 구름 소환', desc: '쿨타임마다 발 아래 임시 구름 소환',      icon: '💫', price: 1200, currency: 'coin' },
];

const BOOSTER_ITEMS: ShopItem[] = [
  { id: 'boost_shield',   name: '⚡ 초기 부스터',    desc: '시작 시 방어막 1개 추가',       icon: '⚡',  price: 30, currency: 'coin' },
  { id: 'boost_guard',    name: '🛡️ 장애물 방패',    desc: '첫 장애물 피해 자동 무효 1회',  icon: '🛡️', price: 40, currency: 'coin' },
  { id: 'boost_score2x',  name: '🌟 점수 2배',        desc: '1게임 점수 ×2 (최고점 제외)',   icon: '🌟',  price: 50, currency: 'coin' },
  { id: 'boost_magnet',   name: '🧲 자석 효과',       desc: '착지 판정 범위 일시 확대',      icon: '🧲',  price: 40, currency: 'coin' },
  { id: 'boost_slow',     name: '⏱️ 타임 슬로우',     desc: '3초간 게임 절반 속도',          icon: '⏱️', price: 60, currency: 'coin' },
  { id: 'boost_freeze',   name: '🧊 구름 동결',       desc: '4초간 모든 구름 정지',          icon: '🧊',  price: 50, currency: 'coin' },
  { id: 'boost_trumpet',  name: '🎺 새떼 퇴치 나팔',  desc: '현재 새떼 소멸 + 스폰 억제',    icon: '🎺',  price: 45, currency: 'coin' },
];

const CURRENCY_ITEMS: ShopItem[] = [
  // 🪙 코인 패키지 (IAP)
  { id: 'coin_s', name: '코인 소',   desc: '🪙 300개',                  icon: '🪙', price: '$0.99', currency: 'iap', category: 'coin_pkg' },
  { id: 'coin_m', name: '코인 중',   desc: '🪙 800개 (+60 보너스)',     icon: '🪙', price: '$1.99', currency: 'iap', category: 'coin_pkg' },
  { id: 'coin_l', name: '코인 대',   desc: '🪙 2,000개 (+300 보너스)', icon: '🪙', price: '$4.99', currency: 'iap', category: 'coin_pkg' },
  // 🧩 조각 패키지 (IAP)
  { id: 'frag_s', name: '조각 소',   desc: '🧩 30개',                        icon: '🧩', price: '$0.99', currency: 'iap', category: 'frag_pkg' },
  { id: 'frag_m', name: '조각 중',   desc: '🧩 90개 (+10 보너스)',           icon: '🧩', price: '$1.99', currency: 'iap', category: 'frag_pkg' },
  { id: 'frag_l', name: '조각 대',   desc: '🧩 230개 (+30 보너스)',          icon: '🧩', price: '$4.99', currency: 'iap', category: 'frag_pkg' },
  // 기타 IAP
  { id: 'no_ads',  name: '광고 제거',   desc: '영구 광고 없음',                               icon: '🚫', price: '$2.99', currency: 'iap', category: 'misc' },
  { id: 'starter', name: '🔥 스타터 팩', desc: '우주복 강아지 + 🪙200 + 광고 제거 (신규 1회)', icon: '🎁', price: '$2.99', currency: 'iap', category: 'misc' },
];

const TAB_ITEMS: Record<TabKey, ShopItem[]> = {
  skin:     SKIN_ITEMS,
  passive:  PASSIVE_ITEMS,
  booster:  BOOSTER_ITEMS,
  currency: CURRENCY_ITEMS,
};

// ─── ShopScene ─────────────────────────────────────────────────

interface ShopSceneData {
  from?: string;
  tab?: TabKey;
}

export class ShopScene extends Phaser.Scene {
  private saveManager!: SaveManager;
  private fromScene: string = SCENE_KEYS.TITLE;

  private activeTab: TabKey = 'skin';
  private tabBgs: Partial<Record<TabKey, Phaser.GameObjects.Graphics>> = {};
  private tabLabels: Partial<Record<TabKey, Phaser.GameObjects.Text>> = {};
  private contentContainer!: Phaser.GameObjects.Container;

  private coinText!: Phaser.GameObjects.Text;
  private fragmentsText!: Phaser.GameObjects.Text;

  // ─── 스크롤 상태 ──────────────────────────────────────────────
  private scrollY: number = 0;
  private maxScrollY: number = 0;
  private dragStartY: number = 0;
  private dragStartScroll: number = 0;
  private isDragging: boolean = false;
  private dragMoved: boolean = false;
  private contentMask!: Phaser.Display.Masks.GeometryMask;

  constructor() {
    super({ key: SCENE_KEYS.SHOP });
  }

  init(data: ShopSceneData): void {
    this.fromScene = data?.from ?? SCENE_KEYS.TITLE;
    if (data?.tab) this.activeTab = data.tab;
  }

  create(): void {
    this.saveManager = new SaveManager();
    this.drawBg();
    this.drawHeader();
    this.drawTabBar();
    this.contentContainer = this.add.container(0, CONTENT_Y);

    // 콘텐츠 영역 마스크 (CONTENT_Y ~ BASE_HEIGHT 만 보이도록)
    const maskShape = this.make.graphics({ x: 0, y: 0 });
    maskShape.fillRect(0, CONTENT_Y, BASE_WIDTH, BASE_HEIGHT - CONTENT_Y);
    this.contentMask = maskShape.createGeometryMask();
    this.contentContainer.setMask(this.contentMask);

    this.registerScrollInput();
    this.renderTab(this.activeTab);
  }

  shutdown(): void {
    this.input.off('pointerdown', this.onPointerDown, this);
    this.input.off('pointermove', this.onPointerMove, this);
    this.input.off('pointerup',   this.onPointerUp,   this);
    this.contentMask?.destroy();
    this.contentContainer?.destroy();
  }

  // ─── 배경 ────────────────────────────────────────────────────

  private drawBg(): void {
    const g = this.add.graphics();
    g.fillGradientStyle(0x0d0d1a, 0x0d0d1a, 0x1a1a3e, 0x1a1a3e, 1);
    g.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
  }

  // ─── 헤더 ────────────────────────────────────────────────────

  private drawHeader(): void {
    const g = this.add.graphics();
    g.fillStyle(C.PANEL, 1);
    g.fillRect(0, 0, BASE_WIDTH, HEADER_H);
    g.lineStyle(2, C.ACCENT, 0.4);
    g.lineBetween(0, HEADER_H, BASE_WIDTH, HEADER_H);

    this.add.text(BASE_WIDTH / 2, HEADER_H / 2, '상점', {
      fontSize: '72px',
      fontStyle: 'bold',
      color: '#4fc3f7',
    }).setOrigin(0.5);

    this.drawCurrencyBadges();
    this.makeCloseButton();
  }

  /**
   * 헤더 우측: [🧩 n] [🪙 n] 두 재화 뱃지를 나란히 표시
   */
  private drawCurrencyBadges(): void {
    const badgeH     = 72;
    const badgeW     = 230;
    const fragBadgeW = 200;
    const gap        = 14;
    const rightPad   = 24;
    const midY       = HEADER_H / 2;

    // ── 코인 뱃지 (맨 오른쪽) ──
    const coinX = BASE_WIDTH - rightPad - badgeW;
    const coinBg = this.add.graphics();
    coinBg.fillStyle(0x1e1800, 0.95);
    coinBg.fillRoundedRect(coinX, midY - badgeH / 2, badgeW, badgeH, 36);
    coinBg.lineStyle(2, C.GOLD, 0.9);
    coinBg.strokeRoundedRect(coinX, midY - badgeH / 2, badgeW, badgeH, 36);

    this.add.text(coinX + 18, midY, '🪙', { fontSize: '46px' }).setOrigin(0, 0.5);
    this.coinText = this.add.text(coinX + 72, midY, this.saveManager.getCoins().toLocaleString(), {
      fontSize: '40px',
      fontStyle: 'bold',
      color: '#ffd700',
    }).setOrigin(0, 0.5);

    // ── 조각 뱃지 (코인 왼쪽) ──
    const fragX = coinX - gap - fragBadgeW;
    const fragBg = this.add.graphics();
    fragBg.fillStyle(0x1a0a2e, 0.95);
    fragBg.fillRoundedRect(fragX, midY - badgeH / 2, fragBadgeW, badgeH, 36);
    fragBg.lineStyle(2, C.PURPLE, 0.9);
    fragBg.strokeRoundedRect(fragX, midY - badgeH / 2, fragBadgeW, badgeH, 36);

    this.add.text(fragX + 16, midY, '🧩', { fontSize: '46px' }).setOrigin(0, 0.5);
    this.fragmentsText = this.add.text(fragX + 70, midY, this.saveManager.getFragments().toLocaleString(), {
      fontSize: '40px',
      fontStyle: 'bold',
      color: '#ce93d8',
    }).setOrigin(0, 0.5);
  }

  private makeCloseButton(): void {
    const size = 90;
    const x = 70;
    const y = HEADER_H / 2;

    const hitArea = this.add.rectangle(x, y, size, size, 0x000000, 0)
      .setInteractive({ useHandCursor: true });

    const g = this.add.graphics();
    const draw = (alpha: number) => {
      g.clear();
      g.fillStyle(0x334466, alpha);
      g.fillCircle(x, y, size / 2);
      g.lineStyle(5, C.ACCENT, 1);
      const d = 18;
      g.lineBetween(x - d, y - d, x + d, y + d);
      g.lineBetween(x + d, y - d, x - d, y + d);
    };
    draw(0.7);

    hitArea.on('pointerover', () => draw(1));
    hitArea.on('pointerout',  () => draw(0.7));
    hitArea.on('pointerdown', () => this.closeShop());
  }

  private closeShop(): void {
    this.scene.stop();
    this.scene.resume(this.fromScene);
  }

  // ─── 스크롤 ───────────────────────────────────────────────────

  private registerScrollInput(): void {
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup',   this.onPointerUp,   this);
  }

  private onPointerDown(p: Phaser.Input.Pointer): void {
    if (p.y < CONTENT_Y) return;
    this.isDragging    = true;
    this.dragMoved     = false;
    this.dragStartY    = p.y;
    this.dragStartScroll = this.scrollY;
  }

  private onPointerMove(p: Phaser.Input.Pointer): void {
    if (!this.isDragging || !p.isDown) return;
    const delta = p.y - this.dragStartY;
    if (!this.dragMoved && Math.abs(delta) >= 10) {
      this.dragMoved = true;
    }
    if (this.dragMoved) {
      this.setScroll(this.dragStartScroll - delta);
    }
  }

  private onPointerUp(): void {
    this.isDragging = false;
    this.dragMoved  = false;
  }

  private setScroll(y: number): void {
    this.scrollY = Phaser.Math.Clamp(y, 0, this.maxScrollY);
    this.contentContainer.y = CONTENT_Y - this.scrollY;
  }

  private updateScrollBounds(contentH: number): void {
    const visibleH = BASE_HEIGHT - CONTENT_Y;
    this.maxScrollY = Math.max(0, contentH - visibleH + 40);
    this.setScroll(0);
  }

  // ─── 탭 바 ────────────────────────────────────────────────────

  private drawTabBar(): void {
    const tabW = BASE_WIDTH / TABS.length;
    const barBg = this.add.graphics();
    barBg.fillStyle(C.PANEL, 1);
    barBg.fillRect(0, HEADER_H, BASE_WIDTH, TABBAR_H);

    TABS.forEach((tab, i) => {
      const x = i * tabW;
      const bg = this.add.graphics();
      this.tabBgs[tab.key] = bg;

      const label = this.add.text(x + tabW / 2, HEADER_H + TABBAR_H / 2, tab.label, {
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#aaaacc',
      }).setOrigin(0.5);
      this.tabLabels[tab.key] = label;

      this.add.rectangle(x + tabW / 2, HEADER_H + TABBAR_H / 2, tabW, TABBAR_H, 0, 0)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.switchTab(tab.key));
    });

    this.updateTabHighlight();
  }

  private switchTab(key: TabKey): void {
    if (this.activeTab === key) return;
    this.activeTab = key;
    this.updateTabHighlight();
    this.contentContainer.removeAll(true);
    this.renderTab(key);
  }

  private updateTabHighlight(): void {
    const tabW = BASE_WIDTH / TABS.length;
    TABS.forEach((tab, i) => {
      const isActive = tab.key === this.activeTab;
      const bg = this.tabBgs[tab.key];
      const label = this.tabLabels[tab.key];
      if (!bg || !label) return;

      bg.clear();
      if (isActive) {
        bg.fillStyle(C.TAB_ACTIVE, 0.18);
        bg.fillRect(i * tabW, HEADER_H, tabW, TABBAR_H);
        bg.lineStyle(3, C.ACCENT, 1);
        bg.lineBetween(i * tabW + 8, HEADER_H + TABBAR_H - 3, (i + 1) * tabW - 8, HEADER_H + TABBAR_H - 3);
        label.setColor('#4fc3f7');
      } else {
        label.setColor('#aaaacc');
      }
    });
  }

  // ─── 탭 콘텐츠 ────────────────────────────────────────────────

  private renderTab(key: TabKey): void {
    if (key === 'currency') {
      const h = this.renderCurrencyTab();
      this.updateScrollBounds(h);
      return;
    }

    const items = TAB_ITEMS[key];
    const ownedSkins  = this.saveManager.getOwnedSkins();
    const equippedSkin = this.saveManager.getEquippedSkin();

    items.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = CARD_PAD_X + col * (CARD_W + CARD_GAP_X);
      const y = CARD_GAP_Y + row * (CARD_H + CARD_GAP_Y);

      let status: 'equipped' | 'owned' | 'locked';
      if (key === 'skin') {
        if (item.id === equippedSkin)          status = 'equipped';
        else if (ownedSkins.includes(item.id)) status = 'owned';
        else                                    status = 'locked';
      } else {
        status = item.currency === 'free' ? 'owned' : 'locked';
      }

      this.makeCard(x, y, item, status, key);
    });

    const rows = Math.ceil(items.length / 2);
    const contentH = CARD_GAP_Y + rows * (CARD_H + CARD_GAP_Y);
    this.updateScrollBounds(contentH);
  }

  // ─── 재화 탭 전용 렌더 ─────────────────────────────────────────

  private renderCurrencyTab(): number {
    const sections: { label: string; color: number; items: ShopItem[] }[] = [
      {
        label: '🪙 코인 패키지',
        color: C.GOLD,
        items: CURRENCY_ITEMS.filter(i => i.category === 'coin_pkg'),
      },
      {
        label: '🧩 조각 패키지',
        color: C.PURPLE,
        items: CURRENCY_ITEMS.filter(i => i.category === 'frag_pkg'),
      },
      {
        label: '🎁 기타',
        color: C.PURPLE,
        items: CURRENCY_ITEMS.filter(i => i.category === 'misc'),
      },
    ];

    let curY = CARD_GAP_Y;

    sections.forEach(section => {
      if (section.items.length === 0) return;

      // 섹션 헤더
      const headerG = this.add.graphics();
      headerG.fillStyle(0x000000, 0.3);
      headerG.fillRoundedRect(CARD_PAD_X, curY, BASE_WIDTH - CARD_PAD_X * 2, 60, 8);
      headerG.lineStyle(2, section.color, 0.5);
      headerG.strokeRoundedRect(CARD_PAD_X, curY, BASE_WIDTH - CARD_PAD_X * 2, 60, 8);
      this.contentContainer.add(headerG);

      this.contentContainer.add(
        this.add.text(CARD_PAD_X + 24, curY + 30, section.label, {
          fontSize: '32px',
          fontStyle: 'bold',
          color: Phaser.Display.Color.IntegerToColor(section.color).rgba,
        }).setOrigin(0, 0.5),
      );
      curY += 60 + 16;

      // 카드 그리드 (2열)
      section.items.forEach((item, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = CARD_PAD_X + col * (CARD_W + CARD_GAP_X);
        const y = curY + row * (CARD_H + CARD_GAP_Y);
        this.makeCard(x, y, item, 'locked', 'currency');
      });

      const rows = Math.ceil(section.items.length / 2);
      curY += rows * (CARD_H + CARD_GAP_Y) + 24;
    });

    return curY;
  }

  // ─── 카드 ─────────────────────────────────────────────────────

  private makeCard(
    x: number, y: number,
    item: ShopItem,
    status: 'equipped' | 'owned' | 'locked',
    tab: TabKey,
  ): void {
    const bgColor = this.cardBgColor(item, status);
    const borderColor = this.cardBorderColor(item, status);

    const g = this.add.graphics();
    g.fillStyle(bgColor, 1);
    g.fillRoundedRect(x, y, CARD_W, CARD_H, 16);
    g.lineStyle(2, borderColor, 1);
    g.strokeRoundedRect(x, y, CARD_W, CARD_H, 16);
    this.contentContainer.add(g);

    // 아이콘
    this.contentContainer.add(
      this.add.text(x + 66, y + CARD_H / 2 - 14, item.icon, { fontSize: '72px' }).setOrigin(0.5),
    );

    // 이름
    this.contentContainer.add(
      this.add.text(x + 122, y + 38, item.name, {
        fontSize: '32px', fontStyle: 'bold', color: '#ffffff',
        wordWrap: { width: CARD_W - 134 },
      }).setOrigin(0, 0.5),
    );

    // 설명
    this.contentContainer.add(
      this.add.text(x + 122, y + 94, item.desc, {
        fontSize: '26px', color: '#aaaacc',
        wordWrap: { width: CARD_W - 134 },
      }).setOrigin(0, 0.5),
    );

    this.makeCardBadge(x, y, item, status, tab);
  }

  private cardBgColor(item: ShopItem, status: 'equipped' | 'owned' | 'locked'): number {
    if (status === 'equipped' || status === 'owned') return C.CARD_OWNED;
    switch (item.category) {
      case 'coin_pkg':    return C.CARD_COIN_PKG;
      case 'frag_pkg':    return 0x1a0a2e;
      case 'misc':        return C.CARD_MISC;
      default:
        if (item.currency === 'iap') return 0x1e0a2e;
        return C.CARD;
    }
  }

  private cardBorderColor(item: ShopItem, status: 'equipped' | 'owned' | 'locked'): number {
    if (status === 'equipped') return C.ACCENT;
    switch (item.category) {
      case 'coin_pkg':    return C.GOLD;
      case 'frag_pkg':    return C.PURPLE;
      case 'misc':        return C.PURPLE;
      default:
        if (item.currency === 'iap') return C.PURPLE;
        return 0x334466;
    }
  }

  // ─── 카드 뱃지 ────────────────────────────────────────────────

  private makeCardBadge(
    x: number, y: number,
    item: ShopItem,
    status: 'equipped' | 'owned' | 'locked',
    tab: TabKey,
  ): void {
    const bY = y + CARD_H - 56;
    const bX = x + 120;
    const bW = CARD_W - 132;

    if (status === 'equipped') {
      this.makeBadge(bX, bY, bW, '장착 중', C.ACCENT, '#0d0d1a');
      return;
    }

    if (status === 'owned') {
      if (tab === 'skin') {
        this.makeBadgeBtn(bX, bY, bW, '장착하기', C.GREEN, '#ffffff', () => {
          this.saveManager.equipSkin(item.id);
          this.contentContainer.removeAll(true);
          this.renderTab(tab);
        });
      } else {
        this.makeBadge(bX, bY, bW, '보유 중', C.GREEN, '#ffffff');
      }
      return;
    }

    // ── 잠금 상태 — 재화 유형별 처리 ──
    switch (item.currency) {
      case 'coin': {
        const label = `🪙 ${(item.price as number).toLocaleString()}`;
        this.makeBadgeBtn(bX, bY, bW, label, C.GOLD, '#0d0d1a', () => this.handlePurchase(item, tab));
        break;
      }
      case 'iap': {
        const label = `💳 ${item.price}`;
        this.makeBadgeBtn(bX, bY, bW, label, C.PURPLE, '#ffffff', () => this.handlePurchase(item, tab));
        break;
      }
      default:
        break;
    }
  }

  // ─── 뱃지 헬퍼 ────────────────────────────────────────────────

  private makeBadge(x: number, y: number, w: number, label: string, fill: number, textColor: string): void {
    const h = 56;
    const g = this.add.graphics();
    g.fillStyle(fill, 1);
    g.fillRoundedRect(x, y - h / 2, w, h, 28);
    this.contentContainer.add(g);

    this.contentContainer.add(
      this.add.text(x + w / 2, y, label, {
        fontSize: '28px', fontStyle: 'bold', color: textColor,
      }).setOrigin(0.5),
    );
  }

  private makeBadgeBtn(
    x: number, y: number, w: number,
    label: string, fill: number, textColor: string,
    onPress: () => void,
  ): void {
    const h = 56;
    const g = this.add.graphics();
    const draw = (alpha: number) => {
      g.clear();
      g.fillStyle(fill, alpha);
      g.fillRoundedRect(x, y - h / 2, w, h, 28);
    };
    draw(1);
    this.contentContainer.add(g);

    this.contentContainer.add(
      this.add.text(x + w / 2, y, label, {
        fontSize: '28px', fontStyle: 'bold', color: textColor,
      }).setOrigin(0.5),
    );

    const hit = this.add.rectangle(x + w / 2, y, w, h, 0, 0)
      .setInteractive({ useHandCursor: true });
    this.contentContainer.add(hit);

    hit.on('pointerover',  () => draw(0.7));
    hit.on('pointerout',   () => draw(1));
    hit.on('pointerup',    () => { if (!this.dragMoved) onPress(); });
  }

  // ─── 구매 처리 ────────────────────────────────────────────────

  private handlePurchase(item: ShopItem, tab: TabKey): void {
    switch (item.currency) {
      case 'iap':
        this.showToast('인앱 결제는 준비 중입니다');
        return;

      case 'coin': {
        const price = item.price as number;
        if (!this.saveManager.spendCoins(price)) {
          this.showToast('코인이 부족합니다 🪙');
          return;
        }
        if (tab === 'skin') this.saveManager.buySkin(item.id);
        this.refreshCurrencyDisplay();
        this.contentContainer.removeAll(true);
        this.renderTab(tab);
        this.showToast(`${item.name} 구매 완료!`);
        return;
      }

      default:
        return;
    }
  }

  // ─── 재화 표시 갱신 ──────────────────────────────────────────

  private refreshCurrencyDisplay(): void {
    this.coinText.setText(this.saveManager.getCoins().toLocaleString());
    this.fragmentsText.setText(this.saveManager.getFragments().toLocaleString());
  }

  // ─── 토스트 알림 ──────────────────────────────────────────────

  private showToast(message: string): void {
    const toastY = BASE_HEIGHT - 180;
    const bg = this.add.graphics();
    bg.fillStyle(0x000000, 0.82);
    bg.fillRoundedRect(BASE_WIDTH / 2 - 360, toastY - 44, 720, 88, 44);

    const text = this.add.text(BASE_WIDTH / 2, toastY, message, {
      fontSize: '36px', color: '#ffffff',
    }).setOrigin(0.5);

    this.tweens.add({
      targets: [bg, text],
      alpha: { from: 1, to: 0 },
      delay: 1400,
      duration: 400,
      onComplete: () => { bg.destroy(); text.destroy(); },
    });
  }
}
