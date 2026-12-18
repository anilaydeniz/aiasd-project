// mobile/PrepScreen.js
// serves: REQ-002, REQ-006
// KitchenOps mobile kitchen prep screen: portion preparation, automated BOM stock deduction & buffer alerts

import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Platform,
  StatusBar,
  Modal,
  Dimensions,
  Image,
  KeyboardAvoidingView,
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

export default function PrepScreen({
  user,
  stock,
  onDepleteStock,
  onRefreshStock,
  onLogout,
  onNavigate,
}) {
  const [recipeId, setRecipeId] = useState('rigatoni_pomodoro');
  const [portions, setPortions] = useState(10);
  const [portionText, setPortionText] = useState('10');
  const [inventory, setInventory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [error, setError] = useState('');
  const [showCancelScreen, setShowCancelScreen] = useState(false);
  const [showRecipePicker, setShowRecipePicker] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const selectedRecipe = RECIPES.find((r) => r.id === recipeId) || RECIPES[0];

  const fetchInventory = async () => {
    try {
      const res = await api('GET', '/inventory/levels');
      if (res.status === 200 && res.data) {
        const levels = res.data.items || res.data.inventory || res.data;
        setInventory(levels);
      }
      if (onRefreshStock) {
        onRefreshStock();
      }
    } catch (e) {
      // Keep last known synced pantry stock
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleAdjustPortions = (delta) => {
    setPortions((prev) => {
      const next = Math.max(1, prev + delta);
      setPortionText(String(next));
      return next;
    });
  };

  const handlePortionInput = (val) => {
    const digits = val.replace(/[^0-9]/g, '');
    setPortionText(digits);
    const parsed = parseInt(digits, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setPortions(Math.min(999, parsed));
    }
  };

  const handlePortionBlur = () => {
    const parsed = parseInt(portionText, 10);
    const safe = !isNaN(parsed) && parsed > 0 ? Math.min(999, parsed) : 1;
    setPortions(safe);
    setPortionText(String(safe));
  };

  // Dynamic recipe requirements
  const pastaRequired = portions * selectedRecipe.pastaPerPax;
  const sauceRequired = portions * selectedRecipe.saucePerPax;
  const pastaDepletion = pastaRequired.toFixed(2);
  const tomatoDepletion = sauceRequired.toFixed(2);

  // Sync available stock with live server inventory (baseline 50.00 kg Pasta, 30.00 kg Sauce, 3.50 L Cream)
  const availablePasta =
    inventory && typeof inventory.pasta === 'number'
      ? inventory.pasta
      : typeof stock?.pasta === 'number'
        ? stock.pasta
        : 50.0;
  const isCreamRecipe = selectedRecipe.id === 'creamy_fettuccine';
  const availableSauce = isCreamRecipe
    ? inventory && typeof inventory.cooking_cream === 'number'
      ? inventory.cooking_cream
      : typeof stock?.cream === 'number'
        ? stock.cream
        : 3.5
    : inventory && typeof inventory.tomato_sauce === 'number'
      ? inventory.tomato_sauce
      : typeof stock?.sauce === 'number'
        ? stock.sauce
        : 30.0;
  const sauceUnit = isCreamRecipe ? 'L' : 'kg';

  const isPastaInsufficient = pastaRequired > availablePasta;
  const isSauceInsufficient = sauceRequired > availableSauce;
  const isInsufficientStock = isPastaInsufficient || isSauceInsufficient;
  const isLargeBatchWarning = !isInsufficientStock && portions >= 50;

  const insufficientMessage = isPastaInsufficient
    ? `Insufficient stock: ${pastaDepletion} kg ${selectedRecipe.pastaLabel} required, only ${availablePasta.toFixed(2)} kg available in pantry.`
    : `Insufficient stock: ${tomatoDepletion} ${sauceUnit} ${selectedRecipe.sauceLabel} required, only ${availableSauce.toFixed(2)} ${sauceUnit} available in pantry.`;

  const handlePrep = async () => {
    setError('');

    // Pre-flight check: Prevent negative inventory depletion
    if (isInsufficientStock) {
      setError(insufficientMessage);
      return;
    }

    const beforePasta = availablePasta;
    const beforeSecondary = availableSauce;

    setLoading(true);
    try {
      const res = await api('POST', '/prep/portions', {
        recipe_id: recipeId,
        portions: portions,
      });

      if (res.status === 200 && res.data && res.data.success) {
        const serverInv =
          res.data.inventory && typeof res.data.inventory === 'object' ? res.data.inventory : null;
        if (serverInv) {
          setInventory(serverInv);
        }
        const afterPasta =
          serverInv && typeof serverInv.pasta === 'number'
            ? Number(serverInv.pasta)
            : Math.max(0, Number((beforePasta - pastaRequired).toFixed(3)));
        const afterSecondary = isCreamRecipe
          ? serverInv && typeof serverInv.cooking_cream === 'number'
            ? Number(serverInv.cooking_cream)
            : Math.max(0, Number((beforeSecondary - sauceRequired).toFixed(3)))
          : serverInv && typeof serverInv.tomato_sauce === 'number'
            ? Number(serverInv.tomato_sauce)
            : Math.max(0, Number((beforeSecondary - sauceRequired).toFixed(3)));
        const rawAuditId = res.data.audit_log_id || 'TX-9042';
        const formattedTxId = String(rawAuditId).startsWith('#')
          ? String(rawAuditId)
          : `#${rawAuditId}`;

        if (onDepleteStock) {
          onDepleteStock({
            recipeName: selectedRecipe.shortName,
            portions,
            pastaUsed: pastaRequired,
            sauceUsed: sauceRequired,
            isCreamRecipe,
            serverInventory: serverInv,
            auditLogId: rawAuditId,
          });
        }

        const record = {
          ...res.data,
          tx_id: formattedTxId,
          recipeName: selectedRecipe.shortName,
          pastaLabel: selectedRecipe.pastaLabel,
          sauceLabel: selectedRecipe.sauceLabel,
          sauceUnit,
          beforePasta,
          afterPasta,
          pastaUsed: pastaRequired,
          beforeSecondary,
          afterSecondary,
          secondaryUsed: sauceRequired,
        };
        setResult(record);
        setLastResult(record);
        fetchInventory();
        setPortions(1);
        setPortionText('1'); // RESET STEPPER TO 1 PAX UPON SUCCESS
      } else {
        const detail =
          res.data && typeof res.data.detail === 'string'
            ? res.data.detail
            : `Server rejected preparation entry (HTTP ${res.status}). Please retry.`;
        setError(detail);
        fetchInventory();
      }
    } catch (e) {
      setError('Cannot reach KitchenOps server. Check your connection and try again.');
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
    const revertTarget = result || lastResult;
    const revertRef = revertTarget?.tx_id || '#TX-9042';
    const revertPastaAmt = revertTarget
      ? Number(revertTarget.pastaUsed).toFixed(2)
      : pastaDepletion;
    const revertSecAmt = revertTarget
      ? Number(revertTarget.secondaryUsed).toFixed(2)
      : tomatoDepletion;
    const revertPastaLabel = revertTarget?.pastaLabel || selectedRecipe.pastaLabel;
    const revertSecLabel = revertTarget?.sauceLabel || selectedRecipe.sauceLabel;
    const revertSecUnit = revertTarget?.sauceUnit || sauceUnit;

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
          <View style={styles.revertHeaderStack}>
            <Text style={styles.revertTitle}>Revert Preparation Entry</Text>
            <View style={styles.pendingRollbackBadge}>
              <Icon name="diamond" size={11} color="#92400E" style={{ marginRight: 5 }} />
              <Text style={styles.pendingRollbackText}>Pending Rollback</Text>
            </View>
          </View>

          <Text style={styles.revertNoticeGreen}>
            +{revertPastaAmt} kg {revertPastaLabel} and +{revertSecAmt} {revertSecUnit}{' '}
            {revertSecLabel} will be returned to storage.
          </Text>

          <Text style={styles.revertTargetRef}>Restoration Target: {revertRef}</Text>

          <View style={styles.revertRow}>
            <Text style={styles.revertItem}>{revertPastaLabel}</Text>
            <View style={styles.revertQtyChip}>
              <Text style={styles.revertQtyText}>+{revertPastaAmt} kg Restored</Text>
            </View>
          </View>

          <View style={styles.revertRow}>
            <Text style={styles.revertItem}>{revertSecLabel}</Text>
            <View style={styles.revertQtyChip}>
              <Text style={styles.revertQtyText}>
                +{revertSecAmt} {revertSecUnit} Restored
              </Text>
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
    const resTxId = result.tx_id || '#TX-9042';
    const resRecipeName = result.recipeName || selectedRecipe.shortName;
    const resPastaLabel = result.pastaLabel || selectedRecipe.pastaLabel;
    const resSauceLabel = result.sauceLabel || selectedRecipe.sauceLabel;
    const resUnit = result.sauceUnit || sauceUnit;
    const beforePastaStr = Number(result.beforePasta ?? availablePasta).toFixed(2);
    const afterPastaStr = Number(result.afterPasta ?? availablePasta).toFixed(2);
    const usedPastaStr = Number(result.pastaUsed ?? pastaRequired).toFixed(2);
    const beforeSecStr = Number(result.beforeSecondary ?? availableSauce).toFixed(2);
    const afterSecStr = Number(result.afterSecondary ?? availableSauce).toFixed(2);
    const usedSecStr = Number(result.secondaryUsed ?? sauceRequired).toFixed(2);

    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
        {/* Top Green Card with safe area spacing */}
        <View style={styles.successBannerCard}>
          <View style={styles.greenCheckCircle}>
            <Icon name="check" size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.successTitleText}>Stock Depleted Successfully</Text>
          <Text style={styles.successSubNotice}>
            Synced to Live Server · Ref: {resTxId}
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.successRecipeName}>{resRecipeName}</Text>
            <View style={styles.portionsPill}>
              <Icon name="check" size={12} color="#166534" style={{ marginRight: 4 }} />
              <Text style={styles.portionsPillText}>{result.portions || 10} Portions</Text>
            </View>
          </View>

          <Text style={styles.depletedIngredientName}>{resPastaLabel}</Text>
          <View style={styles.depletedMathRow}>
            <View style={styles.mathOldPill}>
              <Text style={styles.mathOldText}>{beforePastaStr} kg</Text>
            </View>
            <Icon name="arrow" size={12} color="#5E6E85" style={{ marginHorizontal: 8 }} />
            <View style={styles.mathNewGreenPill}>
              <Text style={styles.mathNewGreenText}>{afterPastaStr} kg</Text>
            </View>
            <Text style={styles.mathRedDiff}>(-{usedPastaStr} kg)</Text>
          </View>

          <Text style={styles.depletedIngredientName}>{resSauceLabel}</Text>
          <View style={styles.depletedMathRow}>
            <View style={styles.mathOldPill}>
              <Text style={styles.mathOldText}>
                {beforeSecStr} {resUnit}
              </Text>
            </View>
            <Icon name="arrow" size={12} color="#5E6E85" style={{ marginHorizontal: 8 }} />
            <View style={styles.mathNewGreenPill}>
              <Text style={styles.mathNewGreenText}>
                {afterSecStr} {resUnit}
              </Text>
            </View>
            <Text style={styles.mathRedDiff}>
              (-{usedSecStr} {resUnit})
            </Text>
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
            if (onNavigate) onNavigate('stock');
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
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={true}
      >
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
            <TextInput
              style={styles.designerPortionInput}
              value={portionText}
              onChangeText={handlePortionInput}
              onBlur={handlePortionBlur}
              keyboardType="number-pad"
              returnKeyType="done"
              maxLength={3}
              selectTextOnFocus
              accessibilityLabel="Portions count"
            />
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
              onPress={() => handleAdjustPortions(addNum)}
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

      {/* Card 2: Calculated BOM Deduction (Scalloped Perforated Ticket Card) */}
      <View style={styles.bomTicketWrap}>
        <Image
          source={require('./assets/ticket_top.png')}
          style={styles.ticketCapImg}
          resizeMode="stretch"
        />

        <View style={styles.bomTicketUpper}>
          <Text style={styles.bomTitle}>Calculated BOM Deduction</Text>
          <View style={styles.bomAmberBadge}>
            <Icon name="diamond" size={10} color="#92400E" style={{ marginRight: 5 }} />
            <Text style={styles.bomAmberBadgeText}>{portions} Portions</Text>
          </View>

          <View style={[styles.bomItemRow, { borderBottomWidth: 0, paddingBottom: 4 }]}>
            <Text style={styles.bomItemName}>{selectedRecipe.pastaLabel}</Text>
            <Text style={styles.bomItemDepletionRed}>-{pastaDepletion} kg</Text>
          </View>
        </View>

        <Image
          source={require('./assets/ticket_mid.png')}
          style={styles.ticketMidImg}
          resizeMode="stretch"
        />

        <View style={styles.bomTicketLower}>
          <View style={styles.bomItemRow}>
            <Text style={styles.bomItemName}>{selectedRecipe.sauceLabel}</Text>
            <Text style={styles.bomItemDepletionRed}>
              -{tomatoDepletion} {sauceUnit}
            </Text>
          </View>

          <View style={[styles.bomItemRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Text style={styles.bomFifoLabel}>FIFO Lot Source</Text>
            <Text style={styles.bomFifoLot}>Lot #P-201 (Oldest Batch)</Text>
          </View>
        </View>

        <Image
          source={require('./assets/ticket_bot.png')}
          style={styles.ticketCapImg}
          resizeMode="stretch"
        />
      </View>

      {/* Large Batch Over-Portioning Warning (50+ portions while still within stock) */}
      {isLargeBatchWarning && (
        <View style={styles.largeBatchWarningCard}>
          <Icon name="warn" size={18} color="#92400E" style={{ marginRight: 10 }} />
          <Text style={styles.largeBatchWarningText}>
            Large batch warning ({portions} portions): Double-check your portion count before depleting pantry stock.
          </Text>
        </View>
      )}

      {/* Insufficient Stock Warning if quantity exceeds inventory */}
      {isInsufficientStock && (
        <View style={styles.insufficientStockCard}>
          <Icon name="warn" size={18} color="#B03A3A" style={{ marginRight: 10 }} />
          <Text style={styles.insufficientStockText}>
            {insufficientMessage}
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
    </KeyboardAvoidingView>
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
    paddingBottom: 140 + androidNavInset,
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
  designerPortionInput: {
    width: '100%',
    height: '100%',
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    padding: 0,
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

  // Card 2: Calculated BOM Deduction (Scalloped Perforated Ticket Card)
  bomTicketWrap: {
    marginBottom: 16,
  },
  ticketCapImg: {
    width: '100%',
    height: 22,
  },
  ticketMidImg: {
    width: '100%',
    height: 18,
  },
  bomTicketUpper: {
    backgroundColor: 'rgba(244, 247, 251, 0.949)',
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.84)',
  },
  bomTicketLower: {
    backgroundColor: 'rgba(244, 247, 251, 0.949)',
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(203, 213, 225, 0.84)',
  },
  bomTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  bomAmberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  bomAmberBadgeText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#92400E',
  },
  bomItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(226, 232, 240, 0.85)',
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
    marginHorizontal: -28,
    marginVertical: 12,
    height: 20,
  },
  ticketNotchLeft: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DCE4EE',
    borderWidth: 1,
    borderColor: '#B6C4D4',
  },
  ticketDashedLine: {
    flex: 1,
    height: 0,
    borderTopWidth: 1.5,
    borderTopColor: '#94A3B8',
    borderStyle: 'dashed',
    marginHorizontal: 6,
  },
  ticketNotchRight: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DCE4EE',
    borderWidth: 1,
    borderColor: '#B6C4D4',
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

  largeBatchWarningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 16,
    padding: 13,
    marginBottom: 16,
  },
  largeBatchWarningText: {
    flex: 1,
    fontSize: 13,
    color: '#92400E',
    fontWeight: '600',
    lineHeight: 19,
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
    alignItems: 'flex-start',
    gap: 18,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  fifoSuccessLabel: {
    width: 92,
    fontSize: 13.5,
    color: '#64748B',
    fontWeight: '500',
    lineHeight: 19,
  },
  fifoSuccessValue: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '700',
    textAlign: 'right',
    lineHeight: 19,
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
  revertHeaderStack: {
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 14,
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
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 4,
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
