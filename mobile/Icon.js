// mobile/Icon.js
// KitchenOps unified vector/asset icon renderer
// Replaces all text glyphs and emojis with clean, hardware-accelerated transparent vector PNGs

import React from 'react';
import { Image, StyleSheet } from 'react-native';

const ICON_MAP = {
  mail: require('./assets/icons/ikon_mail.png'),
  back: require('./assets/icons/ikon_back.png'),
  refresh: require('./assets/icons/ikon_refresh.png'),
  undo: require('./assets/icons/ikon_undo.png'),
  check: require('./assets/icons/ikon_check.png'),
  arrow: require('./assets/icons/ikon_arrow.png'),
  arrow_ne: require('./assets/icons/ikon_arrow_ne.png'),
  box: require('./assets/icons/ikon_box.png'),
  stock: require('./assets/icons/tab_stock.png'),
  plus: require('./assets/icons/ikon_plus.png'),
  minus: require('./assets/icons/ikon_minus.png'),
  diamond: require('./assets/icons/ikon_diamond.png'),
  triangle: require('./assets/icons/ikon_triangle.png'),
  warn: require('./assets/icons/ikon_warn.png'),
  clock: require('./assets/icons/ikon_clock.png'),
  chat: require('./assets/icons/ikon_chat.png'),
  revert_badge: require('./assets/icons/ikon_revert_badge.png'),
  out: require('./assets/icons/ikon_out.png'),
  chiller: require('./assets/icons/ikon_chiller.png'),
  pantry: require('./assets/icons/ikon_pantry.png'),
  freezer: require('./assets/icons/ikon_freezer.png'),
  chd: require('./assets/icons/ikon_chd.png'),
  chev: require('./assets/icons/ikon_chev.png'),
  pin: require('./assets/icons/ikon_pin.png'),
  prep: require('./assets/icons/ikon_prep.png'),
  truck: require('./assets/icons/ikon_truck.png'),
  ban: require('./assets/icons/ikon_ban.png'),
  down: require('./assets/icons/ikon_down.png'),
  hourglass: require('./assets/icons/ikon_hourglass.png'),
  orders2: require('./assets/icons/ikon_orders2.png'),
  search: require('./assets/icons/ikon_search.png'),
  cam: require('./assets/icons/ikon_cam.png'),
  trash: require('./assets/icons/ikon_trash.png'),
  shield: require('./assets/icons/ikon_shield.png'),
  x: require('./assets/icons/ikon_x.png'),
  utensils: require('./assets/icons/ikon_utensils.png'),
  note: require('./assets/icons/ikon_note.png'),
  barcode: require('./assets/icons/ikon_barcode.png'),
  tab_dashboard: require('./assets/icons/tab_dashboard.png'),
  tab_stock: require('./assets/icons/tab_stock.png'),
  tab_prep: require('./assets/icons/tab_prep.png'),
  tab_audit: require('./assets/icons/tab_audit.png'),
  tab_ai_chat: require('./assets/icons/tab_ai_chat.png'),
  chat_send: require('./assets/icons/chat_send.png'),
  ai_quota: require('./assets/icons/ai_kota_rozeti.png'),
  flag: require('./assets/icons/chat_report_bayrak.png'),
  alert: require('./assets/icons/chat_report_unlem.png'),
};

export default function Icon({ name, size = 20, color, style }) {
  const source = ICON_MAP[name];
  if (!source) return null;

  const isPrecolored = name === 'revert_badge';

  return (
    <Image
      source={source}
      style={[
        { width: size, height: size },
        color && !isPrecolored ? { tintColor: color } : null,
        style,
      ]}
      resizeMode="contain"
    />
  );
}

const styles = StyleSheet.create({});
