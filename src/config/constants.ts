import type { CloudIslandConfig, CloudType } from '@game-types/game';
import { EARLY_ORBIT, EARLY_LAYOUT } from '@config/difficultyConfig';

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  TITLE: 'TitleScene',
  MAIN: 'MainScene',
  GAME: 'GameScene',
  RESULT: 'ResultScene',
  SHOP: 'ShopScene',
  ROULETTE: 'RouletteScene',
  MY_PET: 'MyPetScene',
} as const;

export const STORAGE_KEYS = {
  SAVE_DATA: 'pup_up_save',
} as const;

export const EVENTS = {
  SCORE_UPDATE: 'score_update',
  GAME_OVER: 'game_over',
  GAME_START: 'game_start',
  BIG_JUMP: 'big_jump',
  MILESTONE: 'milestone',
} as const;

export const BG_CLOUD_BIG_SPEED_X   = 12; // px/s — 큰 구름(원거리), 느린 속도
export const BG_CLOUD_SMALL_SPEED_X = 28; // px/s — 작은 구름(근거리), 빠른 속도

export const DEPTH = {
  BACKGROUND:     0,
  DECOR_CLOUD:    1,
  CLOUD_ISLAND:   2,
  LANDING_EFFECT: 3,  // 착지 이펙트 — 구름섬(2)과 플레이어(10) 사이
  OBSTACLE:       5,
  ITEM:           7,
  PLAYER:        10,
  EFFECT:        20,  // 파티클·이펙트
  BOSS:          50,  // 고양이 보스 — 플레이어(10) 위, HUD(100) 아래
  BOSS_CLOUD:    51,  // 보스 위 구름 오버레이 — 보스(50) 위, 패널(98) 아래
  HUD:          100,  // 모든 UI 오버레이 (HUD, 메타 아이콘, 버튼 패널)
  POPUP:        200,  // 팝업·모달
} as const;

export const LANDING_EFFECT_CONFIG = {
  FRAME_MS:    120,  // 프레임당 표시 시간(ms). 3프레임 × 120ms ≈ 360ms 총 재생
  DISPLAY_SIZE: 300, // 화면 표시 크기(px)
  Y_OFFSET:     60,  // cloud.topY 기준 추가 하향 오프셋(px) — 캐릭터 하단(발) 위치 정렬
} as const;

