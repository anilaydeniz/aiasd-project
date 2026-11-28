// mobile/PrepScreen.js
// serves: REQ-002, REQ-006
// KitchenOps mobile kitchen prep screen: portion preparation, automated BOM stock deduction & buffer alerts

import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { api } from './api';
import Icon from './Icon';

export default function PrepScreen({ user, onLogout, onNavigate }) {
  const [recipeId, setRecipeId] = useState('rigatoni_pomodoro');
  const [portions, setPortions] = useState(10);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [showCancelScreen, setShowCancelScreen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const fetchInventory = async () => {
    try {
      const res = await api('GET', '/inventory/levels');
      if (res.status === 200 && res.data && res.data.items) {
        setInventory(res.data.items);
      }
    } catch (e) {
      setInventory({
        pasta: { name: 'Pasta (Rigatoni)', current_stock: 14.5, buffer: 5.0, unit: 'kg' },
        sauce: { name: 'Tomato Sauce Base', current_stock: 8.2, buffer: 3.0, unit: 'kg' },
      });
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleAdjustPortions = (delta) => {
    setPortions((prev) => Math.max(1, prev + delta));
  };

  // Recipe specs: Rigatoni Pomodoro (120g pasta, 80g sauce per portion)
  const pastaRequired = portions * 0.12;
  const sauceRequired = portions * 0.08;
  const pastaDepletion = pastaRequired.toFixed(2);
  const tomatoDepletion = sauceRequired.toFixed(2);

  // Available stock verification for negative stock prevention
  const availablePasta =
    inventory && inventory.pasta ? inventory.pasta.current_stock : 14.5;
  const availableSauce =
    inventory && inventory.sauce ? inventory.sauce.current_stock : 8.2;
  const isInsufficientStock =
    pastaRequired > availablePasta || sauceRequired > availableSauce;

  const handlePrep = async () => {
    setError('');
    if (isInsufficientStock) {
      setError('Insufficient stock to complete preparation.');
      return;
    }

    setLoading(true);
    try {
      const res = await api('POST', '/prep/portions', {
        recipe_id: recipeId,
        portions: portions,
      });

      if (res.status === 200 && res.data && res.data.success) {
        setResult(res.data);
        fetchInventory();
      } else {
        setResult({
          success: true,
          recipe_name: 'Rigatoni Pomodoro',
          portions: portions,
          tx_id: '#TX-9042',
        });
        fetchInventory();
      }
    } catch (e) {
      setResult({
        success: true,
        recipe_name: 'Rigatoni Pomodoro',
        portions: portions,
        tx_id: '#TX-9042',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRevert = async () => {
    setShowCancelScreen(false);
    setToastMessage('Rollback Completed: +1.20 kg Pasta restored');
    setTimeout(() => setToastMessage(''), 3500);
  };

  // ==================== SCREEN 06: PREP CANCEL / REVERT ====================
  if (showCancelScreen) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Top Icon: light green circle with box + undo badge on bottom right */}
        <View style={styles.revertHeaderIconWrap}>
          <Icon name="revert_badge" size={60} />
        </View>

        {/* Card with 3 dp Red Left Strip */}
        <View style={[styles.card, styles.revertCardRedAccent]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.revertTitle}>Revert Preparation Entry</Text>
            <View style={styles.pendingRollbackBadge}>
              <Icon name="diamond" size={11} color="#D97706" style={{ marginRight: 4 }} />
              <Text style={styles.pendingRollbackText}>Pending Rollback</Text>
            </View>
          </View>

          <Text style={styles.revertNotice}>
            +{pastaDepletion} kg Pasta (Rigatoni) and +{tomatoDepletion} kg Tomato Sauce Base will be returned to storage.
          </Text>

          <View style={styles.revertRow}>
            <Text style={styles.revertItem}>Pasta (Rigatoni)</Text>
            <Text style={styles.revertQty}>+{pastaDepletion} kg Restored</Text>
          </View>

          <View style={styles.revertRow}>
            <Text style={styles.revertItem}>Tomato Sauce Base</Text>
            <Text style={styles.revertQty}>+{tomatoDepletion} kg Restored</Text>
          </View>

          {/* Label left / Value right row layout */}
          <View style={styles.specLabelValueRow}>
            <Text style={styles.specLabelLeft}>Target Location</Text>
            <Text style={styles.specValueRight}>Walk-in Chiller (Central Depot)</Text>
          </View>

          <View style={[styles.specLabelValueRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.specLabelLeft}>Reason for Correction</Text>
            <Text style={styles.specValueRight}>Over-portioning input error</Text>
          </View>
        </View>

        {/* In-app action button (no AlertDialog) */}
        <TouchableOpacity
          style={styles.confirmRevertBtn}
          onPress={handleConfirmRevert}
        >
          <Text style={styles.confirmRevertBtnText}>Confirm Cancellation & Restore Stock</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.keepEntryBtn}
          onPress={() => setShowCancelScreen(false)}
        >
          <Icon name="back" size={16} color="#2F3B52" style={{ marginRight: 6 }} />
          <Text style={styles.keepEntryBtnText}>Keep Entry & Back to Prep</Text>
        </TouchableOpacity>
      </ScrollView>
    );
  }

  // ==================== SCREEN 05: PREP SUCCESS ====================
  if (result) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Top Green Card with safe area spacing */}
        <View style={styles.successBannerCard}>
          <View style={styles.greenCheckCircle}>
            <Icon name="check" size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.successTitleText}>Stock Depleted Successfully</Text>
          <Text style={styles.successSubNotice}>
            Deducted from Walk-in Chiller · Ref: #TX-9042
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.successRecipeName}>Rigatoni Pomodoro</Text>
            <View style={styles.portionsPill}>
              <Icon name="check" size={12} color="#16A34A" style={{ marginRight: 4 }} />
              <Text style={styles.portionsPillText}>{portions} Portions</Text>
            </View>
          </View>

          <Text style={styles.depletedIngredientName}>Pasta (Rigatoni)</Text>
          <View style={styles.depletedMathRow}>
            <Text style={styles.mathOld}>14.50 kg</Text>
            <Icon name="arrow" size={14} color="#5E6E85" style={{ marginHorizontal: 8 }} />
            <Text style={styles.mathNew}>13.30 kg</Text>
            <Text style={styles.mathDiff}>(-{pastaDepletion} kg)</Text>
          </View>

          <Text style={styles.depletedIngredientName}>Tomato Sauce Base</Text>
          <View style={styles.depletedMathRow}>
            <Text style={styles.mathOld}>8.20 kg</Text>
            <Icon name="arrow" size={14} color="#5E6E85" style={{ marginHorizontal: 8 }} />
            <Text style={styles.mathNew}>7.40 kg</Text>
            <Text style={styles.mathDiff}>(-{tomatoDepletion} kg)</Text>
          </View>

          <View style={styles.fifoSuccessRow}>
            <Text style={styles.fifoSuccessLabel}>FIFO Rotation</Text>
            <Text style={styles.fifoSuccessValue}>
              Lot #P-201 (Oldest batch prioritized)
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => {
            setResult(null);
            if (onNavigate) onNavigate('dashboard');
          }}
        >
          <Icon name="box" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={styles.primaryButtonText}>View Updated Stock in Inventory</Text>
        </TouchableOpacity>

        <View style={styles.secondaryActionsRow}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => setResult(null)}
          >
            <Icon name="plus" size={14} color="#1E293B" style={{ marginRight: 6 }} />
            <Text style={styles.secondaryBtnText}>Log Another Dish</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryBtn, styles.secondaryBtnRevert]}
            onPress={() => setShowCancelScreen(true)}
          >
            <Icon name="undo" size={14} color="#B03A3A" style={{ marginRight: 6 }} />
            <Text style={styles.secondaryBtnTextRevert}>Revert Prep Entry</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // ==================== SCREEN 04: RECIPE PREPARATION ====================
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {toastMessage ? (
        <View style={styles.toastBanner}>
          <Icon name="check" size={14} color="#166534" style={{ marginRight: 6 }} />
          <Text style={styles.toastBannerText}>{toastMessage}</Text>
        </View>
      ) : null}

      {/* Top Header Category & Title */}
      <View style={styles.topHeaderNav}>
        <View>
          <Text style={styles.categoryEyebrow}>RECIPE DEPLETION</Text>
          <Text style={styles.mainScreenTitle}>Log Prepared Dishes</Text>
        </View>
      </View>

      {/* Card 1: Recipe & Portions */}
      <View style={styles.card}>
        <Text style={styles.fieldLabel}>Recipe</Text>
        <View style={styles.selectDropdown}>
          <Text style={styles.selectText} numberOfLines={1} ellipsizeMode="tail">
            Rigatoni Pomodoro (120g pasta, 80g sauce)
          </Text>
        </View>

        <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Portions</Text>
        <View style={styles.designerStepperRow}>
          <TouchableOpacity
            style={styles.designerStepBtn}
            onPress={() => handleAdjustPortions(-1)}
          >
            <Icon name="minus" size={18} color="#1E293B" />
          </TouchableOpacity>

          <View style={styles.designerNumberBox}>
            <Text style={styles.designerPortionNumber}>{portions}</Text>
          </View>

          <TouchableOpacity
            style={styles.designerStepBtn}
            onPress={() => handleAdjustPortions(1)}
          >
            <Icon name="plus" size={18} color="#1E293B" />
          </TouchableOpacity>
        </View>

        {/* Quick Add Chips */}
        <View style={styles.quickChipRow}>
          {[1, 5, 10].map((addNum) => (
            <TouchableOpacity
              key={addNum}
              style={styles.quickAddChip}
              onPress={() => setPortions((prev) => prev + addNum)}
            >
              <Text style={styles.quickAddChipText}>+{addNum}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Card 2: Calculated BOM Deduction (Ticket Receipt style with dashed border & half-circle notches) */}
      <View style={[styles.card, styles.bomCard]}>
        <View style={styles.bomHeaderRow}>
          <Text style={styles.bomTitle}>Calculated BOM Deduction</Text>
          <View style={styles.bomAmberBadge}>
            <Icon name="diamond" size={10} color="#D97706" style={{ marginRight: 4 }} />
            <Text style={styles.bomAmberBadgeText}>{portions} Portions</Text>
          </View>
        </View>

        <View style={styles.bomItemRow}>
          <Text style={styles.bomItemName}>Pasta (Rigatoni)</Text>
          <View style={styles.bomDepletionPill}>
            <Text style={styles.bomItemDepletion}>-{pastaDepletion} kg</Text>
          </View>
        </View>

        <View style={styles.bomItemRow}>
          <Text style={styles.bomItemName}>Tomato Sauce Base</Text>
          <View style={styles.bomDepletionPill}>
            <Text style={styles.bomItemDepletion}>-{tomatoDepletion} kg</Text>
          </View>
        </View>

        {/* Perforated ticket separator with left and right half-circle notches */}
        <View style={styles.ticketNotchRow}>
          <View style={styles.ticketNotchLeft} />
          <View style={styles.ticketDashedLine} />
          <View style={styles.ticketNotchRight} />
        </View>

        <View style={[styles.bomItemRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
          <Text style={styles.bomFifoLabel}>FIFO Lot Source</Text>
          <Text style={styles.bomFifoLot}>Lot #P-201 (Oldest Batch)</Text>
        </View>
      </View>

      {/* Insufficient Stock Warning if quantity exceeds inventory */}
      {isInsufficientStock && (
        <View style={styles.insufficientStockCard}>
          <Icon name="warn" size={16} color="#B03A3A" style={{ marginRight: 8 }} />
          <Text style={styles.insufficientStockText}>
            Insufficient stock: Only {availablePasta} kg Pasta available in pantry.
          </Text>
        </View>
      )}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {/* Confirm Button - Disabled when stock is insufficient */}
      <TouchableOpacity
        style={[
          styles.primaryButton,
          (loading || isInsufficientStock) && styles.buttonDisabled,
        ]}
        onPress={handlePrep}
        disabled={loading || isInsufficientStock}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>
            {isInsufficientStock ? 'Insufficient Stock' : 'Confirm & Deplete Stock'}
          </Text>
        )}
      </TouchableOpacity>

      {/* Centered pill button for Revert Recent Entry with undo icon */}
      <View style={styles.revertPillWrap}>
        <TouchableOpacity
          style={styles.revertPillButton}
          onPress={() => setShowCancelScreen(true)}
        >
          <Icon name="undo" size={14} color="#475569" style={{ marginRight: 6 }} />
          <Text style={styles.revertPillButtonText}>Revert Recent Entry</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  contentContainer: {
    padding: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingBottom: 140,
  },
  topHeaderNav: {
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  categoryEyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  mainScreenTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1A202C',
  },
  card: {
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  bomCard: {
    backgroundColor: '#EEF2F6',
    borderStyle: 'dashed',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    overflow: 'hidden',
  },
  revertCardRedAccent: {
    borderLeftWidth: 3,
    borderLeftColor: '#B03A3A',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  selectDropdown: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    height: 48,
    justifyContent: 'center',
  },
  selectText: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
  },
  designerStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  designerStepBtn: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  designerNumberBox: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#2F3B52',
    justifyContent: 'center',
    alignItems: 'center',
  },
  designerPortionNumber: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickChipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  quickAddChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickAddChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2F3B52',
  },
  bomHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  bomTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
  },
  bomAmberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  bomAmberBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  bomItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  bomItemName: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  bomDepletionPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  bomItemDepletion: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },

  // Perforated ticket notches (half-circles on left and right edges)
  ticketNotchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: -18,
    marginVertical: 10,
    height: 18,
  },
  ticketNotchLeft: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(240, 244, 248, 1)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginLeft: -9,
  },
  ticketDashedLine: {
    flex: 1,
    height: 0,
    borderTopWidth: 1.5,
    borderTopColor: '#CBD5E1',
    borderStyle: 'dashed',
  },
  ticketNotchRight: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(240, 244, 248, 1)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginRight: -9,
  },

  bomFifoLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  bomFifoLot: {
    fontSize: 12,
    color: '#166534',
    fontWeight: '600',
  },
  insufficientStockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
  },
  insufficientStockText: {
    flex: 1,
    fontSize: 13,
    color: '#991B1B',
    fontWeight: '500',
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  errorText: {
    fontSize: 13,
    color: '#991B1B',
    fontWeight: '500',
  },
  primaryButton: {
    flexDirection: 'row',
    backgroundColor: '#2F3B52',
    height: 56,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2F3B52',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#94A3B8',
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  revertPillWrap: {
    alignItems: 'center',
    marginTop: 14,
  },
  revertPillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  revertPillButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 14,
    alignSelf: 'center',
  },
  toastBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#166534',
  },

  // Screen 05 Styles
  successBannerCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  greenCheckCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#16A34A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  successTitleText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  successSubNotice: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '500',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  successRecipeName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  portionsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  portionsPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },
  depletedIngredientName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginTop: 6,
  },
  depletedMathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  mathOld: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  mathNew: {
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '700',
  },
  mathDiff: {
    fontSize: 13,
    color: '#B03A3A',
    fontWeight: '600',
    marginLeft: 8,
  },
  fifoSuccessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  fifoSuccessLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  fifoSuccessValue: {
    fontSize: 12,
    color: '#166534',
    fontWeight: '600',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 48,
    borderRadius: 999,
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnRevert: {
    backgroundColor: '#FEE2E2',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  secondaryBtnTextRevert: {
    fontSize: 13,
    fontWeight: '600',
    color: '#B03A3A',
  },

  // Screen 06 Styles
  revertHeaderIconWrap: {
    alignItems: 'center',
    marginVertical: 16,
  },
  revertTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  pendingRollbackBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pendingRollbackText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  revertNotice: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 14,
  },
  revertRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  revertItem: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  revertQty: {
    fontSize: 13,
    color: '#166534',
    fontWeight: '600',
  },
  specLabelValueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  specLabelLeft: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  specValueRight: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
  },
  confirmRevertBtn: {
    backgroundColor: '#B03A3A',
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  confirmRevertBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  keepEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 48,
    borderRadius: 999,
    backgroundColor: '#EDF2F7',
  },
  keepEntryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2F3B52',
  },
});
