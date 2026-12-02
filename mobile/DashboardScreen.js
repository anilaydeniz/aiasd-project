// mobile/DashboardScreen.js
// serves: REQ-002, REQ-003, REQ-004, REQ-005, REQ-006
// KitchenOps Screen 03: Active Station Dashboard — pixel-matched to 03_home.png

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Dimensions,
} from 'react-native';
import Icon from './Icon';

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const ZONES = [
  { id: 0, name: 'Walk-in Chiller', icon: 'chiller', color: '#0D9488', badge: '+4°C' },
  { id: 1, name: 'Dry Pantry', icon: 'pantry', color: '#D97706', badge: 'Ambient' },
  { id: 2, name: 'Deep Freezer', icon: 'freezer', color: '#1E3A8A', badge: '-18°C' },
];

export default function DashboardScreen({
  stock,
  lotDone,
  receivedDone,
  onNavigate,
  onLogout,
}) {
  const [selectedZone, setSelectedZone] = useState(0);
  const [zoneOpen, setZoneOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const pasta = typeof stock?.pasta === 'number' ? stock.pasta : 14.5;
  const sauce = typeof stock?.sauce === 'number' ? stock.sauce : 8.2;
  const cream = typeof stock?.cream === 'number' ? stock.cream : 3.5;

  const zone = ZONES[selectedZone] || ZONES[0];

  const activeAlerts = [];
  if (!receivedDone) {
    activeAlerts.push({
      id: 'al-1',
      tone: 'red',
      icon: 'ban',
      title: '86 List:',
      body: 'Tomato Sauce depleted for Rigatoni Pomodoro service. Line cooks notified.',
    });
  }
  if (cream < 5) {
    activeAlerts.push({
      id: 'al-2',
      tone: 'amber',
      icon: 'down',
      title: 'Safety Buffer Breach:',
      body: `Cooking Cream 35% is at ${cream.toFixed(2)}L (Below 5.0L threshold).`,
    });
  }
  if (!lotDone) {
    activeAlerts.push({
      id: 'al-3',
      tone: 'yellow',
      icon: 'clock',
      title: 'FIFO 48h Spoilage:',
      body: 'Lot #LOT-8821 (Cooking Cream) expires in 36h. Priority rotation required.',
    });
  }

  const pct = (val, max) => Math.max(0, Math.min(100, Math.round((val / max) * 100)));

  const pantryGlance = [
    {
      key: 'pasta',
      name: 'Rigatoni',
      sub: 'Dry Pantry',
      val: pasta.toFixed(2),
      unit: 'kg',
      fill: pct(pasta, 15),
      critical: false,
    },
    {
      key: 'sauce',
      name: 'Tomato Sauce',
      sub: 'Walk-in Chiller',
      val: sauce.toFixed(2),
      unit: 'kg',
      fill: pct(sauce, 10),
      critical: false,
    },
    {
      key: 'cream',
      name: 'Cooking Cream',
      sub: 'Dairy',
      val: cream.toFixed(2),
      unit: 'L',
      fill: pct(cream, 10),
      critical: cream < 5,
    },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header */}
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.eyebrow}>ACTIVE STATION</Text>
          <Text style={styles.title}>KitchenOps</Text>
        </View>
        <View style={styles.topRight}>
          <View style={styles.onlinePill}>
            <View style={styles.onlineDotOuter}>
              <View style={styles.onlineDotInner} />
            </View>
            <Text style={styles.onlinePillText}>Station Online</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={onLogout}
            accessibilityLabel="Log out"
            activeOpacity={0.7}
          >
            <Icon name="out" size={22} color="#2F3B52" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Current Storage Zone Selector */}
      <View style={styles.zoneSection}>
        <Text style={styles.zoneLabel}>Current Storage Zone · Central Kitchen</Text>
        <TouchableOpacity
          style={styles.zoneButton}
          onPress={() => setZoneOpen((prev) => !prev)}
          activeOpacity={0.8}
        >
          <View style={[styles.zoneIconBox, { backgroundColor: zone.color }]}>
            <Icon name={zone.icon} size={18} color="#FFFFFF" />
          </View>
          <Text style={styles.zoneName} numberOfLines={1}>
            {zone.name}
          </Text>
          <View style={styles.zoneBadge}>
            <Text style={styles.zoneBadgeText}>{zone.badge}</Text>
          </View>
          <View style={[styles.zoneChevron, zoneOpen && styles.chevronRotated]}>
            <Icon name="chd" size={18} color="#334155" />
          </View>
        </TouchableOpacity>

        {zoneOpen && (
          <View style={styles.zoneDropdown}>
            {ZONES.map((z) => {
              const isSel = z.id === selectedZone;
              return (
                <TouchableOpacity
                  key={z.id}
                  style={[styles.zoneOption, isSel && styles.zoneOptionSelected]}
                  onPress={() => {
                    setSelectedZone(z.id);
                    setZoneOpen(false);
                  }}
                >
                  <View style={[styles.zoneIconBox, { backgroundColor: z.color }]}>
                    <Icon name={z.icon} size={18} color="#FFFFFF" />
                  </View>
                  <Text style={styles.zoneOptionText}>{z.name}</Text>
                  <View style={styles.zoneOptionRight}>
                    <View style={styles.zoneBadge}>
                      <Text style={styles.zoneBadgeText}>{z.badge}</Text>
                    </View>
                    {isSel && (
                      <View style={{ marginLeft: 8 }}>
                        <Icon name="check" size={16} color="#2F3B52" />
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.shiftRow}>
          <Icon name="pin" size={16} color="#475569" />
          <Text style={styles.shiftText}>Chef Ahmet · Shift: Lunch Prep Service</Text>
        </View>
      </View>

      {/* Kitchen Operational Alerts Accordion */}
      {activeAlerts.length > 0 ? (
        <View style={styles.alertsCard}>
          <TouchableOpacity
            style={styles.alertsSummary}
            onPress={() => setAlertsOpen((prev) => !prev)}
            activeOpacity={0.75}
          >
            <View style={styles.alertsLeft}>
              <Icon name="warn" size={20} color="#1A202C" />
              <Text style={styles.alertsTitle} numberOfLines={2}>
                {'Kitchen Operational\nAlerts (' + activeAlerts.length + ' Active)'}
              </Text>
            </View>
            <View style={styles.alertsRight}>
              <View style={styles.attentionPill}>
                <Icon name="triangle" size={9} color="#991B1B" />
                <Text style={styles.attentionPillText}>Attention Required</Text>
              </View>
              <View style={[styles.alertChevWrap, alertsOpen && styles.chevronRotated]}>
                <Icon name="chd" size={18} color="#1A202C" />
              </View>
            </View>
          </TouchableOpacity>

          {alertsOpen && (
            <View style={styles.alertsBody}>
              {activeAlerts.map((al) => {
                const toneStyle =
                  al.tone === 'red'
                    ? styles.alertItemRed
                    : al.tone === 'amber'
                    ? styles.alertItemAmber
                    : styles.alertItemYellow;
                const iconColor =
                  al.tone === 'red'
                    ? '#DC2626'
                    : al.tone === 'amber'
                    ? '#EA580C'
                    : '#CA8A04';
                const textColor =
                  al.tone === 'red'
                    ? '#7F1D1D'
                    : al.tone === 'amber'
                    ? '#7C2D12'
                    : '#713F12';
                return (
                  <View key={al.id} style={[styles.alertItem, toneStyle]}>
                    <Icon name={al.icon} size={18} color={iconColor} style={{ marginTop: 2 }} />
                    <Text style={[styles.alertItemText, { color: textColor }]}>
                      <Text style={styles.alertItemBold}>{al.title} </Text>
                      {al.body}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : (
        <View style={styles.healthyBanner}>
          <Icon name="check" size={20} color="#166534" />
          <Text style={styles.healthyBannerText}>
            All Storage Zones Healthy · No Critical Alerts
          </Text>
        </View>
      )}

      {/* Two Large Action Cards */}
      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={[styles.actionCard, styles.actionCardPrimary]}
          onPress={() => onNavigate && onNavigate('prep')}
          activeOpacity={0.85}
        >
          <View style={styles.actionCircleDark}>
            <Icon name="prep" size={26} color="#FFFFFF" />
          </View>
          <Text style={styles.actionTitleLight}>{'Log Prepared\nDishes'}</Text>
          <View style={styles.actionFooter}>
            <Text style={styles.actionSubLight}>Auto Deplete</Text>
            <Icon name="arrow_ne" size={16} color="rgba(255,255,255,0.72)" />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionCard, styles.actionCardGlass]}
          onPress={() => onNavigate && onNavigate('receiving')}
          activeOpacity={0.85}
        >
          <View style={styles.actionCircleLight}>
            <Icon name="truck" size={28} color="#1E2A3F" />
          </View>
          <Text style={styles.actionTitleDark}>{'Receive Inbound\nDelivery'}</Text>
          <View style={styles.actionFooter}>
            <Text style={styles.actionSubDark}>Barcode Intake</Text>
            <Icon name="arrow_ne" size={16} color="#64748B" />
          </View>
        </TouchableOpacity>
      </View>

      {/* Pantry Stock Glance */}
      <View style={styles.sectionBlock}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Pantry Stock Glance</Text>
          <TouchableOpacity
            style={styles.viewAllBtn}
            onPress={() => onNavigate && onNavigate('stock')}
            activeOpacity={0.7}
          >
            <Text style={styles.viewAllText}>View All</Text>
            <Icon name="chev" size={15} color="#2F3B52" />
          </TouchableOpacity>
        </View>

        <View style={styles.glanceRow}>
          {pantryGlance.map((item) => (
            <TouchableOpacity
              key={item.key}
              style={[styles.glanceCard, item.critical && styles.glanceCardCritical]}
              onPress={() => onNavigate && onNavigate(item.critical ? 'order' : 'stock')}
              activeOpacity={0.8}
            >
              {item.critical && (
                <View style={styles.restockPill}>
                  <Icon name="triangle" size={8} color="#991B1B" />
                  <Text style={styles.restockPillText}>Restock</Text>
                </View>
              )}
              <Text style={styles.glanceName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.glanceSub} numberOfLines={1}>
                {item.sub}
              </Text>
              <View style={styles.glanceValRow}>
                <Text style={styles.glanceVal}>{item.val}</Text>
                <Text style={styles.glanceUnit}> {item.unit}</Text>
              </View>
              <View style={styles.glanceBarTrack}>
                <View
                  style={[
                    styles.glanceBarFill,
                    {
                      width: `${item.fill}%`,
                      backgroundColor: item.critical ? '#DC2626' : '#16A34A',
                    },
                  ]}
                />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Kitchen Management 2x2 Grid */}
      <View style={styles.sectionBlock}>
        <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>Kitchen Management</Text>
        <View style={styles.mgmtGrid}>
          <TouchableOpacity
            style={styles.mgmtCard}
            onPress={() => onNavigate && onNavigate('stock')}
            activeOpacity={0.8}
          >
            <View style={styles.mgmtTopRow}>
              <View style={[styles.mgmtIconCircle, { backgroundColor: '#DBEAFE' }]}>
                <Icon name="tab_stock" size={22} color="#1D4ED8" />
              </View>
              <View style={styles.mgmtBadgeNeutral}>
                <Text style={styles.mgmtBadgeNeutralText}>24 Items</Text>
              </View>
            </View>
            <Text style={styles.mgmtTitle}>Live Inventory</Text>
            <Text style={styles.mgmtSub}>Stock levels & quick PO</Text>
            <View style={styles.mgmtGoIcon}>
              <Icon name="arrow_ne" size={14} color="#94A3B8" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mgmtCard}
            onPress={() => onNavigate && onNavigate('fifo')}
            activeOpacity={0.8}
          >
            <View style={styles.mgmtTopRow}>
              <View style={[styles.mgmtIconCircle, { backgroundColor: '#FEF3C7' }]}>
                <Icon name="hourglass" size={22} color="#D97706" />
              </View>
              {lotDone ? (
                <View style={styles.mgmtBadgeGreen}>
                  <Icon name="check" size={10} color="#166534" />
                  <Text style={styles.mgmtBadgeGreenText}>All Clear</Text>
                </View>
              ) : (
                <View style={styles.mgmtBadgeAmber}>
                  <Icon name="diamond" size={9} color="#92400E" />
                  <Text style={styles.mgmtBadgeAmberText}>1 Expiring</Text>
                </View>
              )}
            </View>
            <Text style={styles.mgmtTitle}>FIFO Expiry & Waste</Text>
            <Text style={styles.mgmtSub}>48h shelf & batch alerts</Text>
            <View style={styles.mgmtGoIcon}>
              <Icon name="arrow_ne" size={14} color="#94A3B8" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mgmtCard}
            onPress={() => onNavigate && onNavigate('order')}
            activeOpacity={0.8}
          >
            <View style={styles.mgmtTopRow}>
              <View style={[styles.mgmtIconCircle, { backgroundColor: '#F3E8FF' }]}>
                <Icon name="orders2" size={22} color="#7E22CE" />
              </View>
              {cream < 5 ? (
                <View style={styles.mgmtBadgeAmber}>
                  <Icon name="diamond" size={9} color="#92400E" />
                  <Text style={styles.mgmtBadgeAmberText}>1 Auto-Draft</Text>
                </View>
              ) : (
                <View style={styles.mgmtBadgeNeutral}>
                  <Text style={styles.mgmtBadgeNeutralText}>None Pending</Text>
                </View>
              )}
            </View>
            <Text style={styles.mgmtTitle}>Purchase Orders</Text>
            <Text style={styles.mgmtSub}>Pending supplier orders</Text>
            <View style={styles.mgmtGoIcon}>
              <Icon name="arrow_ne" size={14} color="#94A3B8" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.mgmtCard}
            onPress={() => onNavigate && onNavigate('audit')}
            activeOpacity={0.8}
          >
            <View style={styles.mgmtTopRow}>
              <View style={[styles.mgmtIconCircle, { backgroundColor: '#DCFCE7' }]}>
                <Icon name="tab_audit" size={22} color="#15803D" />
              </View>
              <View style={styles.mgmtBadgeGreen}>
                <View style={styles.liveSmallDot} />
                <Text style={styles.mgmtBadgeGreenText}>Live</Text>
              </View>
            </View>
            <Text style={styles.mgmtTitle}>Movement History & Audit</Text>
            <Text style={styles.mgmtSub}>Full audit trail logs</Text>
            <View style={styles.mgmtGoIcon}>
              <Icon name="arrow_ne" size={14} color="#94A3B8" />
            </View>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingBottom: 140 + androidNavInset,
    gap: 18,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.9,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A202C',
    letterSpacing: -0.4,
    marginTop: 1,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 6,
  },
  onlineDotOuter: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(22, 163, 74, 0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlineDotInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  onlinePillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#166534',
  },
  logoutBtn: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Storage Zone
  zoneSection: {
    gap: 8,
  },
  zoneLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#334155',
  },
  zoneButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    minHeight: 54,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  zoneIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  zoneName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A202C',
  },
  zoneBadge: {
    backgroundColor: '#EEF2F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginLeft: 10,
  },
  zoneBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  zoneChevron: {
    marginLeft: 'auto',
  },
  chevronRotated: {
    transform: [{ rotate: '180deg' }],
  },
  zoneDropdown: {
    backgroundColor: 'rgba(248, 250, 252, 0.98)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 6,
    gap: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
  zoneOption: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  zoneOptionSelected: {
    backgroundColor: '#EFF6FF',
  },
  zoneOptionText: {
    fontSize: 14.5,
    fontWeight: '500',
    color: '#1A202C',
  },
  zoneOptionRight: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
  },
  shiftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  shiftText: {
    fontSize: 13.5,
    color: '#475569',
    fontWeight: '400',
  },

  // Alerts Accordion
  alertsCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  alertsSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 60,
    paddingVertical: 10,
    gap: 8,
  },
  alertsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  alertsTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 18,
    flexShrink: 1,
  },
  alertsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  attentionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 5,
  },
  attentionPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#991B1B',
  },
  alertChevWrap: {
    padding: 2,
  },
  alertsBody: {
    paddingBottom: 14,
    gap: 10,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderLeftWidth: 3,
  },
  alertItemRed: {
    backgroundColor: '#FECACA',
    borderLeftColor: '#DC2626',
  },
  alertItemAmber: {
    backgroundColor: '#FED7AA',
    borderLeftColor: '#EA580C',
  },
  alertItemYellow: {
    backgroundColor: '#FEF9C3',
    borderLeftColor: '#CA8A04',
  },
  alertItemText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 19,
  },
  alertItemBold: {
    fontWeight: '700',
  },
  healthyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#DCFCE7',
    borderRadius: 16,
    padding: 16,
  },
  healthyBannerText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
    flex: 1,
  },

  // Action Cards
  actionGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionCard: {
    flex: 1,
    minHeight: 168,
    borderRadius: 20,
    padding: 16,
    justifyContent: 'space-between',
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
  actionCardPrimary: {
    backgroundColor: '#2F3B52',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  actionCardGlass: {
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderWidth: 1,
    borderColor: '#B8C4D4',
  },
  actionCircleDark: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionCircleLight: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(47, 59, 82, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionTitleLight: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 20,
    marginTop: 14,
  },
  actionTitleDark: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 20,
    marginTop: 14,
  },
  actionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  actionSubLight: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.82)',
    fontWeight: '500',
  },
  actionSubDark: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '500',
  },

  // Pantry Stock Glance
  sectionBlock: {
    gap: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#1A202C',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 48,
    paddingLeft: 8,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2F3B52',
  },
  glanceRow: {
    flexDirection: 'row',
    gap: 8,
  },
  glanceCard: {
    flex: 1,
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 8,
    paddingTop: 12,
    paddingBottom: 14,
    minHeight: 112,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
  },
  glanceCardCritical: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
    paddingTop: 32,
  },
  restockPill: {
    position: 'absolute',
    top: 7,
    right: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(254, 226, 226, 0.95)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  restockPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#991B1B',
  },
  glanceName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1A202C',
  },
  glanceSub: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  glanceValRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 10,
  },
  glanceVal: {
    fontSize: 17.5,
    fontWeight: '700',
    color: '#1A202C',
  },
  glanceUnit: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#475569',
  },
  glanceBarTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3.5,
    backgroundColor: '#CBD5E1',
  },
  glanceBarFill: {
    height: '100%',
  },

  // Kitchen Management Grid
  mgmtGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  mgmtCard: {
    width: '48.2%',
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 12,
    minHeight: 112,
    position: 'relative',
    justifyContent: 'space-between',
  },
  mgmtTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  mgmtIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mgmtBadgeNeutral: {
    backgroundColor: '#CBD5E1',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  mgmtBadgeNeutralText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  mgmtBadgeAmber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  mgmtBadgeAmberText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#92400E',
  },
  mgmtBadgeGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  mgmtBadgeGreenText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#166534',
  },
  liveSmallDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A',
  },
  mgmtTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 17,
  },
  mgmtSub: {
    fontSize: 11.5,
    color: '#475569',
    marginTop: 2,
    paddingRight: 18,
  },
  mgmtGoIcon: {
    position: 'absolute',
    right: 10,
    bottom: 10,
  },
});