// 별 아이템 / 로켓 모드 설정
export const ITEM_CONFIG = {
  STAR_SPAWN_EVERY_N_CLOUDS: 8, // N번째 구름마다 별 1개 등장 (패턴1 구름 기준) — 로켓 직후 재등장 방지용 간격 (기존 2)
  STAR_OUTER_RADIUS: 32,
  STAR_INNER_RADIUS: 14,
  STAR_HOVER_Y: 82,             // 구름 상단 표면 위로 띄우는 높이 (px)
  ROCKET_DURATION_SEC: 3,       // 로켓 모드 지속 시간 (초)
  ROCKET_SPEED: 1000,           // 로켓 상승 속도 (px/s)
  ROCKET_END_VY: -180,          // 로켓 종료 후 초기 상승 속도
  // 자석 부스터
  MAGNET_DURATION_SEC: 10,      // 자석 지속 시간 (초)
  MAGNET_TOLERANCE_MULT: 3.5,   // LAND_TOLERANCE_Y 배율 (28 → 98px)
  MAGNET_TOLERANCE_X: 60,       // 착지 X 허용 범위 확장 (구름 양쪽 끝 바깥 px)
  // 인게임 자석 아이템
  MAGNET_ITEM_SPAWN_MIN: 4,     // 자석 아이템 최소 스폰 간격 (패턴1 구름 기준) — 밸런스 조정 (기존 3)
  MAGNET_ITEM_SPAWN_MAX: 9,     // 자석 아이템 최대 스폰 간격 (기존 7)
  MAGNET_ITEM_HOVER_Y: 90,      // 구름 상단에서 아이템 띄우는 높이 (px)
  // 인게임 얼음 아이템 / 구름 동결 효과
  ICE_FREEZE_DURATION_SEC: 10,  // 구름 동결 지속 시간 (초)
  ICE_ITEM_SPAWN_MIN: 7,        // 얼음 아이템 최소 스폰 간격 (패턴1 구름 기준) — 타임슬로우보다 덜 등장하도록 상향 (기존 4)
  ICE_ITEM_SPAWN_MAX: 15,       // 얼음 아이템 최대 스폰 간격 (기존 9)
  ICE_ITEM_HOVER_Y: 88,         // 구름 상단에서 아이템 띄우는 높이 (px)
  // 인게임 타임슬로우 아이템
  TIME_SLOW_DURATION_SEC: 8,    // 타임슬로우 지속 시간 (초)
  TIME_SLOW_FACTOR: 0.25,       // 게임 세계 delta 배율 (0.25 = 25% 속도, 75% 감속)
  TIME_SLOW_ITEM_SPAWN_MIN: 6,  // 아이템 최소 스폰 간격 (패턴1 구름 기준) — 밸런스 조정 (기존 5)
  TIME_SLOW_ITEM_SPAWN_MAX: 12, // 아이템 최대 스폰 간격 (기존 10)
  TIME_SLOW_ITEM_HOVER_Y: 86,   // 구름 상단에서 아이템 띄우는 높이 (px)
  // 인게임 타임부스트 아이템
  TIME_BOOST_DURATION_SEC: 8,   // 타임부스트 지속 시간 (초) — 슬로우와 동일
  TIME_BOOST_FACTOR: 2.0,       // 게임 세계 delta 배율 (2.0 = 200% 속도)
  TIME_BOOST_ITEM_SPAWN_MIN: 10, // 아이템 최소 스폰 간격 (패턴1 구름 기준) — 드물게 등장하도록 상향 (기존 6)
  TIME_BOOST_ITEM_SPAWN_MAX: 20, // 아이템 최대 스폰 간격 (기존 12)
  TIME_BOOST_ITEM_HOVER_Y: 86,  // 구름 상단에서 아이템 띄우는 높이 (px)
  // 인게임 캐릭터 캡슐 아이템 (밸런스 미확정, 출시 전 조정 필요)
  CAPSULE_ITEM_FIRST_SPAWN: 25, // 첫 등장 카운트 (패턴1 구름 기준) — 50점 게임(≈46개)에서 1회 등장 목표 (기존 5)
  CAPSULE_ITEM_SPAWN_MIN: 25,   // 최소 스폰 간격 — 연속 등장 방지 (기존 8)
  CAPSULE_ITEM_SPAWN_MAX: 50,   // 최대 스폰 간격 (기존 15)
  CAPSULE_ITEM_HOVER_Y: 88,     // 구름 상단에서 아이템 띄우는 높이 (px)
  CAPSULE_ITEM_DUPLICATE_COINS: 30,      // 중복 획득 시 지급 코인 (밸런스 미확정)
  CAPSULE_ITEM_DUPLICATE_FRAGMENTS: 5,   // 중복 획득 시 지급 아이템 조각 (밸런스 미확정)
} as const;

