# Schema: player_characters

플레이어가 보유한 캐릭터 목록을 관리하는 테이블.  
`profiles(id)`와 N:1. 캐릭터가 추가되어도 스키마 변경 없이 row 추가로 확장 가능.  
보유 여부는 row의 존재로 판단한다.

---

## 테이블 구조

### player_characters

| 컬럼 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `user_id` | uuid | — | `profiles(id)` FK, PK의 일부 |
| `character_id` | text | — | 캐릭터 식별자 (`src/config/characters.ts`의 `CharacterId`), PK의 일부 |
| `acquired_at` | timestamptz | now() | 최초 획득 일시. 획득 순서 추적 가능 |

> PK = `(user_id, character_id)`. row가 존재하면 보유, 없으면 미보유.  
> 기본 캐릭터 `corgi`는 회원가입 트리거에서 자동 삽입한다.

### profiles 테이블 추가 컬럼

| 컬럼 | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `selected_character_id` | text | `'corgi'` | 현재 동행 중인 캐릭터 id. `player_characters`에 존재하는 캐릭터만 허용 |

> 선택 캐릭터를 별도 테이블로 분리하지 않고 `profiles`에 컬럼으로 둔다. 조회 1회로 선택 캐릭터를 가져올 수 있고, 단일 값이므로 별도 테이블의 이점이 없다.

---

## RLS 정책

### player_characters

| 정책 | 허용 |
|------|------|
| select | 본인 row만 (`auth.uid() = user_id`) |
| insert | RPC에서만 (security definer) |
| update | 비허용 (보유 여부만 추적, 수정할 컬럼 없음) |
| delete | 비허용 |

> 클라이언트가 직접 INSERT하면 미검증 캐릭터를 삽입할 수 있으므로 RPC 경유만 허용.

---

## RPC 함수

| 함수 | 반환 | 설명 |
|------|------|------|
| `unlock_character(p_character_id text)` | void | 미보유 캐릭터를 추가. 이미 보유 중이면 아무 동작 없음 (ON CONFLICT DO NOTHING) |
| `set_selected_character(p_character_id text)` | void | 보유 여부 확인 후 `profiles.selected_character_id` 업데이트. 미보유 시 에러 발생 |

---

## SQL (Supabase SQL Editor에서 실행)

