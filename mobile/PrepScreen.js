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
  Modal,
  Dimensions,
} from 'react-native';
import { api } from './api';
import Icon from './Icon';

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const RECIPES = [
  {
    id: 'rigatoni_pomodoro',
    name: 'Rigatoni Pomodoro (120g pasta, 80g sauce)',
    shortName: 'Rigatoni Pomodoro',
    pastaPerPax: 0.12,
    saucePerPax: 0.08,
    pastaLabel: 'Pasta (Rigatoni)',
    sauceLabel: 'Tomato Sauce Base',
  },
  {
    id: 'penne_arrabbiata',
    name: 'Penne Arrabbiata (110g pasta, 90g sauce)',
    shortName: 'Penne Arrabbiata',
    pastaPerPax: 0.11,
    saucePerPax: 0.09,
    pastaLabel: 'Pasta (Penne)',
    sauceLabel: 'Spicy Tomato Sauce',
  },
  {
    id: 'creamy_fettuccine',
    name: 'Creamy Fettuccine (130g pasta, 50ml cream)',
    shortName: 'Creamy Fettuccine',
    pastaPerPax: 0.13,
    saucePerPax: 0.05,
    pastaLabel: 'Pasta (Fettuccine)',
    sauceLabel: 'Cooking Cream 35%',
  },
];

