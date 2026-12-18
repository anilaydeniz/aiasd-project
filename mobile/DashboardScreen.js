// mobile/DashboardScreen.js
// serves: REQ-002, REQ-003, REQ-004, REQ-005, REQ-006
// KitchenOps Screen 03: Active Station Dashboard — updated per Dashboard_Degisiklik_Notu.md

import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  ScrollView,
  RefreshControl,
  Modal,
  TextInput,
  Platform,
  StatusBar,
  Dimensions,
  Keyboard,
  LayoutAnimation,
  UIManager,
  Linking,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';
import Icon from './Icon';

const PRIVACY_POLICY_URL = 'https://gist.github.com/anilaydeniz/ff1dca5760ba44e8fac1f76f95a636de';
const APP_VERSION_LABEL = '1.0.12 (14)';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const CHEF_NAME_STORAGE_KEY = '@kitchenops_chef_first_name';
const AI_CONSENT_STORAGE_KEY = '@kitchenops_ai_consent';

const screenW = Dimensions.get('window').width;
const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const ZONES = [
  { id: 0, name: 'Walk-in Chiller', icon: 'chiller', color: '#0D9488', badge: '+4°C' },
  { id: 1, name: 'Dry Pantry', icon: 'pantry', color: '#D97706', badge: 'Ambient' },
  { id: 2, name: 'Deep Freezer', icon: 'freezer', color: '#1E3A8A', badge: '-18°C' },
];

// Dynamic shift label computed from device clock every time Dashboard opens
function getCurrentShiftLabel() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour <= 10) return 'Breakfast Prep Service';
  if (hour >= 11 && hour <= 15) return 'Lunch Prep Service';
  if (hour >= 16 && hour <= 22) return 'Dinner Prep Service';
  return 'Night Prep Service';
}

// Keep only letters (including Turkish), spaces, apostrophe, and hyphen; strip leading space
function sanitizeNameInput(raw) {
  const cleaned = String(raw || '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿĀ-žÇĞİÖŞÜçğıöşü '\-]/g, '');
  return cleaned.replace(/^\s+/, '');
}

function countLetters(str) {
  const matches = String(str || '').match(/[A-Za-zÀ-ÖØ-öø-ÿĀ-žÇĞİÖŞÜçğıöşü]/g);
  return matches ? matches.length : 0;
}

const ACCORDION_ANIM = {
  duration: 250,
  create: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
  update: {
    type: LayoutAnimation.Types.easeInEaseOut,
  },
  delete: {
    type: LayoutAnimation.Types.easeInEaseOut,
    property: LayoutAnimation.Properties.opacity,
  },
};