// 캐릭터 캡슐 Fly-to-HUD 연출 설정
export const CAPSULE_FLY_CONFIG = {
  // Phase 1 — 획득 강조
  ACQUIRE_DURATION_MS:          150,  // 캡슐 확대 + 부상 시간
  ACQUIRE_SCALE:                1.3,  // 확대 배율 (인게임 표시 크기 기준 1.0)
  ACQUIRE_LIFT_Y:               40,   // 부상 거리 (px)
  ACQUIRE_BURST_DURATION_MS:    300,  // 버스트 이펙트 지속 시간
  ACQUIRE_BURST_START_SCALE:    0.5,  // 버스트 시작 크기
  ACQUIRE_BURST_END_SCALE:      1.5,  // 버스트 종료 크기

  // Phase 2 — 이동
  FLY_DURATION_MS:              550,  // HUD 이동 시간
  FLY_CURVE_OFFSET:             160,  // Bezier 곡선 제어점 오프셋
  FLY_START_SCALE:              1.3,  // 출발 시 캡슐 크기 배율
  FLY_END_SCALE:                0.35, // 도착 시 캡슐 크기 배율
  FLY_ROTATION_DEG:             30,   // 이동 중 최대 회전 각도

  // Phase 3 — Sparkle 파티클
  SPARKLE_EMIT_INTERVAL_MS:     30,   // 생성 주기
  SPARKLE_LIFESPAN_MS:          350,  // 파티클 수명
  SPARKLE_SCALE_MIN:            0.12, // 최소 크기
  SPARKLE_SCALE_MAX:            0.25, // 최대 크기
  SPARKLE_SPREAD:               22,   // 퍼짐 반경 (px)

  // Phase 3 — Glow 잔상
  GLOW_ALPHA:                   0.65, // Glow 불투명도
  GLOW_SCALE_RATIO:             1.5,  // 캡슐 크기 대비 Glow 크기
  GLOW_TRAIL_INTERVAL_MS:       45,   // 잔상 생성 주기
  GLOW_TRAIL_LIFESPAN_MS:       250,  // 잔상 수명

  // Phase 4 — 도착 연출
  ABSORB_DURATION_MS:           80,   // 캡슐 흡수 시간
  ARRIVAL_RING_DURATION_MS:     300,  // 충격파 지속 시간
  ARRIVAL_RING_START_SCALE:     0.3,  // 충격파 시작 크기
  ARRIVAL_RING_END_SCALE:       1.4,  // 충격파 종료 크기
  ARRIVAL_SPARKLE_COUNT:        10,   // 도착 버스트 파티클 수
  ARRIVAL_SPARKLE_LIFESPAN_MS:  300,  // 도착 파티클 수명
  ARRIVAL_SPARKLE_SPREAD:       90,   // 도착 파티클 퍼짐 반경
  HUD_BOUNCE_DURATION_MS:       250,  // HUD 아이콘 바운스 총 시간
  HUD_BOUNCE_MAX_SCALE:         1.15, // 바운스 최대 배율
  HUD_BOUNCE_MIN_SCALE:         0.95, // 바운스 최소 배율
} as const;

// ─── 고양이 보스 디버프 연출 설정 ──────────────────────────────────────────────
export const BOSS_CAT = {
  ENABLED: true,

  // 보스 이미지 크기 (가로: 화면 너비 비율, 세로: 비율 유지)
  WIDTH_RATIO: 1.2,
  VISIBLE_HEIGHT_RATIO: 0.4,  // 참고용 — 실제 높이는 WIDTH_RATIO × 이미지 비율로 결정

  // 등장·퇴장 이동 시간 (ms)
  ENTER_DURATION_MS: 700,
  EXIT_DURATION_MS:  700,

  // 입 애니메이션 프레임 간격 (ms) — 02 ↔ 03 교번
  BITE_FRAME_DURATION_MS: 180,

  // 보스 활성 지속 시간 (ms) — 등장 완료 ~ 퇴장 시작
  ACTIVE_DURATION_MS: 5000,

  // 배경·구름섬 추가 상승 속도 및 가감속 (1080×1920 논리 좌표 기준)
  SCROLL_SPEED_PX_PER_SEC:   80,
  SCROLL_ACCEL_DURATION_MS: 300,
  SCROLL_DECEL_DURATION_MS: 300,

  // Active 상태 위아래 진동 (bob)
  BOB_AMPLITUDE_PX:  40,  // 위아래 진폭 (px)
  BOB_DURATION_MS:  600,  // 반 주기 (ms) — 전체 왕복 = 2 × 이 값
} as const;

