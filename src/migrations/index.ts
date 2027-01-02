import * as migration_20261124_232938_initial from './20261124_232938_initial';
import * as migration_20261126_182438_menu_and_roles from './20261126_182438_menu_and_roles';
import * as migration_20261126_190032_orders from './20261126_190032_orders';
import * as migration_20261126_192934_kitchen_emails from './20261126_192934_kitchen_emails';
import * as migration_20261126_200802_accounts from './20261126_200802_accounts';
import * as migration_20261126_203700_kitchen_screens from './20261126_203700_kitchen_screens';
import * as migration_20261126_204959_remove_driver_role from './20261126_204959_remove_driver_role';
import * as migration_20261126_205906_two_step_login from './20261126_205906_two_step_login';
import * as migration_20261126_214052_refunds from './20261126_214052_refunds';
import * as migration_20261127_005924_delivery_settings from './20261127_005924_delivery_settings';
import * as migration_20261129_202842_food_safety from './20261129_202842_food_safety';
import * as migration_20261129_212657_staff_training from './20261129_212657_staff_training';
import * as migration_20261130_133723_help_terms_privacy from './20261130_133723_help_terms_privacy';
import * as migration_20261201_232452_homepage_story_reviews from './20261201_232452_homepage_story_reviews';
import * as migration_20261203_235342_nutmeg from './20261203_235342_nutmeg';
import * as migration_20261204_103322_order_steps from './20261204_103322_order_steps';
import * as migration_20261208_170614_delivery_schedule from './20261208_170614_delivery_schedule';
import * as migration_20261219_120000_hot_delivery_fields from './20261219_120000_hot_delivery_fields';
import * as migration_20261220_120000_launch_delivery_settings from './20261220_120000_launch_delivery_settings';
import * as migration_20261221_120000_launch_menu from './20261221_120000_launch_menu';
import * as migration_20261221_130000_launch_admin_settings from './20261221_130000_launch_admin_settings';
import * as migration_20261221_140000_clear_egusi_may_contain from './20261221_140000_clear_egusi_may_contain';
import * as migration_20261221_150000_jollof_shelf_life from './20261221_150000_jollof_shelf_life';
import * as migration_20261228_120000_soup_sizes from './20261228_120000_soup_sizes';
import * as migration_20261230_120000_homepage_story from './20261230_120000_homepage_story';
import * as migration_20261230_130000_slip_wording from './20261230_130000_slip_wording';
import * as migration_20270101_230000_hot_delivery_launch from './20270101_230000_hot_delivery_launch';

export const migrations = [
  {
    up: migration_20261124_232938_initial.up,
    down: migration_20261124_232938_initial.down,
    name: '20261124_232938_initial',
  },
  {
    up: migration_20261126_182438_menu_and_roles.up,
    down: migration_20261126_182438_menu_and_roles.down,
    name: '20261126_182438_menu_and_roles',
  },
  {
    up: migration_20261126_190032_orders.up,
    down: migration_20261126_190032_orders.down,
    name: '20261126_190032_orders',
  },
  {
    up: migration_20261126_192934_kitchen_emails.up,
    down: migration_20261126_192934_kitchen_emails.down,
    name: '20261126_192934_kitchen_emails',
  },
  {
    up: migration_20261126_200802_accounts.up,
    down: migration_20261126_200802_accounts.down,
    name: '20261126_200802_accounts',
  },
  {
    up: migration_20261126_203700_kitchen_screens.up,
    down: migration_20261126_203700_kitchen_screens.down,
    name: '20261126_203700_kitchen_screens',
  },
  {
    up: migration_20261126_204959_remove_driver_role.up,
    down: migration_20261126_204959_remove_driver_role.down,
    name: '20261126_204959_remove_driver_role',
  },
  {
    up: migration_20261126_205906_two_step_login.up,
    down: migration_20261126_205906_two_step_login.down,
    name: '20261126_205906_two_step_login',
  },
  {
    up: migration_20261126_214052_refunds.up,
    down: migration_20261126_214052_refunds.down,
    name: '20261126_214052_refunds',
  },
  {
    up: migration_20261127_005924_delivery_settings.up,
    down: migration_20261127_005924_delivery_settings.down,
    name: '20261127_005924_delivery_settings',
  },
  {
    up: migration_20261129_202842_food_safety.up,
    down: migration_20261129_202842_food_safety.down,
    name: '20261129_202842_food_safety',
  },
  {
    up: migration_20261129_212657_staff_training.up,
    down: migration_20261129_212657_staff_training.down,
    name: '20261129_212657_staff_training',
  },
  {
    up: migration_20261130_133723_help_terms_privacy.up,
    down: migration_20261130_133723_help_terms_privacy.down,
    name: '20261130_133723_help_terms_privacy',
  },
  {
    up: migration_20261201_232452_homepage_story_reviews.up,
    down: migration_20261201_232452_homepage_story_reviews.down,
    name: '20261201_232452_homepage_story_reviews',
  },
  {
    up: migration_20261203_235342_nutmeg.up,
    down: migration_20261203_235342_nutmeg.down,
    name: '20261203_235342_nutmeg',
  },
  {
    up: migration_20261204_103322_order_steps.up,
    down: migration_20261204_103322_order_steps.down,
    name: '20261204_103322_order_steps',
  },
  {
    up: migration_20261208_170614_delivery_schedule.up,
    down: migration_20261208_170614_delivery_schedule.down,
    name: '20261208_170614_delivery_schedule',
  },
  {
    up: migration_20261219_120000_hot_delivery_fields.up,
    down: migration_20261219_120000_hot_delivery_fields.down,
    name: '20261219_120000_hot_delivery_fields',
  },
  {
    up: migration_20261220_120000_launch_delivery_settings.up,
    down: migration_20261220_120000_launch_delivery_settings.down,
    name: '20261220_120000_launch_delivery_settings',
  },
  {
    up: migration_20261221_120000_launch_menu.up,
    down: migration_20261221_120000_launch_menu.down,
    name: '20261221_120000_launch_menu',
  },
  {
    up: migration_20261221_130000_launch_admin_settings.up,
    down: migration_20261221_130000_launch_admin_settings.down,
    name: '20261221_130000_launch_admin_settings',
  },
  {
    up: migration_20261221_140000_clear_egusi_may_contain.up,
    down: migration_20261221_140000_clear_egusi_may_contain.down,
    name: '20261221_140000_clear_egusi_may_contain',
  },
  {
    up: migration_20261221_150000_jollof_shelf_life.up,
    down: migration_20261221_150000_jollof_shelf_life.down,
    name: '20261221_150000_jollof_shelf_life',
  },
  {
    up: migration_20261228_120000_soup_sizes.up,
    down: migration_20261228_120000_soup_sizes.down,
    name: '20261228_120000_soup_sizes',
  },
  {
    up: migration_20261230_120000_homepage_story.up,
    down: migration_20261230_120000_homepage_story.down,
    name: '20261230_120000_homepage_story',
  },
  {
    up: migration_20261230_130000_slip_wording.up,
    down: migration_20261230_130000_slip_wording.down,
    name: '20261230_130000_slip_wording',
  },
  {
    up: migration_20270101_230000_hot_delivery_launch.up,
    down: migration_20270101_230000_hot_delivery_launch.down,
    name: '20270101_230000_hot_delivery_launch',
  },
];