```sql
-- ============================================================
-- player_characters 테이블
-- ============================================================
create table public.player_characters (
  user_id      uuid        not null references public.profiles(id) on delete cascade,
  character_id text        not null,
  acquired_at  timestamptz not null default now(),

  primary key (user_id, character_id)
);

comment on table public.player_characters is
  '플레이어 보유 캐릭터 목록. row 존재 = 보유. 기본 캐릭터(corgi)는 가입 트리거에서 자동 삽입.';

comment on column public.player_characters.character_id is
  'src/config/characters.ts CharacterId와 동일한 문자열 키';

comment on column public.player_characters.acquired_at is
  '캡슐 획득 일시. 획득 순서 추적 및 통계 활용 가능';

-- RLS 활성화
alter table public.player_characters enable row level security;

create policy "Users can view own characters"
  on public.player_characters for select
  using (auth.uid() = user_id);

-- ============================================================
-- profiles 테이블: selected_character_id 컬럼 추가
-- ============================================================
alter table public.profiles
  add column selected_character_id text not null default 'corgi';

comment on column public.profiles.selected_character_id is
  '현재 동행 캐릭터 id. player_characters에 존재하는 캐릭터만 허용. 기본값: corgi';

-- ============================================================
-- updated_at 자동 갱신 트리거
-- (handle_updated_at 함수는 profiles.md에서 이미 생성됨)
-- ============================================================
create trigger player_characters_updated_at
  before update on public.player_characters
  for each row execute procedure public.handle_updated_at();

-- ============================================================
-- 회원가입 시 기본 캐릭터(corgi) 자동 지급
-- profiles.md의 handle_new_user 트리거 함수를 아래로 교체
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  -- profiles row 생성
  insert into public.profiles (id, username, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url'
  );

  -- 기본 캐릭터 corgi 지급
  insert into public.player_characters (user_id, character_id)
  values (new.id, 'corgi');

  return new;
end;
$$;

-- ============================================================
-- RPC: 마이펫 초기화 (테스트용)
--   corgi 외 모든 캐릭터 행 삭제 + 선택 캐릭터를 corgi로 초기화.
--   RLS가 DELETE를 막으므로 security definer RPC 경유.
-- ============================================================
create or replace function public.reset_my_pet()
returns void
language plpgsql
security definer
as $$
begin
  delete from public.player_characters
  where user_id = auth.uid()
    and character_id != 'corgi';

  update public.profiles
  set selected_character_id = 'corgi'
  where id = auth.uid();
end;
$$;

-- ============================================================
-- RPC: 캐릭터 언락
--   미보유 캐릭터를 player_characters에 추가.
--   이미 보유 중이면 ON CONFLICT DO NOTHING으로 무시.
--   클라이언트가 중복 호출해도 안전.
-- ============================================================
create or replace function public.unlock_character(p_character_id text)
returns void
language plpgsql
security definer
as $$
begin
  insert into public.player_characters (user_id, character_id)
  values (auth.uid(), p_character_id)
  on conflict (user_id, character_id) do nothing;
end;
$$;

-- ============================================================
-- RPC: 선택 캐릭터 변경
--   보유 여부를 player_characters에서 확인한 뒤
--   profiles.selected_character_id를 갱신.
--   미보유 캐릭터를 선택하려 하면 에러 발생.
-- ============================================================
create or replace function public.set_selected_character(p_character_id text)
returns void
language plpgsql
security definer
as $$
declare
  v_owned boolean;
begin
  -- 보유 여부 확인
  select exists(
    select 1
    from public.player_characters
    where user_id = auth.uid()
      and character_id = p_character_id
  ) into v_owned;

  if not v_owned then
    raise exception 'character_not_owned: %', p_character_id;
  end if;

  update public.profiles
  set selected_character_id = p_character_id
  where id = auth.uid();
end;
$$;
```

---

## 캐릭터 획득 시 연동 흐름

```
[GameScene] 캡슐 착지 감지
  │
  ├─ 미획득 목록 중 랜덤 1종 선택
  │     SaveManager.getRandomUnlockCharacterId()
  │
  ├─ 로컬 저장 (즉시, 오프라인 대응)
  │     SaveManager.unlockCharacter(id)
  │
  ├─ DB 저장 (비동기, 실패해도 로컬 보존)
  │     SupabaseService → unlock_character(id) RPC
  │
  ├─ Fly-to-HUD 연출
  │     FlyToHudSystem.playCapsuleFly(onComplete)
  │
  └─ 팝업 표시 (onComplete 콜백)
        CharacterAcquirePopup.openNewCharacter(id)

[MyPetScene 진입 시]
  └─ SaveManager.getOwnedCharacterIds() 로 슬롯 갱신
     (TICKET-2 이후: DB에서 최신 목록 pull → 로컬 반영)

[선택 캐릭터 변경 시]
  ├─ SaveManager.selectCharacter(id)        (로컬 즉시)
  └─ set_selected_character(id) RPC          (DB 비동기)
```

> 오프라인·네트워크 오류 시 로컬 SaveManager 값이 우선. 다음 온라인 세션에 서버와 재동기화한다.

---

## 사용 예시

```sql
-- 캐릭터 언락 (캡슐 획득)
select unlock_character('cocker_spaniel_black');

-- 선택 캐릭터 변경
select set_selected_character('cocker_spaniel_black');

-- 미보유 캐릭터를 선택하려 할 때 (에러 발생)
select set_selected_character('poodle_brown');
-- ERROR: character_not_owned: poodle_brown

-- 내 보유 캐릭터 목록 조회 (획득 순서대로)
select character_id, acquired_at
from player_characters
where user_id = auth.uid()
order by acquired_at asc;

-- 내 선택 캐릭터 조회
select selected_character_id from profiles where id = auth.uid();
```

---

## 관련 문서

- [profiles 테이블](./profiles.md)
- [player_inventory 테이블](./player_inventory.md)
- [캐릭터 획득 흐름 설계](../CHARACTER_ACQUISITION.md)
- [재화 시스템 설계](../ECONOMY_DESIGN.md)