// 동적 구름 스폰 / 디스폰 설정
export const SPAWN_CONFIG = {
  // 카메라 상단 기준 이 거리만큼 위에 구름을 미리 생성
  LOOKAHEAD: 2400,
  // 카메라 하단 기준 이 거리 아래 구름 제거
  DESPAWN_BUFFER: 500,
  // 구름섬 세로 간격 — 이전 구름 풍선 하단 ~ 다음 구름 섬 상단(이미지 기준) 추가 여유 간격
  // 이 두 값이 0이어도 CLOUD_SAFE_VISUAL_BOTTOM + CLOUD_SAFE_VISUAL_TOP 만큼은 자동 확보됨
  CLOUD_VERTICAL_GAP_MIN: 20,
  CLOUD_VERTICAL_GAP_MAX: 70,
  // 겹침 방지 정적 안전 버퍼 (궤도 최대 오프셋 + 스프라이트 시각 크기 최대 추정값)
  // centerY ~ 풍선 하단: orbitRadiusY 최대 50 + balloonBottomLocalY 최대 ≈ 181 → 보수적 200
  CLOUD_SAFE_VISUAL_BOTTOM: 200,
  // centerY ~ 섬 이미지 상단: orbitRadiusY 최대 50 + islandH*ISLAND_ORIGIN_Y 최대 ≈ 156 → 보수적 185
  CLOUD_SAFE_VISUAL_TOP: 185,
  // 이 수 이상 패턴 생성 후 패턴 2 허용
  PATTERN_THRESHOLD: 5,
  // 패턴 2 배치 실패 시 재시도 횟수
  MAX_PATTERN_CREATE_RETRY: 10,
  // 패턴 2 등장 확률 (0~1). 기존 50% → 낮춰서 빈도 조절
  PATTERN_2_CHANCE: 0.30,
  // 패턴 2 이후 최소 패턴 1 개수 (연속 방지 + 호흡 구간 확보)
  PATTERN_2_MIN_GAP: 3,
  // 패턴 2 겹침 방지 여유 (cloudWidth/Height에 더하는 마진, px)
  VORTEX_OVERLAP_MARGIN: 40,
  // 각속도 보정 기준 반지름 Y (px) — omega × (ref/actualRy)로 시각 호속 일정 유지
  VORTEX_SPEED_REF_RY: 160,
  // 패턴 2 진입 추가 Y 간격 고정 분 (실제 간격 = radiusY + this, px)
  PATTERN_2_ENTRY_EXTRA_BASE: 30,
  // 폭 비례 간격 보정 — 이 폭(px) 초과분에 계수를 곱해 P1 세로 간격에 추가
  // 초과 1px당 0.8px 추가. 예: 380px → (380-300)×0.8 = +64px
  CLOUD_WIDTH_GAP_BASE:   300,
  CLOUD_WIDTH_GAP_FACTOR: 0.8,
} as const;


// 장애물 설정
export const OBSTACLE_CONFIG = {
  // 착지 횟수 기반 해금 임계값 (점수 기반에서 변경)
  BIRD_UNLOCK_LANDINGS:  25,
  STORM_UNLOCK_LANDINGS: 50,  // 이전: 점수 30점
  // 해금 직후 첫 스폰까지 유예 시간 (이 시간 동안 경고 표시)
  BIRD_UNLOCK_DELAY_MS: 3000,
  // 새떼
  BIRD_FLOCK_HALF_W: 140,
  BIRD_FLOCK_HALF_H: 55,
  BIRD_FLOCK_SPEED_MIN: 220,
  BIRD_FLOCK_SPEED_MAX: 380,
  BIRD_FLOCK_FRAME_INTERVAL: 0.12,  // 프레임 전환 간격(초) — 약 8fps 날갯짓
  FIRST_SPAWN_DELAY_MS: 10000,
  SPAWN_INTERVAL_MIN_MS: 8000,
  SPAWN_INTERVAL_MAX_MS: 15000,
  SPAWN_Y_MARGIN_TOP: 150,
  SPAWN_Y_MARGIN_BOTTOM: 350,
  // 번개 폭풍
  STORM_FIRST_SPAWN_DELAY_MS: 25000,
  STORM_SPAWN_INTERVAL_MIN_MS: 30000,
  STORM_SPAWN_INTERVAL_MAX_MS: 60000,
  STORM_RAIN_DROP_COUNT: 80,
  STORM_RAIN_DURATION_MS: 3000,
  STORM_WARNING_DURATION_MS: 3000,
  STORM_STRIKE_DURATION_MS: 600,
  STORM_CORGI_DURATION_MS:  800,  // 충격 코기 연출 (4프레임 × 200ms)
  STORM_HIT_DURATION_MS: 800,
} as const;

