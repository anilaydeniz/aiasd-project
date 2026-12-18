// mobile/InventoryScreen.js
// serves: REQ-002, REQ-003, REQ-004, REQ-006
// KitchenOps Screen 07: Central Pantry Live Inventory — pixel-matched to 07_inventory.png

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Modal,
  Platform,
  StatusBar,
  Dimensions,
  Linking,
} from 'react-native';
import Icon from './Icon';
import { CameraView, useCameraPermissions } from 'expo-camera';

const screenW = Dimensions.get('window').width;
const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const CATEGORIES = ['All Items', 'Dairy', 'Dry Goods', 'Meat & Poultry', 'Produce'];

export default function InventoryScreen({ stock, onRefreshStock, onNavigate }) {
  const [selectedCategory, setSelectedCategory] = useState('All Items');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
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
            setQuery(scanned);
            setSelectedCategory('All Items');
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

  const handleBarcodeScanned = ({ data }) => {
    if (hasScanned || !data) return;
    setHasScanned(true);
    setQuery(String(data).trim());
    setSelectedCategory('All Items');
    setScannerOpen(false);
  };

  const items = useMemo(() => {
    const creamVal = typeof stock?.cream === 'number' ? stock.cream : 3.5;
    const pastaVal = typeof stock?.pasta === 'number' ? stock.pasta : 50.0;
    const sauceVal = typeof stock?.sauce === 'number' ? stock.sauce : 30.0;
    const mozzVal = typeof stock?.mozzarella === 'number' ? stock.mozzarella : 4.2;
    const chickenVal = typeof stock?.chicken === 'number' ? stock.chicken : 12.0;
    const romaineVal = typeof stock?.romaine === 'number' ? stock.romaine : 6.5;

    return [
      {
        id: 'cream',
        name: 'Cooking Cream 35%',
        category: 'Dairy',
        location: 'Chiller Shelf B-03',
        threshold: 5.0,
        unit: 'L',
        unitLong: 'Liters',
        value: creamVal,
        max: 10.0,
        lot: 'B-104',
        expLabel: ' · Exp: 36h',
      },
      {
        id: 'pasta',
        name: 'Pasta (Rigatoni)',
        category: 'Dry Goods',
        location: 'Pantry Shelf D-12',
        threshold: 5.0,
        unit: 'kg',
        unitLong: 'kg',
        value: pastaVal,
        max: 50.0,
        lot: 'P-201',
        expLabel: ' (Exp: Nov 28)',
      },
      {
        id: 'sauce',
        name: 'Tomato Sauce Base',
        category: 'Dry Goods',
        location: 'Chiller Shelf C-02',
        threshold: 4.0,
        unit: 'kg',
        unitLong: 'kg',
        value: sauceVal,
        max: 30.0,
        lot: 'S-114',
        expLabel: ' (Exp: Dec 12)',
      },
      {
        id: 'mozzarella',
        name: 'Mozzarella Cheese (Block)',
        category: 'Dairy',
        location: 'Chiller Shelf A-01',
        threshold: 2.0,
        unit: 'kg',
        unitLong: 'kg',
        value: mozzVal,
        max: 8.0,
        lot: 'M-408',
        expLabel: ' · Exp: 44h',
      },
      {
        id: 'chicken',
        name: 'Chicken Breast Fillets',
        category: 'Meat & Poultry',
        location: 'Freezer Zone F-02',
        threshold: 4.0,
        unit: 'kg',
        unitLong: 'kg',
        value: chickenVal,
        max: 20.0,
        lot: 'C-512',
        expLabel: ' (Exp: Jan 10)',
      },
      {
        id: 'romaine',
        name: 'Romaine Lettuce',
        category: 'Produce',
        location: 'Produce Cooler P-04',
        threshold: 2.5,
        unit: 'kg',
        unitLong: 'kg',
        value: romaineVal,
        max: 10.0,
        lot: 'R-310',
        expLabel: ' (Exp: Dec 06)',
      },
    ];
  }, [stock]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => {
        const matchCat = selectedCategory === 'All Items' || item.category === selectedCategory;
        const matchQuery =
          !q ||
          item.name.toLowerCase().includes(q) ||
          item.lot.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q);
        return matchCat && matchQuery;
      })
      .sort((a, b) => (a.value < a.threshold ? 0 : 1) - (b.value < b.threshold ? 0 : 1));
  }, [items, selectedCategory, query]);

  const pct = (v, m) => Math.max(0, Math.min(100, Math.round((v / m) * 100)));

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
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handlePullRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>CENTRAL PANTRY</Text>
            <Text style={styles.title}>Live Inventory</Text>
          </View>
          <TouchableOpacity
            style={styles.headerLink}
            onPress={() => onNavigate && onNavigate('dashboard')}
            activeOpacity={0.7}
          >
            <Text style={styles.headerLinkText}>Dashboard</Text>
          </TouchableOpacity>
        </View>

        {/* Horizontal Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={styles.chipTouch}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.8}
              >
                <View style={[styles.chipVisual, active && styles.chipVisualActive]}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Search Input + Camera Scan Button */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Icon name="search" size={20} color="#475569" style={{ marginRight: 10 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search ingredient or lot #..."
              placeholderTextColor="#64748B"
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {query.length > 0 && (
              <TouchableOpacity
                style={styles.clearBtn}
                onPress={() => setQuery('')}
                accessibilityLabel="Clear search"
              >
                <Icon name="x" size={16} color="#64748B" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={styles.camButton}
            onPress={handleOpenScanner}
            accessibilityLabel="Scan barcode"
            activeOpacity={0.8}
          >
            <Icon name="cam" size={22} color="#1A202C" />
          </TouchableOpacity>
        </View>

        {/* FIFO Alert Yellow Card */}
        <View style={styles.fifoAlertCard}>
          <View style={styles.fifoAlertTop}>
            <Icon name="clock" size={18} color="#92400E" style={{ marginTop: 2 }} />
            <Text style={styles.fifoAlertText}>
              <Text style={styles.fifoAlertBold}>FIFO Alert: </Text>
              Cooking Cream (Lot #B-104) expires in 36h · Shelf B-03
            </Text>
          </View>
          <TouchableOpacity
            style={styles.fifoAlertLink}
            onPress={() => onNavigate && onNavigate('fifo')}
            activeOpacity={0.7}
          >
            <Text style={styles.fifoAlertLinkText}>
              View All Expiring Batches & Shelf Locations
            </Text>
            <Icon name="chev" size={15} color="#1A202C" />
          </TouchableOpacity>
        </View>

        {/* Inventory Cards */}
        {filteredItems.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No items found</Text>
            <Text style={styles.emptySub}>
              Try clearing your search filter or choosing All Items.
            </Text>
          </View>
        ) : (
          filteredItems.map((item) => {
            const isLow = item.value < item.threshold;
            const fillPct = pct(item.value, item.max);

            if (isLow) {
              return (
                <View key={item.id} style={styles.lowCard}>
                  <View style={styles.lowHeader}>
                    <Text style={styles.lowTitle}>
                      {item.name} ({item.category})
                    </Text>
                  </View>
                  <View style={styles.lowPillWrap}>
                    <View style={styles.lowPill}>
                      <Icon name="triangle" size={10} color="#991B1B" />
                      <Text style={styles.lowPillText}>Low Stock</Text>
                    </View>
                  </View>
                  <Text style={styles.lowMeta}>
                    {item.location} · Threshold: {item.threshold.toFixed(2)} {item.unit}
                  </Text>

                  <View style={styles.lowMidRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.stockLabel}>Current Stock Level:</Text>
                      <Text style={styles.lowStockValue}>
                        {item.value.toFixed(2)} {item.unitLong}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.restockBtn}
                      onPress={() => onNavigate && onNavigate('order')}
                      activeOpacity={0.8}
                    >
                      <Icon name="plus" size={15} color="#2F3B52" />
                      <Text style={styles.restockBtnText}>Add to Restock PO</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.fifoRow}>
                    <Text style={styles.fifoRowLabel}>FIFO Lot:</Text>
                    <Text style={styles.fifoRowValue}>
                      #{item.lot}
                      {item.expLabel}
                    </Text>
                  </View>

                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${fillPct}%`, backgroundColor: '#DC2626' },
                      ]}
                    />
                  </View>
                </View>
              );
            }

            return (
              <View key={item.id} style={styles.okCard}>
                <View style={styles.okRow}>
                  <View style={styles.okLeft}>
                    <Text style={styles.okTitle}>
                      {item.name} ({item.category})
                    </Text>
                    <Text style={styles.okMeta}>
                      {item.location} · Threshold: {item.threshold.toFixed(2)} {item.unit} · #
                      {item.lot}
                      {item.expLabel}
                    </Text>
                  </View>
                  <View style={styles.okRight}>
                    <Text style={styles.stockLabelRight}>Current Stock Level:</Text>
                    <Text style={styles.okStockValue}>
                      {item.value.toFixed(2)} {item.unitLong}
                    </Text>
                    <View style={styles.inStockPill}>
                      <Icon name="check" size={12} color="#166534" />
                      <Text style={styles.inStockPillText}>In Stock</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${fillPct}%`, backgroundColor: '#16A34A' },
                    ]}
                  />
                </View>
              </View>
            );
          })
        )}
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
                  <Text style={styles.cameraTopTitle}>Scan Ingredient Barcode / QR</Text>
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
                      {camError || 'Point camera at ingredient barcode or QR code'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cameraBottomBar}>
                  <TouchableOpacity
                    style={styles.sheetPrimaryBtn}
                    onPress={() => {
                      setQuery('B-104');
                      setSelectedCategory('All Items');
                      setScannerOpen(false);
                    }}
                  >
                    <Text style={styles.sheetPrimaryText}>Use demo code (#B-104)</Text>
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
                  : 'Allow KitchenOps to open your camera to scan ingredient barcodes and QR codes.'}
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
                onPress={() => {
                  setQuery('B-104');
                  setSelectedCategory('All Items');
                  setScannerOpen(false);
                }}
              >
                <Text style={styles.sheetPrimaryText}>Use demo code (#B-104)</Text>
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
    gap: 14,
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

  // Filter Chips (48dp touch area, 34dp visual pill)
  chipsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 2,
    paddingRight: 16,
  },
  chipTouch: {
    minHeight: 48,
    justifyContent: 'center',
  },
  chipVisual: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 246, 250, 0.88)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipVisualActive: {
    backgroundColor: '#2F3B52',
    borderColor: '#2F3B52',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A202C',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // Search Row
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    height: 50,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#1A202C',
  },
  clearBtn: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  camButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },

  // FIFO Alert Banner
  fifoAlertCard: {
    backgroundColor: '#FEF9C3',
    borderRadius: 16,
    borderLeftWidth: 3.5,
    borderLeftColor: '#D97706',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 4,
  },
  fifoAlertTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  fifoAlertText: {
    flex: 1,
    fontSize: 14.5,
    color: '#92400E',
    lineHeight: 20,
  },
  fifoAlertBold: {
    fontWeight: '700',
    color: '#92400E',
  },
  fifoAlertLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
  },
  fifoAlertLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1A202C',
    flexShrink: 1,
  },

  // Low Stock Card
  lowCard: {
    backgroundColor: '#FEE2E2',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
    padding: 16,
    gap: 10,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  lowHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  lowTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 22,
    flexShrink: 1,
  },
  lowPillWrap: {
    flexDirection: 'row',
  },
  lowPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(254, 202, 202, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lowPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#991B1B',
  },
  lowMeta: {
    fontSize: 13.5,
    color: '#475569',
  },
  lowMidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  stockLabel: {
    fontSize: 13.5,
    color: '#475569',
  },
  lowStockValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#991B1B',
    marginTop: 2,
  },
  restockBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(248, 250, 252, 0.92)',
    borderWidth: 1.5,
    borderColor: '#2F3B52',
  },
  restockBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#2F3B52',
  },
  fifoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  fifoRowLabel: {
    fontSize: 13.5,
    color: '#475569',
  },
  fifoRowValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A202C',
  },
  progressTrack: {
    height: 3.5,
    borderRadius: 4,
    backgroundColor: '#CBD5E1',
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },

  // In Stock Card
  okCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderLeftWidth: 3.5,
    borderLeftColor: '#16A34A',
    padding: 15,
    gap: 10,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  okRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  okLeft: {
    flex: 1,
    gap: 4,
  },
  okTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 20,
  },
  okMeta: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  okRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  stockLabelRight: {
    fontSize: 12.5,
    color: '#475569',
  },
  okStockValue: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#1A202C',
  },
  inStockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  inStockPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#166534',
  },

  // Empty state
  emptyCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A202C',
  },
  emptySub: {
    fontSize: 13.5,
    color: '#475569',
    textAlign: 'center',
  },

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
