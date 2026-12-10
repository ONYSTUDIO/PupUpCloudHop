# CHARACTER_ACQUISITION — 캐릭터 획득 흐름 설계

> 작성: 2026-12-09  
> 담당: 기획  
> 연관 문서: ECONOMY_DESIGN.md (재화 기준), GAME_RULES.md (캡슐 아이템 규칙 추가 필요), src/config/characters.ts, src/systems/CharacterCapsuleItemSystem.ts  
> 변경 이력:  
> 2026-12-09 v1 — 언락 순서 순차 고정 → 랜덤 전환, 중복 보상 코인 단독 → 코인·조각 선택, DB 스키마 티켓(TICKET-0) 추가  
> 2026-12-09 v2 — 인게임 캡슐 획득 시 팝업 없음 확정. Fly-to-HUD 연출만 재생, 게임 중단 없이 진행. 팝업 관련 항목 전면 삭제.

---

### 확정 / 미확정 표시
- ✅ 확정: 이 문서에서 기본값으로 채운 추천안 (사용자 확인 후 확정)
- 🟡 미확정: 결정 필요 항목

---

## 0. 현재 구현 상태 (참고)

| 항목 | 상태 | 위치 |
|------|------|------|
| 캡슐 스폰 시스템 | 구현 완료 | `src/systems/CharacterCapsuleItemSystem.ts` |
| 캡슐 Fly-to-HUD 연출 | 구현 완료 | `src/systems/FlyToHudSystem.ts` |
| 캐릭터 저장 메서드 | 구현 완료 | `src/managers/SaveManager.ts` (`unlockCharacter`, `getOwnedCharacterIds`, `selectCharacter`) |
| 캐릭터 5종 정의 | 구현 완료 | `src/config/characters.ts` |
| 캡슐 착지 → 보상 처리 로직 | **미구현** | GameScene 주석: "실제 보상 처리는 추후 연동" |
| MyPetScene 획득 후 갱신 | **미구현** | MyPetScene에 슬롯 UI는 있으나 획득 후 갱신 로직 없음 |
| DB 캐릭터 소유 테이블 | **미구현** | 현재 localStorage(SaveManager)에만 존재 → 기기 간 동기화 불가 |

### 획득 대상 캐릭터 4종

| id | 이름 | 속성 | petName |
|----|------|------|---------|
| `cocker_spaniel_black` | 블랙 코카스파니엘 | 행운형 | 짜장이 |
| `pomeranian_white` | 화이트 포메라니안 | 회복형 | 꼬미 |
| `poodle_brown` | 브라운 푸들 | 밸런스형 | 나니 |
| `shih_tzu` | 시츄 | 행운형 | 축복이 |

> `corgi`(웰시코기, petName: 구름이)는 기본 보유 캐릭터. 획득 대상에서 제외.  
> 캐릭터는 계속 추가될 예정 — 모든 설계는 목록 확장을 전제로 한다.

---

## 1. 언락 순서 정책 ✅

### 채택: 랜덤 (미획득 캐릭터 중 무작위 1종)

캡슐 획득 시 미획득 캐릭터 목록에서 랜덤으로 1종을 선택해 언락한다.

**선택 근거**

| 비교 항목 | 순차 고정 | 랜덤 (채택) |
|----------|-----------|------------|
| 캐릭터 추가 확장성 | 순서 배열 별도 관리 필요 | 미획득 목록에서 자동 선택 → 추가 대응 불필요 |
| 중복 획득 발생 조건 | 전부 보유 후에만 발생 | 동일하게 미획득 중에서만 선택하므로 중복 없음 |
| 획득 빈도 맥락 | — | 판당 0~1.5회라는 낮은 빈도에서 "어느 캐릭터가 나올지 모른다"는 소소한 기대감이 오히려 긍정적 |
| 구현 복잡도 | 낮음 | 낮음: 미획득 목록 추출 + 랜덤 1종 선택 |

> 옵션 C(플레이어 선택)는 선택 UI 구현 비용과 하이퍼캐주얼 "마찰 없는 시작" 원칙(ECONOMY_DESIGN 1-4)에 어긋나므로 제외한다.

### 획득 빈도

