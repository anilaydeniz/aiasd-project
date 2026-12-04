// mobile/ReceivingScreen.js
// serves: REQ-005, REQ-006
// KitchenOps Screen 09: Inbound Delivery / Goods Receiving — pixel-matched to 09_receiving.png

import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
  Platform,
  StatusBar,
  Dimensions,
  Linking,
  KeyboardAvoidingView,
} from 'react-native';
import Icon from './Icon';
import { CameraView, useCameraPermissions } from 'expo-camera';

const screenW = Dimensions.get('window').width;
const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

export default function ReceivingScreen({ onCompleteReceiving, onNavigate }) {
  const [supplier, setSupplier] = useState('Wholesale Dairy & Produce Logistics Ltd.');
  const [invoice, setInvoice] = useState('INV-2026-881');
  const [rows, setRows] = useState([
    {
      id: 1,
      name: 'All-Purpose Flour (25 kg bag)',
      q: '25',
      lot: 'LOT-FL-20261013',
      exp: '2027-04-15',
      expanded: false,
    },
  ]);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [camError, setCamError] = useState('');
  const [permission, requestPermission] = useCameraPermissions();
  const modernScanSubRef = useRef(null);

  useEffect(() => {
    return () => {
      if (modernScanSubRef.current) {
        modernScanSubRef.current.remove();
        modernScanSubRef.current = null;
      }
    };
  }, []);

  const handleOpenScanner = async () => {
    setHasScanned(false);
    setCamError('');
    let granted = Boolean(permission?.granted);
    if (!granted) {
      try {
        const res = await requestPermission();
        granted = Boolean(res?.granted);
      } catch (e) {
        setCamError(e?.message || 'Unable to request camera permission.');
      }
    }

    if (granted && CameraView.isModernBarcodeScannerAvailable) {
      try {
        if (modernScanSubRef.current) {
          modernScanSubRef.current.remove();
        }
        modernScanSubRef.current = CameraView.onModernBarcodeScanned((event) => {
          const scanned = event?.data ? String(event.data).trim() : '';
          if (scanned) {
            if (modernScanSubRef.current) {
              modernScanSubRef.current.remove();
              modernScanSubRef.current = null;
            }
            CameraView.dismissScanner().catch(() => {});
            handleScanOk(scanned);
          }
        });
        await CameraView.launchScanner({
          barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e'],
          isGuidanceEnabled: true,
          isHighlightingEnabled: true,
          isPinchToZoomEnabled: true,
        });
        return;
      } catch (e) {
        if (modernScanSubRef.current) {
          modernScanSubRef.current.remove();
          modernScanSubRef.current = null;
        }
        // User closed/cancelled native OS scanner — do NOT open a second fallback camera screen
        return;
      }
    }

    setScannerOpen(true);
  };

  const handleImportOrder = () => {
    setRows([
      {
        id: Date.now(),
        name: 'Cooking Cream 35% (5L crate)',
        q: '20',
        lot: '',
        exp: '',
        expanded: true,
      },
    ]);
  };

  const handleAddRow = () => {
    setRows((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: 'New Ingredient Item',
        q: '',
        lot: '',
        exp: '',
        expanded: true,
      },
    ]);
  };

  const handleRemoveRow = (id) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const handleToggleExpand = (id) => {
    setRows((prev) =>
      prev.map((r) => (r.id === id ? { ...r, expanded: !r.expanded } : r))
    );
  };

  const handleUpdateField = (id, field, value) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleScanOk = (scannedLot) => {
    const lotCode =
      typeof scannedLot === 'string' && scannedLot.trim()
        ? scannedLot.trim()
        : 'LOT-8830';
    setScannerOpen(false);
    setRows((prev) => {
      if (prev.length === 0) {
        return [
          {
            id: Date.now(),
            name: 'Cooking Cream 35% (5L crate)',
            q: '20',
            lot: lotCode,
            exp: '2026-11-02',
            expanded: false,
          },
        ];
      }
      const next = [...prev];
      const last = { ...next[next.length - 1] };
      last.lot = lotCode;
      if (!last.exp) last.exp = '2026-11-02';
      if (!last.q) last.q = '20';
      last.expanded = false;
      next[next.length - 1] = last;
      return next;
    });
  };

  const handleBarcodeScanned = ({ data }) => {
    if (hasScanned || !data) return;
    setHasScanned(true);
    handleScanOk(String(data).trim());
  };

  const handleVerifyAndAdd = () => {
    if (rows.length === 0) return;
    if (onCompleteReceiving) {
      onCompleteReceiving(rows, supplier, invoice);
    }
    if (onNavigate) {
      onNavigate('stock');
    }
  };

  const itemCountLabel = `${rows.length} ${rows.length === 1 ? 'Item' : 'Items'} Ready`;
  const canSubmit = rows.length > 0;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets={true}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>INBOUND DELIVERY</Text>
            <Text style={styles.title}>Goods Receiving</Text>
          </View>
          <TouchableOpacity
            style={styles.headerLink}
            onPress={() => onNavigate && onNavigate('dashboard')}
            activeOpacity={0.7}
          >
            <Text style={styles.headerLinkText}>Cancel</Text>
          </TouchableOpacity>
        </View>

        {/* PO Card (Left Blue Strip) */}
        <View style={styles.poCard}>
          <View style={styles.poTopRow}>
            <View style={{ flex: 1 }}>
              {/* PO number is plain non-clickable heading only */}
              <Text style={styles.poHeading}>PO-2026-041</Text>
              <Icon
                name="barcode"
                color="#334155"
                style={{ width: 120, height: 22, marginTop: 6, opacity: 0.85 }}
              />
            </View>
            <View style={styles.amberPill}>
              <Icon name="diamond" size={10} color="#92400E" />
              <Text style={styles.amberPillText}>Awaiting Dock Intake</Text>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Supplier Name</Text>
            <TextInput
              style={styles.flatInput}
              value={supplier}
              onChangeText={setSupplier}
              placeholder="Supplier name"
              placeholderTextColor="#94A3B8"
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Invoice / Waybill #</Text>
            <TextInput
              style={styles.flatInput}
              value={invoice}
              onChangeText={setInvoice}
              placeholder="Invoice number"
              placeholderTextColor="#94A3B8"
            />
          </View>

          <TouchableOpacity
            style={styles.importLink}
            onPress={handleImportOrder}
            activeOpacity={0.7}
          >
            <Text style={styles.importLinkText}>Import items from this order</Text>
          </TouchableOpacity>
        </View>

        {/* Scan Crate Barcode / QR Pill Button */}
        <TouchableOpacity
          style={styles.scanButton}
          onPress={handleOpenScanner}
          activeOpacity={0.8}
        >
          <Icon name="cam" size={22} color="#1A202C" />
          <Text style={styles.scanButtonText}>Scan Crate Barcode / QR</Text>
        </TouchableOpacity>

        {/* Delivered Line Items Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Delivered Line Items</Text>
          <Text style={styles.itemCountText}>{itemCountLabel}</Text>
        </View>

        {/* Line Item Cards */}
        {rows.map((row) => {
          const isReady = Boolean(row.lot && row.exp);
          const isOpen = row.expanded || !isReady;
          return (
            <View key={row.id} style={styles.itemCard}>
              <View style={styles.itemSummaryRow}>
                <TouchableOpacity
                  style={styles.itemSummaryLeft}
                  onPress={() => handleToggleExpand(row.id)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.itemName}>{row.name}</Text>
                  <Text style={styles.itemSub}>
                    {row.q || '—'} · {row.lot || 'Lot missing'} · {row.exp || 'Expiry missing'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.itemActions}>
                  {isReady ? (
                    <TouchableOpacity
                      style={styles.roundActionTouch}
                      onPress={() => handleToggleExpand(row.id)}
                      accessibilityLabel="Item verified"
                    >
                      <View style={styles.okCircle}>
                        <Icon name="check" size={16} color="#166534" />
                      </View>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.missingPill}>
                      <Text style={styles.missingPillText}>
                        {!row.lot ? 'Lot Missing' : 'Expiry Missing'}
                      </Text>
                    </View>
                  )}

                  <TouchableOpacity
                    style={styles.roundActionTouch}
                    onPress={() => handleRemoveRow(row.id)}
                    accessibilityLabel="Remove item"
                  >
                    <View style={styles.removeCircle}>
                      <Icon name="x" size={16} color="#DC2626" />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {isOpen && (
                <View style={styles.itemEditor}>
                  <View style={styles.editorRow2}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.editorLabel}>Qty (kg / units)</Text>
                      <TextInput
                        style={styles.editorInput}
                        value={row.q}
                        onChangeText={(v) => handleUpdateField(row.id, 'q', v)}
                        keyboardType="decimal-pad"
                        placeholder="25"
                        placeholderTextColor="#94A3B8"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.editorLabel}>Lot / Batch #</Text>
                      <TextInput
                        style={styles.editorInput}
                        value={row.lot}
                        onChangeText={(v) => handleUpdateField(row.id, 'lot', v)}
                        placeholder="LOT-8830"
                        placeholderTextColor="#94A3B8"
                      />
                    </View>
                  </View>
                  <View>
                    <Text style={styles.editorLabel}>Lot Expiry Date</Text>
                    <TextInput
                      style={styles.editorInput}
                      value={row.exp}
                      onChangeText={(v) => handleUpdateField(row.id, 'exp', v)}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>
                </View>
              )}
            </View>
          );
        })}

        {/* Add Another Item Row */}
        <TouchableOpacity
          style={styles.addRowBtn}
          onPress={handleAddRow}
          activeOpacity={0.7}
        >
          <Icon name="plus" size={18} color="#2F3B52" />
          <Text style={styles.addRowText}>Add Another Item Row</Text>
        </TouchableOpacity>

        {/* Verify & Add to Active Stock Primary Green CTA */}
        <TouchableOpacity
          style={[styles.verifySubmitBtn, !canSubmit && styles.verifySubmitBtnDisabled]}
          onPress={handleVerifyAndAdd}
          disabled={!canSubmit}
          activeOpacity={0.85}
        >
          <Icon name="check" size={20} color={canSubmit ? '#FFFFFF' : '#94A3B8'} />
          <Text style={[styles.verifySubmitText, !canSubmit && styles.verifySubmitTextDisabled]}>
            Verify & Add to Active Stock
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Full-Screen Live Camera Barcode / QR Scanner Modal (fallback if OS scanner unavailable) */}
      <Modal
        visible={scannerOpen}
        transparent={false}
        presentationStyle="fullScreen"
        animationType="slide"
        onRequestClose={() => setScannerOpen(false)}
      >
        <View style={styles.cameraFullScreen}>
          {permission?.granted ? (
            <>
              <CameraView
                style={{ position: 'absolute', top: 0, left: 0, width: screenW, height: screenH }}
                facing="back"
                barcodeScannerSettings={{
                  barcodeTypes: ['qr', 'ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e', 'pdf417'],
                }}
                onBarcodeScanned={hasScanned ? undefined : handleBarcodeScanned}
                onMountError={(e) => setCamError(e?.message || 'Camera preview failed to start.')}
              />
              <View style={styles.cameraOverlay} pointerEvents="box-none">
                <View style={styles.cameraTopBar}>
                  <Text style={styles.cameraTopTitle}>Scan Crate Barcode / QR</Text>
                  <TouchableOpacity
                    style={styles.cameraCloseIconBtn}
                    onPress={() => setScannerOpen(false)}
                    accessibilityLabel="Close scanner"
                  >
                    <Icon name="x" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.cameraCenterGuide} pointerEvents="none">
                  <View style={styles.cameraGuideBox}>
                    <View style={styles.laserLine} />
                  </View>
                  <View style={styles.viewfinderLabelPill}>
                    <Text style={styles.viewfinderText}>
                      {camError || 'Point camera at crate barcode or QR code'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cameraBottomBar}>
                  <TouchableOpacity
                    style={styles.sheetPrimaryBtn}
                    onPress={() => handleScanOk('LOT-8830')}
                  >
                    <Text style={styles.sheetPrimaryText}>Use demo code (LOT-8830)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.cameraCancelBtn}
                    onPress={() => setScannerOpen(false)}
                  >
                    <Text style={styles.cameraCancelText}>Close Camera</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.permFullWrap}>
              <Icon name="cam" size={40} color="#94A3B8" />
              <Text style={styles.permTitle}>Camera Permission Required</Text>
              <Text style={styles.permText}>
                {permission && permission.canAskAgain === false
                  ? 'Camera access was denied. Enable Camera in phone settings to scan live barcodes.'
                  : 'Allow KitchenOps to open your camera to scan delivery crate barcodes and QR codes.'}
              </Text>
              {permission && permission.canAskAgain === false ? (
                <TouchableOpacity
                  style={styles.permBtn}
                  onPress={() => Linking.openSettings()}
                  activeOpacity={0.8}
                >
                  <Text style={styles.permBtnText}>Open Phone Settings</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.permBtn}
                  onPress={requestPermission}
                  activeOpacity={0.8}
                >
                  <Text style={styles.permBtnText}>Allow Camera</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.sheetPrimaryBtn, { width: '100%', marginTop: 12 }]}
                onPress={() => handleScanOk('LOT-8830')}
              >
                <Text style={styles.sheetPrimaryText}>Use demo code (LOT-8830)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.cameraCancelBtn, { width: '100%' }]}
                onPress={() => setScannerOpen(false)}
              >
                <Text style={styles.cameraCancelText}>Close</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </KeyboardAvoidingView>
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

  // PO Card
  poCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderLeftWidth: 3.5,
    borderLeftColor: '#2563EB',
    padding: 18,
    gap: 12,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  poTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  poHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A202C',
  },
  amberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  amberPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#92400E',
  },
  fieldGroup: {
    gap: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  flatInput: {
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    fontSize: 15,
    fontWeight: '600',
    color: '#1A202C',
    paddingVertical: 6,
  },
  importLink: {
    minHeight: 48,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  importLinkText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#2F3B52',
  },

  // Scan Button
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  scanButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1A202C',
  },

  // Section Header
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
  itemCountText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#475569',
  },

  // Line Item Card
  itemCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  itemSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 52,
  },
  itemSummaryLeft: {
    flex: 1,
    gap: 3,
  },
  itemName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 19,
  },
  itemSub: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  roundActionTouch: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  okCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  missingPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  missingPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#92400E',
  },
  itemEditor: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 10,
    paddingBottom: 6,
    gap: 10,
  },
  editorRow2: {
    flexDirection: 'row',
    gap: 10,
  },
  editorLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  editorInput: {
    minHeight: 48,
    backgroundColor: '#EEF2F6',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    fontSize: 14.5,
    color: '#1A202C',
  },

  // Add Row
  addRowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  addRowText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#2F3B52',
  },

  // Primary Green Verify Button (#2F7D55)
  verifySubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 54,
    borderRadius: 999,
    backgroundColor: '#2F7D55',
    shadowColor: '#166534',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
    elevation: 4,
  },
  verifySubmitBtnDisabled: {
    backgroundColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  verifySubmitText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  verifySubmitTextDisabled: {
    color: '#94A3B8',
  },

  // Scanner Modal
  // Full-Screen Live Camera Modal
  cameraFullScreen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 16 : 52,
    paddingBottom: 28 + androidNavInset,
    paddingHorizontal: 20,
  },
  cameraTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  cameraTopTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  cameraCloseIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraCenterGuide: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  cameraGuideBox: {
    width: '86%',
    height: 200,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  laserLine: {
    width: '90%',
    height: 2,
    backgroundColor: '#EF4444',
  },
  viewfinderLabelPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  viewfinderText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  cameraBottomBar: {
    gap: 10,
  },
  cameraCancelBtn: {
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraCancelText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '600',
  },
  permFullWrap: {
    flex: 1,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 12,
  },
  permTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
    textAlign: 'center',
  },
  permText: {
    color: '#CBD5E1',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  permBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 999,
    marginTop: 6,
  },
  permBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  sheetPrimaryBtn: {
    backgroundColor: '#2F3B52',
    minHeight: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetPrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