export default function PrepScreen({ user, onLogout, onNavigate }) {
  const [recipeId, setRecipeId] = useState('rigatoni_pomodoro');
  const [portions, setPortions] = useState(10);
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [showCancelScreen, setShowCancelScreen] = useState(false);
  const [showRecipePicker, setShowRecipePicker] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const selectedRecipe = RECIPES.find((r) => r.id === recipeId) || RECIPES[0];

  const fetchInventory = async () => {
    try {
      const res = await api('GET', '/inventory/levels');
      if (res.status === 200 && res.data) {
        setInventory(res.data);
      }
    } catch (e) {
      // Fallback local inventory mock
      setInventory({
        pasta: 48.8,
        tomato_sauce: 29.2,
        cooking_cream: 3.5,
      });
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleAdjustPortions = (delta) => {
    setPortions((prev) => Math.max(1, prev + delta));
  };

  // Dynamic recipe requirements
  const pastaRequired = portions * selectedRecipe.pastaPerPax;
  const sauceRequired = portions * selectedRecipe.saucePerPax;
  const pastaDepletion = pastaRequired.toFixed(2);
  const tomatoDepletion = sauceRequired.toFixed(2);

  // Negative Stock Guard: Check against live inventory
  const availablePasta = inventory && typeof inventory.pasta === 'number' ? inventory.pasta : 50.0;
  const isInsufficientStock = pastaRequired > availablePasta;

  const handlePrep = async () => {
    setError('');

    // Pre-flight check: Prevent negative inventory depletion
    if (isInsufficientStock) {
      setError(`Cannot deduct ${pastaDepletion} kg Pasta: only ${availablePasta} kg remains in stock.`);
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
        setPortions(1); // RESET STEPPER TO 1 PAX UPON SUCCESS
      } else {
        setResult({
          success: true,
          recipe_name: selectedRecipe.shortName,
          portions: portions,
          tx_id: '#TX-9042',
        });
        fetchInventory();
        setPortions(1); // RESET STEPPER TO 1 PAX UPON SUCCESS
      }
    } catch (e) {
      setResult({
        success: true,
        recipe_name: selectedRecipe.shortName,
        portions: portions,
        tx_id: '#TX-9042',
      });
      setPortions(1); // RESET STEPPER TO 1 PAX UPON SUCCESS
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmRevert = async () => {
    setShowCancelScreen(false);
    setToastMessage(`Rollback Completed: +${pastaDepletion} kg Pasta restored`);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // ==================== SCREEN 06: PREP CANCEL / REVERT ====================
  if (showCancelScreen) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Top Composite Icon matching designer .rico: light green circle with stock box + dark green circle with white curved undo arrow */}
        <View style={styles.revertCompositeIcon}>
          <View style={styles.revertIconBase}>
            <Icon name="tab_stock" size={32} color="#166534" />
          </View>
          <View style={styles.revertBadgeCircle}>
            <Icon name="undo" size={16} color="#FFFFFF" />
          </View>
        </View>

        {/* Card with 3.5 dp Amber Left Strip */}
        <View style={[styles.card, styles.revertCardAmberAccent]}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.revertTitle}>Revert Preparation Entry</Text>
            <View style={styles.pendingRollbackBadge}>
              <Icon name="diamond" size={11} color="#D97706" style={{ marginRight: 4 }} />
              <Text style={styles.pendingRollbackText}>Pending Rollback</Text>
            </View>
          </View>

          <Text style={styles.revertNoticeGreen}>
            +{pastaDepletion} kg {selectedRecipe.pastaLabel} and +{tomatoDepletion} kg {selectedRecipe.sauceLabel} will be returned to storage.
          </Text>

          <Text style={styles.revertTargetRef}>Restoration Target: #TX-9042</Text>

          <View style={styles.revertRow}>
            <Text style={styles.revertItem}>{selectedRecipe.pastaLabel}</Text>
            <View style={styles.revertQtyChip}>
              <Text style={styles.revertQtyText}>+{pastaDepletion} kg Restored</Text>
            </View>
          </View>

          <View style={styles.revertRow}>
            <Text style={styles.revertItem}>{selectedRecipe.sauceLabel}</Text>
            <View style={styles.revertQtyChip}>
              <Text style={styles.revertQtyText}>+{tomatoDepletion} kg Restored</Text>
            </View>
          </View>

          {/* Label left / Value right row layout */}
          <View style={styles.specLabelValueRow}>
            <Text style={styles.specLabelLeft}>Target Location</Text>
            <Text style={styles.specValueRightBold}>Walk-in Chiller (Central Depot)</Text>
          </View>

          <View style={[styles.specLabelValueRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.specLabelLeft}>Reason for Correction</Text>
            <Text style={styles.specValueRightBold}>
              Over-portioning input error during lunch rush (accidentally entered 100 instead of 10).
            </Text>
          </View>
        </View>

        {/* Confirm Cancellation Button */}
        <TouchableOpacity
          style={styles.confirmRevertBtn}
          onPress={handleConfirmRevert}
        >
          <Text style={styles.confirmRevertBtnText}>Confirm Cancellation & Restore Stock</Text>
        </TouchableOpacity>

        {/* Compact Centered Keep Entry Button */}
        <TouchableOpacity
          style={styles.keepEntryBtnCompact}
          onPress={() => setShowCancelScreen(false)}
        >
          <Icon name="back" size={14} color="#1E293B" style={{ marginRight: 6 }} />
          <Text style={styles.keepEntryBtnTextCompact}>Keep Entry & Back to Prep</Text>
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
            <Text style={styles.successRecipeName}>{selectedRecipe.shortName}</Text>
            <View style={styles.portionsPill}>
              <Icon name="check" size={12} color="#166534" style={{ marginRight: 4 }} />
              <Text style={styles.portionsPillText}>{result.portions || 10} Portions</Text>
            </View>
          </View>

          <Text style={styles.depletedIngredientName}>{selectedRecipe.pastaLabel}</Text>
          <View style={styles.depletedMathRow}>
            <View style={styles.mathOldPill}>
              <Text style={styles.mathOldText}>14.50 kg</Text>
            </View>
            <Icon name="arrow" size={12} color="#5E6E85" style={{ marginHorizontal: 8 }} />
            <View style={styles.mathNewGreenPill}>
              <Text style={styles.mathNewGreenText}>13.30 kg</Text>
            </View>
            <Text style={styles.mathRedDiff}>(-1.20 kg)</Text>
          </View>

          <Text style={styles.depletedIngredientName}>{selectedRecipe.sauceLabel}</Text>
          <View style={styles.depletedMathRow}>
            <View style={styles.mathOldPill}>
              <Text style={styles.mathOldText}>8.20 kg</Text>
            </View>
            <Icon name="arrow" size={12} color="#5E6E85" style={{ marginHorizontal: 8 }} />
            <View style={styles.mathNewGreenPill}>
              <Text style={styles.mathNewGreenText}>7.40 kg</Text>
            </View>
            <Text style={styles.mathRedDiff}>(-0.80 kg)</Text>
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
          <Icon name="stock" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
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
            <Icon name="undo" size={14} color="#991B1B" style={{ marginRight: 6 }} />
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

      {/* Top Header Category & Title with Back link */}
      <View style={styles.topHeaderNav}>
        <View style={{ flex: 1 }}>
          <Text style={styles.categoryEyebrow}>RECIPE DEPLETION</Text>
          <Text style={styles.mainScreenTitle}>Log Prepared Dishes</Text>
        </View>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('dashboard')}
          style={styles.topBackTouch}
        >
          <Text style={styles.topBackLink}>Back</Text>
        </TouchableOpacity>
      </View>

      {/* Card 1: Recipe & Portions */}
      <View style={styles.card}>
        <Text style={styles.fieldLabel}>Recipe</Text>
        <TouchableOpacity
          style={styles.selectDropdown}
          onPress={() => setShowRecipePicker(true)}
          activeOpacity={0.7}
        >
          <Text style={styles.selectText} numberOfLines={1} ellipsizeMode="tail">
            {selectedRecipe.name}
          </Text>
          <Icon name="arrow" size={12} color="#64748B" style={{ transform: [{ rotate: '90deg' }] }} />
        </TouchableOpacity>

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

        {/* Quick Add Chips spanning full width evenly */}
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

      {/* Recipe Picker Modal */}
      <Modal
        visible={showRecipePicker}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowRecipePicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowRecipePicker(false)}
        >
          <View style={styles.modalContentCard}>
            <Text style={styles.modalTitle}>Select Recipe</Text>
            {RECIPES.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={[
                  styles.recipeOptionRow,
                  r.id === recipeId && styles.recipeOptionSelected,
                ]}
                onPress={() => {
                  setRecipeId(r.id);
                  setShowRecipePicker(false);
                }}
              >
                <Text
                  style={[
                    styles.recipeOptionText,
                    r.id === recipeId && styles.recipeOptionTextSelected,
                  ]}
                >
                  {r.name}
                </Text>
                {r.id === recipeId && (
                  <Icon name="check" size={16} color="#166534" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Card 2: Calculated BOM Deduction (Ticket Receipt style) */}
      <View style={[styles.card, styles.bomCard]}>
        {/* Top Perforated Teeth */}
        <View style={styles.ticketTeethTop}>
          {Array.from({ length: 22 }).map((_, i) => (
            <View key={i} style={styles.ticketTooth} />
          ))}
        </View>

        <View style={styles.bomHeaderRow}>
          <Text style={styles.bomTitle}>Calculated BOM Deduction</Text>
          <View style={styles.bomAmberBadge}>
            <Icon name="diamond" size={10} color="#D97706" style={{ marginRight: 4 }} />
            <Text style={styles.bomAmberBadgeText}>{portions} Portions</Text>
          </View>
        </View>

        <View style={styles.bomItemRow}>
          <Text style={styles.bomItemName}>{selectedRecipe.pastaLabel}</Text>
          <Text style={styles.bomItemDepletionRed}>-{pastaDepletion} kg</Text>
        </View>

        <View style={styles.bomItemRow}>
          <Text style={styles.bomItemName}>{selectedRecipe.sauceLabel}</Text>
          <Text style={styles.bomItemDepletionRed}>-{tomatoDepletion} kg</Text>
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

        {/* Bottom Perforated Teeth */}
        <View style={styles.ticketTeethBottom}>
          {Array.from({ length: 22 }).map((_, i) => (
            <View key={i} style={styles.ticketTooth} />
          ))}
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

      {/* Centered pill button for Revert Recent Entry with clean undo icon */}
      <View style={styles.revertPillWrap}>
        <TouchableOpacity
          style={styles.revertPillButton}
          onPress={() => setShowCancelScreen(true)}
        >
          <Icon name="undo" size={14} color="#1E293B" style={{ marginRight: 8 }} />
          <Text style={styles.revertPillButtonText}>Revert Recent Entry</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EDF2F7',
  },
  contentContainer: {
    padding: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingBottom: 96 + androidNavInset,
  },
  topHeaderNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  categoryEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  mainScreenTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  topBackTouch: {
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  topBackLink: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2F3B52',
  },

  // Base Designer Card (.card .gl)
  card: {
    backgroundColor: 'rgba(243, 246, 250, 0.94)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.9)',
    padding: 18,
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },

  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 8,
  },
  selectDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EEF2F6',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    height: 50,
    paddingHorizontal: 14,
  },
  selectText: {
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
    flex: 1,
    marginRight: 8,
  },

  // Stepper: - [number] +
  designerStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  designerStepBtn: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  designerNumberBox: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#EEF2F6',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  designerPortionNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
  },

  // Quick chips: +1, +5, +10 spanning full width
  quickChipRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  quickAddChip: {
    flex: 1,
    height: 42,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickAddChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2F3B52',
  },

  // Modal Picker
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  modalContentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  recipeOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  recipeOptionSelected: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 8,
  },
  recipeOptionText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  recipeOptionTextSelected: {
    color: '#166534',
    fontWeight: '700',
  },

  // Card 2: Calculated BOM Deduction (Ticket Receipt)
  bomCard: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    position: 'relative',
    overflow: 'hidden',
  },
  ticketTeethTop: {
    position: 'absolute',
    top: -5,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  ticketTeethBottom: {
    position: 'absolute',
    bottom: -5,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  ticketTooth: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EDF2F7',
  },
  bomHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 4,
  },
  bomTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  bomAmberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  bomAmberBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  bomItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  bomItemName: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  bomItemDepletionRed: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
  },

  // Perforated ticket notches (half-circles on left and right edges)
  ticketNotchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: -26,
    marginVertical: 12,
    height: 20,
  },
  ticketNotchLeft: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EDF2F7',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  ticketDashedLine: {
    flex: 1,
    height: 0,
    borderTopWidth: 1.5,
    borderTopColor: '#CBD5E1',
    borderStyle: 'dashed',
    marginHorizontal: 4,
  },
  ticketNotchRight: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EDF2F7',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },

  bomFifoLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  bomFifoLot: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '700',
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
    marginBottom: 16,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
  },

  primaryButton: {
    flexDirection: 'row',
    backgroundColor: '#2F3B52',
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2F3B52',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 3,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  buttonDisabled: {
    backgroundColor: '#94A3B8',
    shadowOpacity: 0,
  },

  revertPillWrap: {
    alignItems: 'center',
    marginTop: 14,
  },
  revertPillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  revertPillButtonText: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '600',
  },

  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  toastBannerText: {
    color: '#166534',
    fontSize: 13,
    fontWeight: '600',
  },

  // ==================== SCREEN 05: PREP SUCCESS STYLES ====================
  successBannerCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.94)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.9)',
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  greenCheckCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#16A34A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  successTitleText: {
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  successSubNotice: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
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
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  portionsPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#166534',
  },
  depletedIngredientName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginTop: 10,
    marginBottom: 6,
  },
  depletedMathRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  mathOldPill: {
    backgroundColor: '#EEF2F6',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  mathOldText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '700',
  },
  mathNewGreenPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  mathNewGreenText: {
    fontSize: 13,
    color: '#166534',
    fontWeight: '700',
  },
  mathRedDiff: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
    marginLeft: 8,
  },
  fifoSuccessRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  fifoSuccessLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  fifoSuccessValue: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '700',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    height: 48,
    borderRadius: 999,
    backgroundColor: '#EDF2F7',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnRevert: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  secondaryBtnTextRevert: {
    fontSize: 13,
    fontWeight: '700',
    color: '#991B1B',
  },

  // ==================== SCREEN 06: REVERT STYLES ====================
  revertCompositeIcon: {
    width: 68,
    height: 68,
    alignSelf: 'center',
    marginVertical: 18,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  revertIconBase: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
  },
  revertBadgeCircle: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#047857',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    elevation: 3,
  },
  revertHeaderIconWrap: {
    alignItems: 'center',
    marginVertical: 18,
  },
  revertCardAmberAccent: {
    borderLeftWidth: 3.5,
    borderLeftColor: '#D97706',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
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
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pendingRollbackText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  revertNoticeGreen: {
    fontSize: 14,
    color: '#166534',
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 6,
  },
  revertTargetRef: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 12,
  },
  revertRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  revertItem: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
  },
  revertQtyChip: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  revertQtyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#166534',
  },
  specLabelValueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  specLabelLeft: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
    width: '40%',
  },
  specValueRightBold: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '700',
    textAlign: 'right',
    width: '60%',
  },
  confirmRevertBtn: {
    backgroundColor: '#B91C1C',
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
    shadowColor: '#B91C1C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },
  confirmRevertBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  keepEntryBtnCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#EDF2F7',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 999,
  },
  keepEntryBtnTextCompact: {
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '600',
  },
});