export default function DashboardScreen({
  stock,
  lotDone,
  receivedDone,
  onRefreshStock,
  onNavigate,
  onLogout,
  onAccountDeleted,
}) {
  const [selectedZone, setSelectedZone] = useState(0);
  const [zoneOpen, setZoneOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [shiftLabel, setShiftLabel] = useState(getCurrentShiftLabel);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // First-login chef name state (persisted in AsyncStorage, never cleared on logout)
  const [chefName, setChefName] = useState('');
  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [modalKbPad, setModalKbPad] = useState(0);
  const nameInputRef = useRef(null);

  useEffect(() => {
    setShiftLabel(getCurrentShiftLabel());
    let active = true;
    let timer = null;

    AsyncStorage.getItem(CHEF_NAME_STORAGE_KEY)
      .then((saved) => {
        if (!active) return;
        const trimmed = (saved || '').trim();
        if (trimmed) {
          setChefName(trimmed);
        } else {
          timer = setTimeout(() => {
            if (active) setNameModalVisible(true);
          }, 250);
        }
      })
      .catch(() => {
        if (!active) return;
        timer = setTimeout(() => {
          if (active) setNameModalVisible(true);
        }, 250);
      });

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const showEv = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEv = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const onShow = Keyboard.addListener(showEv, (e) => {
      const kbH = e?.endCoordinates?.height || 0;
      setModalKbPad(kbH > 0 ? kbH : 0);
    });
    const onHide = Keyboard.addListener(hideEv, () => {
      setModalKbPad(0);
    });
    return () => {
      onShow.remove();
      onHide.remove();
    };
  }, []);

  const setZoneOpenAnimated = (next) => {
    LayoutAnimation.configureNext(ACCORDION_ANIM);
    setZoneOpen(next);
  };

  const setAlertsOpenAnimated = (next) => {
    LayoutAnimation.configureNext(ACCORDION_ANIM);
    setAlertsOpen(next);
  };

  const handleSaveName = async () => {
    let cleaned = nameInput.trim().replace(/^chef\s+/i, '').trim();
    if (countLetters(cleaned) < 2) {
      if (nameInputRef.current) {
        nameInputRef.current.focus();
      }
      return;
    }
    const formatted = cleaned.charAt(0).toLocaleUpperCase('tr-TR') + cleaned.slice(1);
    setChefName(formatted);
    setNameModalVisible(false);
    Keyboard.dismiss();
    try {
      await AsyncStorage.setItem(CHEF_NAME_STORAGE_KEY, formatted);
    } catch {
      // Non-fatal storage fallback
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteError('');
    try {
      const res = await api('POST', '/auth/delete-account');
      if (res.status >= 400 && res.status !== 401) {
        setDeleteError(res.data?.detail || 'Could not delete account right now. Please try again.');
        setDeletingAccount(false);
        return;
      }
      try {
        await AsyncStorage.removeItem(CHEF_NAME_STORAGE_KEY);
        await AsyncStorage.removeItem(AI_CONSENT_STORAGE_KEY);
      } catch {
        // Non-fatal local cleanup
      }
      setDeleteModalVisible(false);
      setDeletingAccount(false);
      if (onAccountDeleted) {
        onAccountDeleted();
      } else if (onLogout) {
        onLogout();
      }
    } catch {
      setDeleteError('Network error while deleting account. Please try again.');
      setDeletingAccount(false);
    }
  };

  const pasta = typeof stock?.pasta === 'number' ? stock.pasta : 50.0;
  const sauce = typeof stock?.sauce === 'number' ? stock.sauce : 30.0;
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
      fill: pct(pasta, 50),
      critical: false,
    },
    {
      key: 'sauce',
      name: 'Tomato Sauce',
      sub: 'Walk-in Chiller',
      val: sauce.toFixed(2),
      unit: 'kg',
      fill: pct(sauce, 30),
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

  const closeZoneIfOpen = () => {
    if (zoneOpen) setZoneOpenAnimated(false);
  };

  const handlePullRefresh = async () => {
    if (!onRefreshStock) return;
    setRefreshing(true);
    try {
      await onRefreshStock();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handlePullRefresh} />
        }
      >
        <Pressable style={styles.pressableContent} onPress={closeZoneIfOpen}>
          {/* 1. Top Header */}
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
                onPress={() => {
                  closeZoneIfOpen();
                  if (onLogout) onLogout();
                }}
                accessibilityLabel="Log out"
                activeOpacity={0.7}
              >
                <Icon name="out" size={22} color="#2F3B52" />
              </TouchableOpacity>
            </View>
          </View>

          {/* 2. Chef Pill (non-interactive, 32 dp height, #F3F6FA 80%, no border/shadow) */}
          <View style={styles.chefPill}>
            <Icon name="pin" size={16} color="#3F4D63" />
            {chefName ? (
              <View style={styles.chefTextRow}>
                <Text style={styles.chefNamePart} numberOfLines={1} ellipsizeMode="tail">
                  {`Chef ${chefName}`}
                </Text>
                <Text style={styles.chefShiftPart} numberOfLines={1}>
                  {` · Shift: ${shiftLabel}`}
                </Text>
              </View>
            ) : (
              <Text style={styles.chefShiftPart} numberOfLines={1}>
                {`Chef · Shift: ${shiftLabel}`}
              </Text>
            )}
          </View>

          {/* 3 & 4. Current Storage Zone Label + Accordion Card */}
          <View style={styles.zoneSection}>
            <Text style={styles.zoneLabel}>Current Storage Zone · Central Kitchen</Text>
            <View style={styles.zoneCard}>
              <TouchableOpacity
                style={styles.zoneHeader}
                onPress={() => setZoneOpenAnimated(!zoneOpen)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ expanded: zoneOpen }}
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
                <View>
                  <View style={styles.zoneDivider} />
                  <View style={styles.zoneAccordionBody}>
                    {ZONES.map((z) => {
                      const isSel = z.id === selectedZone;
                      return (
                        <TouchableOpacity
                          key={z.id}
                          style={[styles.zoneOption, isSel && styles.zoneOptionSelected]}
                          onPress={() => {
                            setSelectedZone(z.id);
                            setZoneOpenAnimated(false);
                          }}
                          activeOpacity={0.75}
                        >
                          <View style={[styles.zoneIconBox, { backgroundColor: z.color }]}>
                            <Icon name={z.icon} size={18} color="#FFFFFF" />
                          </View>
                          <Text style={styles.zoneOptionText}>{z.name}</Text>
                          <View style={styles.zoneOptionRight}>
                            <View style={styles.zoneBadgeOption}>
                              <Text style={styles.zoneBadgeText}>{z.badge}</Text>
                            </View>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* 5. Kitchen Operational Alerts Accordion */}
          <View style={styles.alertsSection}>
            {activeAlerts.length > 0 ? (
              <View style={styles.alertsCard}>
                <TouchableOpacity
                  style={styles.alertsSummary}
                  onPress={() => {
                    closeZoneIfOpen();
                    setAlertsOpenAnimated(!alertsOpen);
                  }}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: alertsOpen }}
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
          </View>

          {/* 6. Two Large Action Cards */}
          <View style={styles.actionGrid}>
            <TouchableOpacity
              style={[styles.actionCard, styles.actionCardPrimary]}
              onPress={() => {
                closeZoneIfOpen();
                if (onNavigate) onNavigate('prep');
              }}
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
              onPress={() => {
                closeZoneIfOpen();
                if (onNavigate) onNavigate('receiving');
              }}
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

          {/* 7. Pantry Stock Glance */}
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Pantry Stock Glance</Text>
              <TouchableOpacity
                style={styles.viewAllBtn}
                onPress={() => {
                  closeZoneIfOpen();
                  if (onNavigate) onNavigate('stock');
                }}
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
                  onPress={() => {
                    closeZoneIfOpen();
                    if (onNavigate) onNavigate(item.critical ? 'order' : 'stock');
                  }}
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

          {/* 8. Kitchen Management 2x2 Grid */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { marginBottom: 10 }]}>Kitchen Management</Text>
            <View style={styles.mgmtGrid}>
              <TouchableOpacity
                style={styles.mgmtCard}
                onPress={() => {
                  closeZoneIfOpen();
                  if (onNavigate) onNavigate('stock');
                }}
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
                onPress={() => {
                  closeZoneIfOpen();
                  if (onNavigate) onNavigate('fifo');
                }}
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
                onPress={() => {
                  closeZoneIfOpen();
                  if (onNavigate) onNavigate('order');
                }}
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
                onPress={() => {
                  closeZoneIfOpen();
                  if (onNavigate) onNavigate('audit');
                }}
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

          {/* 9. Privacy Policy & Delete Account Single Glass Card (2_Dashboard_Privacy_Delete.png) */}
          <View style={styles.accountLegalCard}>
            <TouchableOpacity
              style={styles.accountLegalRow}
              onPress={() => {
                closeZoneIfOpen();
                Linking.openURL(PRIVACY_POLICY_URL);
              }}
              activeOpacity={0.75}
            >
              <Icon name="shield" size={20} color="#1A202C" />
              <Text style={styles.privacyRowText}>Privacy Policy</Text>
              <View style={styles.rowChevRight}>
                <Icon name="chev" size={16} color="#334155" />
              </View>
            </TouchableOpacity>

            <View style={styles.accountLegalDivider} />

            <TouchableOpacity
              style={styles.accountLegalRow}
              onPress={() => {
                closeZoneIfOpen();
                setDeleteError('');
                setDeleteModalVisible(true);
              }}
              activeOpacity={0.75}
            >
              <Icon name="trash" size={20} color="#991B1B" />
              <Text style={styles.deleteRowText}>Delete Account</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.appVersionFooter}>v{APP_VERSION_LABEL}</Text>
        </Pressable>
      </ScrollView>

      {/* Account Deletion Bottom Glass Sheet (3_Hesap_Silme_Onayi.png) */}
      <Modal
        visible={deleteModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => {
          if (!deletingAccount) setDeleteModalVisible(false);
        }}
      >
        <Pressable
          style={styles.deleteBackdrop}
          onPress={() => {
            if (!deletingAccount) setDeleteModalVisible(false);
          }}
        >
          <Pressable style={styles.deleteSheet} onPress={() => {}}>
            <View style={styles.deleteGrabber} />
            <View style={styles.deleteHeaderRow}>
              <View style={styles.deleteIconBox}>
                <Icon name="trash" size={24} color="#991B1B" />
              </View>
              <Text style={styles.deleteTitle}>Delete account?</Text>
            </View>
            <Text style={styles.deleteBody}>
              Your sign-in will be removed from this device and a deletion request will be sent for
              your account data, including usage and report records.
            </Text>
            <View style={styles.deleteWarnPill}>
              <Icon name="warn" size={20} color="#991B1B" />
              <Text style={styles.deleteWarnText}>This cannot be undone.</Text>
            </View>
            {deleteError ? <Text style={styles.deleteErrorText}>{deleteError}</Text> : null}
            <View style={styles.deleteActionsRow}>
              <TouchableOpacity
                style={styles.deleteCancelBtn}
                onPress={() => setDeleteModalVisible(false)}
                disabled={deletingAccount}
                activeOpacity={0.8}
              >
                <Text style={styles.deleteCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.deleteConfirmBtn}
                onPress={handleConfirmDeleteAccount}
                disabled={deletingAccount}
                activeOpacity={0.85}
              >
                {deletingAccount ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.deleteConfirmText}>Delete Account</Text>
                )}
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* First-Login Mandatory First Name Bottom Sheet (ad_penceresi.png) */}
      <Modal
        visible={nameModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => { }}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.nameSheet,
              {
                paddingBottom:
                  modalKbPad > 0
                    ? modalKbPad + 20
                    : Math.max(28, androidNavInset + 16),
              },
            ]}
          >
            <View style={styles.sheetGrabber} />
            <Text style={styles.sheetTitle}>Welcome to KitchenOps</Text>
            <Text style={styles.sheetLabel}>First name</Text>
            <TextInput
              ref={nameInputRef}
              style={styles.sheetInput}
              placeholder="Please enter your first name"
              placeholderTextColor="#64748B"
              value={nameInput}
              onChangeText={(txt) => setNameInput(sanitizeNameInput(txt))}
              maxLength={24}
              autoFocus
              autoCapitalize="words"
              autoCorrect={false}
              textContentType="givenName"
              autoComplete="name-given"
              returnKeyType="done"
              onSubmitEditing={handleSaveName}
            />
            <TouchableOpacity
              style={styles.sheetContinueBtn}
              onPress={handleSaveName}
              activeOpacity={0.85}
            >
              <Text style={styles.sheetContinueText}>Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingBottom: 140 + androidNavInset,
  },
  pressableContent: {
    flex: 1,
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

  // 2. Chef Pill (32 dp height, #F3F6FA 80%, no border/shadow, left-aligned, single-line)
  chefPill: {
    alignSelf: 'flex-start',
    maxWidth: screenW - 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 246, 250, 0.80)',
    paddingLeft: 10,
    paddingRight: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    elevation: 0,
  },
  chefTextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  chefNamePart: {
    fontSize: 14,
    fontWeight: '400',
    color: '#3F4D63',
    flexShrink: 1,
  },
  chefShiftPart: {
    fontSize: 14,
    fontWeight: '400',
    color: '#3F4D63',
    flexShrink: 0,
  },

  // 3 & 4. Storage Zone Accordion (single glass card, elevation 0 on Android -> zero inner white box)
  zoneSection: {
    marginTop: 16,
  },
  zoneLabel: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#334155',
    marginBottom: 8,
  },
  zoneCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.86)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(203, 213, 225, 0.90)',
    overflow: 'hidden',
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: Platform.OS === 'ios' ? 0.06 : 0,
    shadowRadius: 8,
    elevation: 0,
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    minHeight: 54,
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
  zoneBadgeOption: {
    backgroundColor: '#EEF2F6',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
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
  zoneDivider: {
    height: 1,
    backgroundColor: 'rgba(203, 213, 225, 0.70)',
    marginHorizontal: 12,
  },
  zoneAccordionBody: {
    paddingTop: 4,
    paddingHorizontal: 8,
    paddingBottom: 8,
    gap: 2,
  },
  zoneOption: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 8,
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

  // 5. Alerts Accordion (elevation 0 on Android -> zero inner white box)
  alertsSection: {
    marginTop: 16,
  },
  alertsCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.86)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: Platform.OS === 'ios' ? 0.06 : 0,
    shadowRadius: 8,
    elevation: 0,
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

  // 6. Action Cards (primary opaque keeps subtle elevation; glass card uses elevation 0 -> zero inner box)
  actionGrid: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  actionCard: {
    flex: 1,
    minHeight: 168,
    borderRadius: 20,
    padding: 16,
    justifyContent: 'space-between',
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 12,
  },
  actionCardPrimary: {
    backgroundColor: '#2F3B52',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    shadowOpacity: 0.12,
    elevation: 3,
  },
  actionCardGlass: {
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderWidth: 1,
    borderColor: '#B8C4D4',
    shadowOpacity: Platform.OS === 'ios' ? 0.08 : 0,
    elevation: 0,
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

  // 7. Pantry Stock Glance
  sectionBlock: {
    marginTop: 18,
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
    elevation: 0,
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

  // 8. Kitchen Management Grid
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
    elevation: 0,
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

  // First-Login Mandatory First Name Bottom Sheet (ad_penceresi.png)
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.22)',
    justifyContent: 'flex-end',
  },
  nameSheet: {
    backgroundColor: 'rgba(241, 245, 249, 0.94)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.90)',
    paddingTop: 12,
    paddingHorizontal: 20,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: Platform.OS === 'ios' ? 0.12 : 0,
    shadowRadius: 14,
    elevation: 0,
  },
  sheetGrabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A202C',
    marginBottom: 14,
  },
  sheetLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  sheetInput: {
    height: 52,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#1A202C',
    marginBottom: 14,
  },
  sheetContinueBtn: {
    height: 54,
    borderRadius: 16,
    backgroundColor: '#2F3B52',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetContinueText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // 9. Privacy Policy & Delete Account Glass Card (2_Dashboard_Privacy_Delete.png)
  accountLegalCard: {
    marginTop: 18,
    backgroundColor: 'rgba(243, 246, 250, 0.84)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
    elevation: 0,
  },
  accountLegalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 18,
    gap: 12,
  },
  privacyRowText: {
    fontSize: 15.5,
    fontWeight: '500',
    color: '#1A202C',
  },
  deleteRowText: {
    fontSize: 15.5,
    fontWeight: '500',
    color: '#991B1B',
  },
  rowChevRight: {
    marginLeft: 'auto',
  },
  accountLegalDivider: {
    height: 1,
    backgroundColor: 'rgba(203, 213, 225, 0.75)',
    marginHorizontal: 16,
  },
  appVersionFooter: {
    marginTop: 14,
    fontSize: 13,
    fontWeight: '400',
    color: '#334155',
    textAlign: 'center',
  },

  // Delete Account Bottom Glass Sheet (2_Hesap_Silme_Onayi.png)
  deleteBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'flex-end',
  },
  deleteSheet: {
    backgroundColor: 'rgba(241, 245, 249, 0.94)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#CBD5E1',
    paddingTop: 12,
    paddingHorizontal: 22,
    paddingBottom: 24 + androidNavInset,
    elevation: 0,
  },
  deleteGrabber: {
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#94A3B8',
    alignSelf: 'center',
    marginBottom: 18,
  },
  deleteHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  deleteIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  deleteBody: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: '#334155',
  },
  deleteWarnPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(254, 226, 226, 0.80)',
  },
  deleteWarnText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#991B1B',
  },
  deleteErrorText: {
    fontSize: 12.5,
    color: '#991B1B',
    marginTop: 10,
    fontWeight: '500',
  },
  deleteActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  deleteCancelBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  deleteConfirmBtn: {
    flex: 1.3,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#B83232',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteConfirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
