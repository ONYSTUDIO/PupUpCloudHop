import Phaser from 'phaser';
import { SCENE_KEYS } from '@config/constants';
import { BASE_WIDTH, BASE_HEIGHT } from '@config/gameConfig';
import { authService } from '../services/AuthService';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.PRELOAD });
  }

  preload(): void {
    this.showLoadingBar();
    this.load.image('bg_1', 'assets/images/backgrounds/bg_1.png');
    this.load.image('bg_2', 'assets/images/backgrounds/bg_2.png');
    this.load.image('bg_ig_sky',     'assets/images/backgrounds/bg_ig_sky.png');
    this.load.image('bg_ig_cloud_big',   'assets/images/backgrounds/bg_ig_cloud_big.png');
    this.load.image('bg_ig_cloud_small', 'assets/images/backgrounds/bg_ig_cloud_small.png');
    this.load.image('bg_ig_town',    'assets/images/backgrounds/bg_ig_town.png');
    this.load.image('bg_login_town', 'assets/images/backgrounds/bg_login_town.png');
    this.load.image('bg_main_town',  'assets/images/backgrounds/bg_main_town.png');

    this.load.image('corgi_left',       'assets/images/characters/corgi_left.png');
    this.load.image('corgi_right',      'assets/images/characters/corgi_right.png');
    this.load.image('corgi_jump_left',  'assets/images/characters/corgi_jump_left.png');
    this.load.image('corgi_jump_right', 'assets/images/characters/corgi_jump_right.png');
    this.load.image('corgi_idle_1',     'assets/images/characters/corgi_idle_1.png');
    this.load.image('corgi_idle_2',     'assets/images/characters/corgi_idle_2.png');
    this.load.image('corgi_shock_01',    'assets/images/characters/corgi_shock_01.png');
    this.load.image('corgi_shock_02',    'assets/images/characters/corgi_shock_02.png');
    this.load.image('corgi_gameover',    'assets/images/characters/corgi_gameover.png');
    this.load.image('corgi_gameover_fly','assets/images/characters/corgi_gameover_fly.png');

    this.load.image('type_A',  'assets/images/platforms/type_A.png');
    this.load.image('type_B',  'assets/images/platforms/type_B.png');
    this.load.image('type_C',  'assets/images/platforms/type_C.png');
    this.load.image('type_D',  'assets/images/platforms/type_D.png');
    this.load.image('ballon',  'assets/images/platforms/ballon.png');

    this.load.image('bird_flock_01', 'assets/images/hazard/bird_flock/bird_flock_01.png');
    this.load.image('bird_flock_02', 'assets/images/hazard/bird_flock/bird_flock_02.png');

    this.load.image('thunder_cloud_01',    'assets/images/hazard/lightning/thunder_cloud_01.png');
    this.load.image('thunder_cloud_02',    'assets/images/hazard/lightning/thunder_cloud_02.png');
    this.load.image('lightning_bolt_01',   'assets/images/hazard/lightning/lightning_bolt_01.png');
    this.load.image('lightning_bolt_02',   'assets/images/hazard/lightning/lightning_bolt_02.png');
    this.load.image('lightning_bolt_03',   'assets/images/hazard/lightning/lightning_bolt_03.png');
    this.load.image('lightning_bolt_04',   'assets/images/hazard/lightning/lightning_bolt_04.png');
    this.load.image('lightning_impact_01', 'assets/images/hazard/lightning/lightning_impact_01.png');
    this.load.image('lightning_impact_02', 'assets/images/hazard/lightning/lightning_impact_02.png');
    this.load.image('lightning_impact_03', 'assets/images/hazard/lightning/lightning_impact_03.png');
    this.load.image('lightning_warning_icon', 'assets/images/hazard/lightning/lightning_warning_icon.png');

    this.load.image('item_rocket',             'assets/images/items/item_rocket.png');
    this.load.image('item_magnet',             'assets/images/items/item_magnet.png');
    this.load.image('item_freeze',             'assets/images/items/item_freeze.png');
    this.load.image('item_time_slow',          'assets/images/items/item_time_slow.png');
    this.load.image('item_time_boost',         'assets/images/items/item_time_boost.png');
    this.load.image('item_character_capsule',  'assets/images/items/item_character_capsule.png');

    this.load.image('effect_capsule_acquire',      'assets/images/effects/ingame/capsule/effect_capsule_acquire.png');
    this.load.image('effect_capsule_sparkle',      'assets/images/effects/ingame/capsule/effect_capsule_sparkle.png');
    this.load.image('effect_capsule_glow',         'assets/images/effects/ingame/capsule/effect_capsule_glow.png');
    this.load.image('effect_capsule_arrival_ring', 'assets/images/effects/ingame/capsule/effect_capsule_arrival_ring.png');

    this.load.image('effect_landing_01', 'assets/images/effects/ingame/effect_landing_cloud_01.png');
    this.load.image('effect_landing_02', 'assets/images/effects/ingame/effect_landing_cloud_02.png');
    this.load.image('effect_landing_03', 'assets/images/effects/ingame/effect_landing_cloud_03.png');

    this.load.image('jump_arrow',           'assets/images/ui/ingame/jump_arrow.png');
    this.load.image('jump_arrow_magnet',    'assets/images/ui/ingame/jump_arrow_magnet.png');
    this.load.image('jump_arrow_freeze',    'assets/images/ui/ingame/jump_arrow_freeze.png');
    this.load.image('jump_arrow_time_slow', 'assets/images/ui/ingame/jump_arrow_time_slow.png');
    this.load.image('jump_arrow_time_boost','assets/images/ui/ingame/jump_arrow_time_boost.png');

    this.load.image('ui_action_panel',    'assets/images/ui/ingame/ui_action_panel.png');
    this.load.image('ui_button_jump_idle',     'assets/images/ui/ingame/ui_button_jump_idle.png');
    this.load.image('ui_button_jump_pressed',  'assets/images/ui/ingame/ui_button_jump_pressed.png');

    this.load.image('boss_cat_01',    'assets/images/obstacles/boss/boss_cat_bite_01.png');
    this.load.image('boss_cat_02',    'assets/images/obstacles/boss/boss_cat_bite_02.png');
    this.load.image('boss_cat_03',    'assets/images/obstacles/boss/boss_cat_bite_03.png');
    this.load.image('boss_cat_cloud', 'assets/images/obstacles/boss/boss_cat_cloud.png');
  }

  async create(): Promise<void> {
    const user = await authService.getUser();
    if (user) {
      this.scene.start(SCENE_KEYS.MAIN);
    } else {
      this.scene.start(SCENE_KEYS.TITLE);
    }
  }

  private showLoadingBar(): void {
    const cx = BASE_WIDTH / 2;
    const cy = BASE_HEIGHT / 2;

    this.add.rectangle(cx, cy, 640, 48, 0x334455).setOrigin(0.5);
    const bar = this.add.rectangle(cx - 320, cy, 0, 48, 0x66aaff).setOrigin(0, 0.5);

    this.add
      .text(cx, cy - 70, 'Loading...', { fontSize: '52px', color: '#ffffff' })
      .setOrigin(0.5);

    this.load.on(Phaser.Loader.Events.PROGRESS, (v: number) => {
      bar.width = 640 * v;
    });
  }
}
