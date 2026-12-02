// mobile/FifoScreen.js
// serves: REQ-004, REQ-006
// KitchenOps Screen 08: FIFO & Shelf Tracker — pixel-matched to 08_batch_expiry.png

import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  Platform,
  StatusBar,
  Dimensions,
} from 'react-native';
import Icon from './Icon';

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const WASTE_REASONS = [
  { id: 'Expired / Spoiled', icon: 'hourglass' },
  { id: 'Damaged / Dropped', icon: 'box' },
  { id: 'Order Canceled', icon: 'utensils' },
  { id: 'Other Reason', icon: 'note' },
];

export default function FifoScreen({
  stock,
  lotVerified,
  onToggleVerify,
  onConfirmWaste,
  onNavigate,
}) {
  const [wasteSheetOpen, setWasteSheetOpen] = useState(false);
  const [wasteQty, setWasteQty] = useState(1.0);
  const [wasteReason, setWasteReason] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const cream = typeof stock?.cream === 'number' ? stock.cream : 3.5;

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3500);
  };

  const handleOpenWaste = () => {
    setWasteQty(1.0);
    setWasteReason('');
    setWasteSheetOpen(true);
  };

  const handleDecQty = () => {
    setWasteQty((q) => Math.max(0.5, Number((q - 0.5).toFixed(1))));
  };

  const handleIncQty = () => {
    const cap = Math.max(0.5, cream);
    setWasteQty((q) => Math.min(cap, Number((q + 0.5).toFixed(1))));
  };

  const handleConfirmWaste = () => {
    if (!wasteReason) return;
    if (onConfirmWaste) {
      onConfirmWaste(wasteQty, wasteReason);
    }
    setWasteSheetOpen(false);
    showToast(`Waste logged: -${wasteQty.toFixed(1)} L Cooking Cream (${wasteReason})`);
  };

  const handleVerifyPress = () => {
    const nextState = !lotVerified;
    if (onToggleVerify) {
      onToggleVerify();
    }
    showToast(
      nextState
        ? 'Lot #LOT-8821 verified sound and marked ready for FIFO service.'
        : 'Verification cleared for Lot #LOT-8821.'
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>STORAGE AUDIT</Text>
            <Text style={styles.title}>FIFO & Shelf Tracker</Text>
          </View>
          <TouchableOpacity
            style={styles.headerLink}
            onPress={() => onNavigate && onNavigate('stock')}
            activeOpacity={0.7}
          >
            <Text style={styles.headerLinkText}>Inventory</Text>
          </TouchableOpacity>
        </View>

        {/* Top Warning / Verified Banner */}
        <View style={[styles.warningBanner, lotVerified && styles.verifiedBanner]}>
          <Icon
            name={lotVerified ? 'check' : 'warn'}
            size={20}
            color={lotVerified ? '#166534' : '#991B1B'}
            style={{ marginTop: 2 }}
          />
          <Text style={[styles.warningText, lotVerified && styles.verifiedBannerText]}>
            {lotVerified
              ? 'Lot #LOT-8821 verified sound for shift service. Prioritized for FIFO use.'
              : 'Lot #LOT-8821 expires in 36 hours. Prioritize immediately.'}
          </Text>
        </View>

        {/* Cooking Cream Priority #1 Card (Red Left Strip -> Green once verified) */}
        <View style={[styles.batchCard, lotVerified ? styles.leftStripGreen : styles.leftStripRed]}>
          <Text style={styles.cardTitle}>Cooking Cream 35% (1L Brick)</Text>

          <View style={styles.pillRow}>
            <View style={styles.amberPill}>
              <Icon name="diamond" size={10} color="#92400E" />
              <Text style={styles.amberPillText}>FIFO Priority #1</Text>
            </View>
            {lotVerified && (
              <View style={styles.greenPill}>
                <Icon name="check" size={12} color="#166534" />
                <Text style={styles.greenPillText}>Verified Sound</Text>
              </View>
            )}
          </View>

          <Text style={styles.cardMeta}>
            Lot #LOT-8821 · Exp: Tomorrow 23:59 · Stock: {cream.toFixed(2)} L
          </Text>

          <View style={styles.darkLocationPill}>
            <Icon name="pin" size={14} color="#FFFFFF" />
            <Text style={styles.darkLocationText}>Walk-in Chiller A · Shelf B-03</Text>
          </View>

          <View style={styles.actionStack}>
            <TouchableOpacity
              style={[styles.verifyBtn, lotVerified && styles.verifyBtnDone]}
              onPress={handleVerifyPress}
              activeOpacity={0.8}
            >
              <Icon name="check" size={18} color={lotVerified ? '#FFFFFF' : '#166534'} />
              <Text style={[styles.verifyBtnText, lotVerified && styles.verifyBtnTextDone]}>
                {lotVerified ? 'Verified Sound' : 'Verify Sound'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.wasteBtn}
              onPress={handleOpenWaste}
              activeOpacity={0.8}
            >
              <Icon name="trash" size={18} color="#991B1B" />
              <Text style={styles.wasteBtnText}>Log Waste / Fire</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mozzarella Cheese Card (Amber Left Strip) */}
        <View style={[styles.batchCard, styles.leftStripAmber]}>
          <Text style={styles.cardTitle}>Mozzarella Cheese (Block)</Text>
          <View style={styles.pillRow}>
            <View style={styles.amberPill}>
              <Icon name="diamond" size={10} color="#92400E" />
              <Text style={styles.amberPillText}>44h Remaining</Text>
            </View>
          </View>
          <View style={styles.darkLocationPill}>
            <Icon name="pin" size={14} color="#FFFFFF" />
            <Text style={styles.darkLocationText}>Shelf A-01</Text>
          </View>
        </View>

        {/* Rigatoni Pasta Card (Green Left Strip) */}
        <View style={[styles.batchCard, styles.leftStripGreen]}>
          <View style={styles.safeTopRow}>
            <Text style={[styles.cardTitle, { flex: 1 }]}>Rigatoni Pasta</Text>
            <View style={styles.greenPill}>
              <Icon name="check" size={12} color="#166534" />
              <Text style={styles.greenPillText}>{'Safe (>30d)'}</Text>
            </View>
          </View>
          <View style={styles.darkLocationPill}>
            <Icon name="pin" size={14} color="#FFFFFF" />
            <Text style={styles.darkLocationText}>Shelf D-12</Text>
          </View>
        </View>

        {/* Back to Dashboard Pill */}
        <TouchableOpacity
          style={styles.backDashPill}
          onPress={() => onNavigate && onNavigate('dashboard')}
          activeOpacity={0.8}
        >
          <Icon name="tab_dashboard" size={18} color="#334155" />
          <Text style={styles.backDashText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Toast Notification */}
      {toastMsg ? (
        <View style={styles.toastBox}>
          <Icon name="check" size={18} color="#16A34A" />
          <Text style={styles.toastText}>{toastMsg}</Text>
        </View>
      ) : null}

      {/* Log Waste Bottom Sheet Modal (Custom Sheet — no AlertDialog) */}
      <Modal
        visible={wasteSheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setWasteSheetOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sheetBox}>
            <View style={styles.sheetGrabber} />
            <Text style={styles.sheetTitle}>Log Waste / Fire</Text>
            <Text style={styles.sheetSub}>Cooking Cream 35% · Lot #LOT-8821</Text>

            <Text style={styles.sheetLabel}>Quantity wasted</Text>
            <View style={styles.stepperRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={handleDecQty}
                accessibilityLabel="Decrease quantity"
              >
                <Icon name="minus" size={24} color="#1A202C" />
              </TouchableOpacity>
              <View style={styles.stepDisplay}>
                <Text style={styles.stepValue}>{wasteQty.toFixed(1)} L</Text>
              </View>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={handleIncQty}
                accessibilityLabel="Increase quantity"
              >
                <Icon name="plus" size={24} color="#1A202C" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sheetLabel}>Reason</Text>
            <View style={styles.reasonGrid}>
              {WASTE_REASONS.map((r) => {
                const selected = wasteReason === r.id;
                return (
                  <TouchableOpacity
                    key={r.id}
                    style={[styles.reasonChip, selected && styles.reasonChipSelected]}
                    onPress={() => setWasteReason(r.id)}
                    activeOpacity={0.8}
                  >
                    <Icon name={r.icon} size={18} color={selected ? '#991B1B' : '#1A202C'} />
                    <Text
                      style={[styles.reasonText, selected && styles.reasonTextSelected]}
                      numberOfLines={2}
                    >
                      {r.id}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.confirmWasteBtn, !wasteReason && styles.confirmWasteBtnDisabled]}
              onPress={handleConfirmWaste}
              disabled={!wasteReason}
              activeOpacity={0.85}
            >
              <Text
                style={[styles.confirmWasteText, !wasteReason && styles.confirmWasteTextDisabled]}
              >
                Confirm Waste Entry
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelSheetBtn}
              onPress={() => setWasteSheetOpen(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelSheetText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingBottom: 140 + androidNavInset,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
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
  headerLink: {
    minHeight: 48,
    justifyContent: 'center',
    paddingLeft: 12,
  },
  headerLinkText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#2F3B52',
  },

  // Top Warning
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
    padding: 14,
  },
  warningText: {
    flex: 1,
    fontSize: 14.5,
    color: '#991B1B',
    lineHeight: 20,
    fontWeight: '500',
  },
  verifiedBanner: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  verifiedBannerText: {
    color: '#166534',
    fontWeight: '600',
  },

  // Batch Cards
  batchCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderLeftWidth: 3.5,
    padding: 18,
    gap: 12,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  leftStripRed: {
    borderLeftColor: '#DC2626',
  },
  leftStripAmber: {
    borderLeftColor: '#CA8A04',
  },
  leftStripGreen: {
    borderLeftColor: '#16A34A',
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 22,
  },
  pillRow: {
    flexDirection: 'row',
  },
  amberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
  },
  amberPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#92400E',
  },
  greenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  greenPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#166534',
  },
  safeTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  cardMeta: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  darkLocationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#2F3B52',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  darkLocationText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // Right-aligned stacked action buttons (both >= 48dp)
  actionStack: {
    alignItems: 'flex-end',
    gap: 10,
    marginTop: 4,
  },
  verifyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 250, 252, 0.92)',
    borderWidth: 1.5,
    borderColor: '#16A34A',
  },
  verifyBtnDone: {
    backgroundColor: '#15803D',
    borderColor: '#15803D',
  },
  verifyBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#166534',
  },
  verifyBtnTextDone: {
    color: '#FFFFFF',
  },
  wasteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 250, 252, 0.92)',
    borderWidth: 1.5,
    borderColor: '#DC2626',
  },
  wasteBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#991B1B',
  },

  // Back to Dashboard
  backDashPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    marginTop: 4,
  },
  backDashText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },

  // Toast
  toastBox: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 76 + androidNavInset,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderLeftWidth: 4,
    borderLeftColor: '#16A34A',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  toastText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1A202C',
  },

  // Waste Bottom Sheet Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    justifyContent: 'flex-end',
  },
  sheetBox: {
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24 + androidNavInset,
    gap: 12,
  },
  sheetGrabber: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A202C',
  },
  sheetSub: {
    fontSize: 14,
    color: '#475569',
    marginTop: -6,
  },
  sheetLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
    marginTop: 4,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDisplay: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#EEF2F6',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepValue: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1A202C',
  },
  reasonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  reasonChip: {
    width: '48%',
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: '#EEF2F6',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  reasonChipSelected: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#DC2626',
  },
  reasonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    flexShrink: 1,
  },
  reasonTextSelected: {
    color: '#991B1B',
  },
  confirmWasteBtn: {
    backgroundColor: '#B03A3A',
    minHeight: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  confirmWasteBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  confirmWasteText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  confirmWasteTextDisabled: {
    color: '#94A3B8',
  },
  cancelSheetBtn: {
    backgroundColor: '#F8FAFC',
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelSheetText: {
    color: '#334155',
    fontSize: 14.5,
    fontWeight: '600',
  },
});