| 상수 | 값 | 위치 |
|------|----|----|
| `CAPSULE_ITEM_FIRST_SPAWN` | 25 | `src/config/constants.ts` |
| `CAPSULE_ITEM_SPAWN_MIN` | 25 | `src/config/constants.ts` |
| `CAPSULE_ITEM_SPAWN_MAX` | 50 | `src/config/constants.ts` |

평균 스폰 간격: (25 + 50) ÷ 2 = **37.5개 구름마다 1회**.  
50점 게임(패턴1 구름 ~46개 추정) 기준 → **판당 0~1회** 획득 가능.  
25점 이하 짧은 게임에서는 첫 등장 조건(25개) 미충족으로 아예 미등장.  
캐릭터 4종 완수까지 최소 4판 이상, 평균 더 많은 판 소요 예상(추정).

> 의도: 짧은 판에서 캡슐이 남발되지 않도록 간격을 대폭 확대. 50점 이상 플레이 시 1회 등장을 목표로 조정됨 (2026-12-10 확정).

### 랜덤 선택 로직 (의사 코드)

```
캡슐 착지 감지
  ↓
미획득 목록 = CHARACTERS 전체 - corgi(기본) - getOwnedCharacterIds()
  ├── 미획득 목록이 비어있지 않음
  │     → 목록에서 무작위 1종 선택 → unlockCharacter(id)
  │     → (DB 연동 후) unlock_character(id) RPC 호출
  │     → FlyToHudSystem.playCapsuleFly()
  │
  └── 미획득 목록이 비어있음 (전부 보유)
        → 중복 보상 처리 (아래 항목 참고)
        → FlyToHudSystem.playCapsuleFly()
```

### 중복 획득 처리 ✅

모든 캐릭터를 이미 보유한 상태에서 캡슐 획득 시 아래 보상 중 하나를 지급한다.

| 보상 | 상수 | 현재 값 | 상태 |
|------|------|---------|------|
| 코인 | `CAPSULE_ITEM_DUPLICATE_COINS` | 30 | `src/config/constants.ts:93` (밸런스 미확정) |
| 아이템 조각 | `CAPSULE_ITEM_DUPLICATE_FRAGMENTS` | **5 (추천)** | 🟡 상수 미존재 → dev 추가 필요 |

**조각 추천값 근거**: 인게임 아이템 1회 픽업 = 조각 1개(ECONOMY_DESIGN 3장). 캡슐 획득은 일반 아이템보다 희귀한 이벤트이므로 ×5인 조각 5개를 추천한다. 단, 전부 보유 상태는 플레이어가 한참 플레이한 뒤의 상황이므로 코인 30개 대비 체감 차이가 작다면 10개로 상향 가능. ✅ 최종 수치는 밸런스 조정 예정.

**지급 방식**: 🟡 "코인만" vs "조각만" vs "코인+조각 동시 지급" 중 하나로 결정 필요.  
간단하게 가려면 **코인 30 고정 + 조각 5 고정 동시 지급**도 가능.

---

## 2. 인게임 획득 UX 흐름 ✅

### 팝업 없음 — 게임 중단 없이 진행

캡슐 착지 감지 → 보상 처리(언락 또는 중복 보상) → Fly-to-HUD 연출 재생. 연출이 끝나도 팝업은 열리지 않으며 게임은 그대로 진행된다.

| 단계 | 동작 |
|------|------|
| 착지 감지 | 캡슐 아이콘 즉시 제거 |
| 보상 처리 | 로컬 언락 or 중복 보상(코인/조각) 적용 |
| Fly-to-HUD | 캡슐 아이콘이 HUD 마이펫 아이콘으로 날아가는 연출 (약 1초) |
| 연출 완료 | 게임 즉시 재개. 별도 팝업 없음. |

**근거**: 하이퍼캐주얼 게임의 "마찰 없는 플레이" 원칙. 캡슐 획득은 Fly-to-HUD 연출만으로 임팩트를 전달하고, 게임 흐름을 끊지 않는다.

> 획득한 캐릭터는 MyPetScene 진입 시 보유 목록에 반영된다.

---

## 3. GAME_RULES.md 추가 항목 (캡슐 아이템 규칙 초안)