// ─── 영구 업그레이드 설정 (docs/ECONOMY_DESIGN.md) ────────────────────────
export const UPGRADE_CONFIG = {
  ROCKET: {
    MAX_LEVEL: 2,
    COSTS: [
      { coins: 1500, fragments: 20 }, // 1단계
      { coins: 3000, fragments: 40 }, // 2단계
    ] as ReadonlyArray<{ coins: number; fragments: number }>,
    UNLOCK_CONDITION: 'none' as const,
    DURATION_BY_LEVEL: [3, 4, 5] as ReadonlyArray<number>, // index = level
  },
  ITEM_RATE: {
    MAX_LEVEL: 2,
    COSTS: [
      { coins: 1500, fragments: 20 }, // 1단계
      { coins: 3000, fragments: 40 }, // 2단계
    ] as ReadonlyArray<{ coins: number; fragments: number }>,
    UNLOCK_CONDITION: 'jumps100' as const,
    REDUCTION_BY_LEVEL: [0, 0.10, 0.20] as ReadonlyArray<number>, // 스폰 간격 감소율
  },
  SHIELD: {
    MAX_LEVEL: 1,
    COSTS: [
      { coins: 5000, fragments: 80 }, // 1단계 (MAX)
    ] as ReadonlyArray<{ coins: number; fragments: number }>,
    UNLOCK_CONDITION: 'score60' as const,
  },
} as const;

// ─── 초기 구름섬 레이아웃 생성 ─────────────────────────────────────────────
// 매 게임 시작 시 buildInitialLayout()을 호출해 랜덤 배치를 생성한다.
// 가로 3등분 룰(LEFT/CENTER/RIGHT), center 연속 방지, 세로 간격 모두 SpawnSystem과 동일 기준 적용.
//
// c0 위치 근거: ACTION_AREA_TOP(1680) - bottomGap(60) - orbitRadiusY(22) - balloonH(128) = 1470
//   → c0 풍선 하단이 액션 패널 바로 위에 위치하도록 역산. c0는 매번 고정.

const _CLOUD_TYPES: CloudType[] = ['A', 'B', 'C', 'D'];
const _INITIAL_COUNT = 6;
const _C0_Y   = 1470;
const _C0_X   = 540;
const _BW     = 1080; // BASE_WIDTH (순환 참조 없이 인라인)