> 아래 내용을 `docs/GAME_RULES.md`의 "아이템 규칙" 섹션 끝(현재 구름 동결 항목 다음)에 추가한다.

---

### 캐릭터 캡슐 — 새 친구 획득

- 인게임 중 패턴1 구름 위에 캡슐 아이콘이 자동 스폰됨
  - 첫 등장: 패턴1 구름 25번째 (`CAPSULE_ITEM_FIRST_SPAWN = 25`)
  - 이후 간격: 패턴1 구름 25~50개 간격 무작위 (`CAPSULE_ITEM_SPAWN_MIN/MAX`)
  - 한 판 기대 획득 횟수: 50점 게임 기준 0~1회 (25점 이하에서는 미등장)
- 캡슐이 붙어있는 구름에 착지하면 즉시 캡슐 획득
- 획득 순간 Fly-to-HUD 연출이 발동되어 캡슐 아이콘이 HUD 마이펫 아이콘으로 날아간다
- 연출 완료 후 게임은 중단 없이 그대로 진행된다 (팝업 없음)
- **언락 순서**: 미획득 캐릭터 중 무작위 1종 선택 (캐릭터가 추가되어도 자동 대응)
- **중복 획득(전 캐릭터 보유 시)**: 🪙 코인 또는 🧩 아이템 조각 지급 (수량 및 방식 밸런스 조정 예정)
- 한 판에 여러 캡슐 획득 시 연출은 순차 실행(이전 Fly-to-HUD 완료 후 다음 연출 시작) 🟡 순차 vs 병렬은 dev 구현 시 결정
- 타임슬로우·구름 동결 등 다른 아이템 효과와 동시에 발동되어도 캡슐 획득 처리는 독립적으로 진행

---

## 4. 개발 작업 순서

### 전제 조건

- **TICKET-0 DB 작업은 사용자가 직접 Supabase SQL Editor에서 실행**해야 TICKET-2가 착수 가능하다.

---

### TICKET-0: DB 스키마 추가

**담당**: data-backend (SQL 작성) + 사용자 (Supabase SQL Editor 직접 실행)  
**전제**: 없음 (즉시 착수 가능)  
**작업 내용**:
1. `player_characters` 테이블 신규 생성 (`docs/schema/player_characters.md` 참고)
2. `profiles` 테이블에 `selected_character_id` 컬럼 추가
3. `unlock_character(character_id text)` RPC 생성
4. `set_selected_character(character_id text)` RPC 생성

**완료 기준**: Supabase Table Editor에서 `player_characters` 테이블과 두 RPC 함수가 존재하고, `profiles` 테이블에 `selected_character_id` 컬럼이 추가되어 있다.

---

### TICKET-1: 로컬 보상 로직 연동 (랜덤 언락 + 중복 보상 분기)

**담당**: dev  
**전제**: 없음 (즉시 착수 가능, DB 연동 없이 로컬만으로 동작)  
**작업 내용**:
1. `src/config/constants.ts`에 `CAPSULE_ITEM_DUPLICATE_FRAGMENTS` 상수 추가 (추천값: 5)
2. `SaveManager`에 `getRandomUnlockCharacterId()` 메서드 추가
   - `CHARACTERS` 전체에서 `isDefault: false`이고 `getOwnedCharacterIds()`에 없는 목록 추출
   - 목록이 비어있으면 `null` 반환
   - 목록에서 `Math.random()`으로 1종 선택 반환
3. `GameScene`의 캡슐 착지 처리 주석 위치에 아래 흐름 연동:
   ```
   checkLanding() → 캡슐 감지
     ↓
   getRandomUnlockCharacterId()
     ├── id 반환 → unlockCharacter(id) → FlyToHudSystem.playCapsuleFly()
     └── null(전부 보유) → addCoins(CAPSULE_ITEM_DUPLICATE_COINS) [또는 조각 지급]
                         → FlyToHudSystem.playCapsuleFly()
   ```

**완료 기준**: 캡슐 착지 시 콘솔에 언락 대상 id 또는 "duplicate" 로그가 출력되고 SaveManager 로컬 저장에 반영된다.

---

### TICKET-2: DB 동기화 연동