function _ri(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function buildInitialLayout(): CloudIslandConfig[] {
  const layout: CloudIslandConfig[] = [];
  let prevY    = _C0_Y;
  let lastZone: 'left' | 'center' | 'right' = 'center'; // c0 고정 위치는 center
  const third  = _BW / 3;

  for (let i = 0; i < _INITIAL_COUNT; i++) {
    if (i === 0) {
      // c0: 시작 구름 — 가장 느린 궤도로 착지 직후 안정감 제공
      layout.push({
        id: 'c0', centerX: _C0_X, centerY: _C0_Y,
        orbitRadiusX: EARLY_ORBIT.C0_RADIUS_X,
        orbitRadiusY: EARLY_ORBIT.C0_RADIUS_Y,
        orbitSpeed:   EARLY_ORBIT.C0_SPEED,
        startAngle: 0, rotationDirection: 1,
        width: 380, height: 92, cloudType: 'A',
      });
      continue;
    }

    // c1~c4: EARLY_LAYOUT 수동 배치 — 느린 궤도로 움직이는 구름 소개
    if (i <= 4) {
      const el      = EARLY_LAYOUT[i - 1]!;
      const centerY = _C0_Y + el.dY;
      const orbitRX = _ri(EARLY_ORBIT.RADIUS_X_MIN, EARLY_ORBIT.RADIUS_X_MAX);
      const orbitRY = _ri(EARLY_ORBIT.RADIUS_Y_MIN, EARLY_ORBIT.RADIUS_Y_MAX);
      const oSpeed  = EARLY_ORBIT.SPEED_MIN +
                      Math.random() * (EARLY_ORBIT.SPEED_MAX - EARLY_ORBIT.SPEED_MIN);
      layout.push({
        id: `c${i}`,
        centerX:           el.centerX,
        centerY,
        orbitRadiusX:      orbitRX,
        orbitRadiusY:      orbitRY,
        orbitSpeed:        oSpeed,
        startAngle:        0,
        rotationDirection: 1,
        width:             el.width,
        height:            el.height,
        cloudType:         _CLOUD_TYPES[_ri(0, 3)]!,
      });
      prevY    = centerY;
      lastZone = el.centerX < third ? 'left' : el.centerX > third * 2 ? 'right' : 'center';
      continue;
    }

    // c5: D=0 궤도값, 직전 존(c4=right)과 다른 존으로 배치
    const orbitRadiusX = _ri(38, 66);
    const orbitRadiusY = _ri(14, 24);
    const orbitSpeed   = 0.275 + Math.random() * 0.275;
    const width        = _ri(338, 380);

    const margin = orbitRadiusX + width / 2 + 30;
    const lo     = Math.ceil(margin);
    const hi     = Math.floor(_BW - margin);

    let centerX: number;
    if (lastZone === 'center') {
      // center 연속 방지: 좌/우 존만 허용
      const leftHi  = Math.min(Math.floor(third) - 1, hi);
      const rightLo = Math.max(Math.ceil(third * 2) + 1, lo);
      const canL = lo <= leftHi;
      const canR = rightLo <= hi;
      if      (canL && canR) centerX = Math.random() < 0.5 ? _ri(lo, leftHi) : _ri(rightLo, hi);
      else if (canL)         centerX = _ri(lo, leftHi);
      else if (canR)         centerX = _ri(rightLo, hi);
      else                   centerX = _ri(lo, hi);
    } else if (lastZone === 'right') {
      // right 연속 방지: left/center만 허용
      const leftHi   = Math.min(Math.floor(third) - 1, hi);
      const centerLo = Math.max(Math.ceil(third), lo);
      const centerHi = Math.min(Math.floor(third * 2), hi);
      const canL = lo <= leftHi;
      const canC = centerLo <= centerHi;
      if      (canL && canC) centerX = Math.random() < 0.5 ? _ri(lo, leftHi) : _ri(centerLo, centerHi);
      else if (canL)         centerX = _ri(lo, leftHi);
      else if (canC)         centerX = _ri(centerLo, centerHi);
      else                   centerX = _ri(lo, hi);
    } else {
      // left 연속 방지: center/right만 허용
      const centerLo = Math.max(Math.ceil(third), lo);
      const centerHi = Math.min(Math.floor(third * 2), hi);
      const rightLo  = Math.max(Math.ceil(third * 2) + 1, lo);
      const canC = centerLo <= centerHi;
      const canR = rightLo <= hi;
      if      (canC && canR) centerX = Math.random() < 0.5 ? _ri(centerLo, centerHi) : _ri(rightLo, hi);
      else if (canC)         centerX = _ri(centerLo, centerHi);
      else if (canR)         centerX = _ri(rightLo, hi);
      else                   centerX = _ri(lo, hi);
    }

    lastZone = centerX < third ? 'left' : centerX > third * 2 ? 'right' : 'center';
    prevY -= _ri(405, 455);

    layout.push({
      id: 'c5',
      centerX,
      centerY: prevY,
      orbitRadiusX,
      orbitRadiusY,
      orbitSpeed,
      startAngle:        Math.random() * Math.PI * 2,
      rotationDirection: (Math.random() < 0.5 ? 1 : -1) as (1 | -1),
      width,
      height:    _ri(70, 92),
      cloudType: _CLOUD_TYPES[_ri(0, 3)]!,
    });
  }

  return layout;
}