**담당**: dev  
**전제**: TICKET-0 (DB 스키마 적용 완료), TICKET-1 완료  
**작업 내용**:
1. `SaveManager.unlockCharacter(id)` 호출 직후 (또는 SupabaseService 경유로) `unlock_character(id)` RPC 호출
2. `SaveManager.selectCharacter(id)` 호출 직후 `set_selected_character(id)` RPC 호출
3. 앱 첫 로드 시 `player_characters` 테이블 조회 → 로컬 SaveManager 동기화 (로컬 우선, 서버 보완)
4. `profiles.selected_character_id` 조회 → 로컬 selectedCharacter와 동기화

**완료 기준**: 기기 A에서 캐릭터 획득 → 기기 B 로드 시 동일 보유 목록과 선택 캐릭터가 반영된다.

---

### TICKET-3: MyPetScene 획득 후 갱신

**담당**: dev  
**전제**: TICKET-1 완료  
**작업 내용**:
1. `MyPetScene`에서 `SaveManager.getOwnedCharacterIds()`를 읽어 획득 완료 캐릭터를 활성 표시하는지 확인
2. 미획득 캐릭터는 실루엣 또는 잠금 아이콘으로 표시하는 UI 처리 (기존 구현 여부 확인 후 미구현이면 추가)
3. 씬 진입 시 항상 최신 소유 목록을 다시 읽어 슬롯 상태를 갱신하도록 처리 (캐릭터 획득 직후 진입 시 반영)

**완료 기준**: 캡슐 획득 직후 MyPetScene 진입 시 새 캐릭터가 보유 상태로 표시된다.

---

### TICKET-4: isEnabled → true 전환 (리소스 완성 순서대로)

**담당**: 기획(값 확정) + dev(코드 반영)  
**전제**: 각 캐릭터 이미지 리소스 완성  
**작업 내용**:
1. 기획: `petName`, `attribute`, `attributeDesc` 최종값 확정 (현재 임시값 주석 있음)
2. dev: `characters.ts`의 `isEnabled: false` → `true` 변경 (리소스 완성 캐릭터 순서대로)

**완료 기준**: 모든 획득 대상 캐릭터의 `isEnabled`가 `true`이고, MyPetScene에서 실제 이미지와 텍스트가 정상 표시된다.

---

## 5. 미확정 항목 목록

| 항목 | 내용 | 결정 필요 시점 |
|------|------|--------------|
| 🟡 `CAPSULE_ITEM_DUPLICATE_FRAGMENTS` 최종값 | 추천값 5. 10으로 상향 가능 | TICKET-1 전 |
| 🟡 중복 보상 지급 방식 | 코인 고정 / 조각 고정 / 코인+조각 동시 / 플레이어 선택 중 1개 | TICKET-1 전 |
| 🟡 `CAPSULE_ITEM_DUPLICATE_COINS = 30` 최종값 | 현재 "밸런스 미확정" 주석 | 출시 전 |
| 🟡 `petName` / `attribute` / `attributeDesc` 최종값 | characters.ts 임시값 주석 명시 | TICKET-4 전 |
| 🟡 한 판에 캡슐 여러 개 획득 시 연출 처리 방식 (순차 vs 병렬) | 현재 스폰 간격(8~15개)상 같은 판에 2개 이상 등장 가능 | TICKET-1 전 |
| 🟡 MyPetScene "다음 획득 예정 캐릭터" 힌트 표시 여부 | 랜덤 정책에서는 "다음" 힌트가 없으므로 "미획득 캐릭터 수" 표시로 대체 가능 | TICKET-3 전 |

---

## 참고 문서

- 재화 기준: `docs/ECONOMY_DESIGN.md`
- 캐릭터 소유 DB 스키마: `docs/schema/player_characters.md`
- 캡슐 아이템 스폰 상수: `src/config/constants.ts` (`ITEM_CONFIG.CAPSULE_ITEM_*`)
- Fly-to-HUD 연출 상수: `src/config/constants.ts` (`CAPSULE_FLY_CONFIG`)
- 캐릭터 정의: `src/config/characters.ts`
- 캡슐 스폰 시스템: `src/systems/CharacterCapsuleItemSystem.ts`
- 연출 시스템: `src/systems/FlyToHudSystem.ts`
