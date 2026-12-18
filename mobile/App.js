// mobile/App.js
// KitchenOps main mobile container with authentication flow & 5-tab navigation bar
// Complete 13-screen implementation matching designer specification (Stage 1 + Stage 2)
// Tab bar: Dashboard · Stock · Prep · Audit · AI Chat (5 x 78 dp = 390 dp)

import React, { useState, useEffect, useCallback, Component } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  ImageBackground,
  Platform,
  StatusBar,
  Dimensions,
  Keyboard,
  AppState,
} from 'react-native';
import LoginScreen from './LoginScreen';
import DashboardScreen from './DashboardScreen';
import InventoryScreen from './InventoryScreen';
import FifoScreen from './FifoScreen';
import ReceivingScreen from './ReceivingScreen';
import AuditScreen from './AuditScreen';
import PrepScreen from './PrepScreen';
import OrderScreen from './OrderScreen';
import ChatScreen from './ChatScreen';
import Icon from './Icon';
import { api, setToken } from './api';

class ErrorBoundary extends Component {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.warn('KitchenOps UI error caught:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.errorContainer}>
          <Text style={styles.errorHeading}>Application Display Error</Text>
          <Text style={styles.errorMessage}>
            {String(this.state.error?.message || 'Unexpected display error')}
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false })}
            style={styles.restartButton}
          >
            <Text style={styles.restartButtonText}>Restart KitchenOps</Text>
          </TouchableOpacity>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

const INITIAL_STOCK = {
  pasta: 50.0,
  sauce: 30.0,
  cream: 3.5,
  mozzarella: 4.2,
  chicken: 12.0,
  romaine: 6.5,
};

const INITIAL_AUDIT_EVENTS = [
  {
    id: 'ev-1',
    category: 'Prep Deductions',
    time: '14:22',
    actor: 'Chef Ahmet',
    code: '#TX-9041',
    badgeType: 'green',
    headline: '-10 Portions Rigatoni Pomodoro',
    detail: '-1.20 kg Pasta, -0.80 kg Sauce',
    isNegative: true,
    note: 'Oldest Lot #P-201 prioritized',
  },
  {
    id: 'ev-2',
    category: 'Goods Receiving',
    time: '11:05',
    actor: 'Mehmet (Intake Staff)',
    code: '#RC-881',
    badgeType: 'green',
    headline: '+20 L Cooking Cream 35%',
    detail: 'Wholesale Dairy & Produce Logistics · INV-881',
    isNegative: false,
    note: 'Lot #LOT-8821 (Exp: Oct 20)',
  },
  {
    id: 'ev-3',
    category: 'Waste & Spoilage',
    time: '09:30',
    actor: 'Chef Ahmet',
    code: '#WS-401',
    badgeType: 'red',
    headline: '-1.0 L Cooking Cream (Spoilage)',
    detail: '',
    isNegative: false,
    note: 'Recorded Reason: Package seal ruptured during cold storage transport',
  },
];

// Designer Section B: Exact mapping from screen route to highlighted bottom tab
const ROUTE_TO_TAB = {
  dashboard: 'dashboard',
  receiving: 'dashboard',
  order: 'dashboard',
  stock: 'stock',
  fifo: 'stock',
  prep: 'prep',
  audit: 'audit',
  chat: 'chat',
};

const formatNowTime = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

export default function App() {
  const [session, setSession] = useState(null);
  const [activeRoute, setActiveRoute] = useState('dashboard');
  const [stock, setStock] = useState(INITIAL_STOCK);
  const [lotVerified, setLotVerified] = useState(false);
  const [lotDone, setLotDone] = useState(false);
  const [receivedDone, setReceivedDone] = useState(false);
  const [auditEvents, setAuditEvents] = useState(INITIAL_AUDIT_EVENTS);
  const [globalToast, setGlobalToast] = useState('');
  const [loginNotice, setLoginNotice] = useState('');
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const syncStockFromServer = useCallback(async () => {
    try {
      const res = await api('GET', '/inventory/levels');
      if (res.status === 200 && res.data) {
        const items = res.data.items || res.data.inventory || res.data;
        if (items && typeof items === 'object') {
          setStock((prev) => ({
            ...prev,
            pasta: typeof items.pasta === 'number' ? Number(items.pasta) : prev.pasta,
            sauce:
              typeof items.tomato_sauce === 'number' ? Number(items.tomato_sauce) : prev.sauce,
            cream:
              typeof items.cooking_cream === 'number' ? Number(items.cooking_cream) : prev.cream,
          }));
        }
      }
    } catch (e) {
      // Keep last known stock if server is temporarily unreachable
    }
  }, []);

  useEffect(() => {
    if (!session) return;
    if (activeRoute === 'dashboard' || activeRoute === 'stock' || activeRoute === 'prep') {
      syncStockFromServer();
    }
  }, [session, activeRoute, syncStockFromServer]);

  useEffect(() => {
    if (!session) return;
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        syncStockFromServer();
      }
    });
    return () => sub.remove();
  }, [session, syncStockFromServer]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const safeUser = session
    ? typeof session.user === 'object' && session.user !== null
      ? session.user.email || session.user.user || 'chef@kitchenops.internal'
      : String(session.user || 'chef@kitchenops.internal')
    : 'chef@kitchenops.internal';

  const handleLogout = () => {
    setToken(null);
    setSession(null);
    setActiveRoute('dashboard');
    setStock(INITIAL_STOCK);
    setLotVerified(false);
    setLotDone(false);
    setReceivedDone(false);
    setAuditEvents(INITIAL_AUDIT_EVENTS);
    setGlobalToast('');
  };

  const handleAccountDeleted = () => {
    handleLogout();
    setLoginNotice('Your account deletion request has been submitted.');
  };

  const showToast = (msg) => {
    setGlobalToast(msg);
    setTimeout(() => setGlobalToast(''), 3500);
  };

  const navigate = (target) => {
    const aliasMap = {
      home: 'dashboard',
      inventory: 'stock',
      batch: 'fifo',
      orders: 'order',
      ai: 'chat',
    };
    const next = aliasMap[target] || target;
    setActiveRoute(next);
  };

  const handleToggleVerifyLot = () => {
    setLotVerified((prev) => {
      const next = !prev;
      if (next) {
        setLotDone(true);
        setAuditEvents((evs) => [
          {
            id: `ev-${Date.now()}`,
            category: 'FIFO Verification',
            time: formatNowTime(),
            actor: 'Chef Ahmet',
            code: `#FV-${104 + evs.length}`,
            badgeType: 'green',
            headline: 'Verified Sound: Cooking Cream 35%',
            detail: 'Lot #LOT-8821 · Walk-in Chiller A · Shelf B-03',
            isNegative: false,
            note: 'Batch inspected and approved for FIFO service priority',
          },
          ...evs,
        ]);
      }
      return next;
    });
  };

  const handleDepleteStock = ({
    recipeName,
    portions,
    pastaUsed,
    sauceUsed,
    isCreamRecipe,
    serverInventory,
    auditLogId,
  }) => {
    setStock((prev) => {
      if (serverInventory && typeof serverInventory === 'object') {
        return {
          ...prev,
          pasta:
            typeof serverInventory.pasta === 'number'
              ? Number(serverInventory.pasta)
              : prev.pasta,
          sauce:
            typeof serverInventory.tomato_sauce === 'number'
              ? Number(serverInventory.tomato_sauce)
              : prev.sauce,
          cream:
            typeof serverInventory.cooking_cream === 'number'
              ? Number(serverInventory.cooking_cream)
              : prev.cream,
        };
      }
      return {
        ...prev,
        pasta: Math.max(0, Number((prev.pasta - pastaUsed).toFixed(2))),
        sauce: isCreamRecipe
          ? prev.sauce
          : Math.max(0, Number((prev.sauce - sauceUsed).toFixed(2))),
        cream: isCreamRecipe
          ? Math.max(0, Number((prev.cream - sauceUsed).toFixed(2)))
          : prev.cream,
      };
    });
    const refCode = auditLogId
      ? String(auditLogId).startsWith('#')
        ? String(auditLogId)
        : `#${auditLogId}`
      : `#TX-${9042 + auditEvents.length}`;
    setAuditEvents((evs) => [
      {
        id: `ev-${Date.now()}`,
        category: 'Prep Depletion',
        time: formatNowTime(),
        actor: 'Chef Ahmet',
        code: refCode,
        badgeType: 'blue',
        headline: `${portions} Portions · ${recipeName}`,
        detail: `-${pastaUsed.toFixed(2)} kg Pasta · -${sauceUsed.toFixed(2)} ${isCreamRecipe ? 'L Cream' : 'kg Sauce'}`,
        isNegative: true,
        note: 'FIFO Lot #P-201 automatically depleted',
      },
      ...evs,
    ]);
  };

  const handleConfirmWaste = (qty, reason) => {
    setStock((prev) => ({
      ...prev,
      cream: Math.max(0, Number((prev.cream - qty).toFixed(2))),
    }));
    setLotDone(true);
    setAuditEvents((prev) => [
      {
        id: `ev-${Date.now()}`,
        category: 'Waste & Spoilage',
        time: formatNowTime(),
        actor: 'Chef Ahmet',
        code: `#WS-${402 + prev.length}`,
        badgeType: 'red',
        headline: `-${qty.toFixed(1)} L Cooking Cream (${reason})`,
        detail: '',
        isNegative: false,
        note: `Recorded Reason: ${reason} · Lot #LOT-8821`,
      },
      ...prev,
    ]);
  };

  const handleCompleteReceiving = (rows, supplier, invoice) => {
    setStock((prev) => {
      const next = { ...prev };
      rows.forEach((r) => {
        const amount = parseFloat(r.q) || 0;
        if (amount <= 0) return;
        const lower = (r.name || '').toLowerCase();
        if (lower.includes('cream')) next.cream = Number((next.cream + amount).toFixed(2));
        else if (lower.includes('pasta') || lower.includes('rigatoni'))
          next.pasta = Number((next.pasta + amount).toFixed(2));
        else if (lower.includes('sauce')) next.sauce = Number((next.sauce + amount).toFixed(2));
      });
      return next;
    });
    setReceivedDone(true);
    const first = rows[0];
    setAuditEvents((prev) => [
      {
        id: `ev-${Date.now()}`,
        category: 'Goods Receiving',
        time: formatNowTime(),
        actor: 'Mehmet (Intake Staff)',
        code: `#RC-${882 + prev.length}`,
        badgeType: 'green',
        headline: `+${first?.q || '1'} ${first?.name || 'Inbound Items'}`,
        detail: `${supplier || 'Supplier'} · ${invoice || 'INV-2026-881'}`,
        isNegative: false,
        note: `${rows.length} line item${rows.length === 1 ? '' : 's'} verified into active stock`,
      },
      ...prev,
    ]);
    showToast('Inbound delivery verified and added to Active Stock.');
  };

  // 5 standard tabs matching designer specification (5 x 78 dp = 390 dp)
  const TABS = [
    { key: 'dashboard', label: 'Dashboard', icon: 'tab_dashboard' },
    { key: 'stock', label: 'Stock', icon: 'tab_stock' },
    { key: 'prep', label: 'Prep', icon: 'tab_prep' },
    { key: 'audit', label: 'Audit', icon: 'tab_audit' },
    { key: 'chat', label: 'AI Chat', icon: 'tab_ai_chat' },
  ];

  const highlightedTab = ROUTE_TO_TAB[activeRoute] || 'dashboard';

  return (
    <ErrorBoundary>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent={true} />
      <SafeAreaView style={styles.safeContainer}>
        {!session ? (
          <LoginScreen
            statusNotice={loginNotice}
            onClearNotice={() => setLoginNotice('')}
            onLoginSuccess={(user, token) => {
              setLoginNotice('');
              setSession({ user, token });
              setActiveRoute('dashboard');
            }}
          />
        ) : (
          <ImageBackground
            source={require('./assets/arka_plan_ic_ekranlar.webp')}
            style={styles.backgroundImage}
            resizeMode="cover"
          >
            <View style={styles.mainContent}>
              {activeRoute === 'dashboard' && (
                <DashboardScreen
                  stock={stock}
                  lotDone={lotDone}
                  receivedDone={receivedDone}
                  onRefreshStock={syncStockFromServer}
                  onNavigate={navigate}
                  onLogout={handleLogout}
                  onAccountDeleted={handleAccountDeleted}
                />
              )}
              {activeRoute === 'stock' && (
                <InventoryScreen
                  stock={stock}
                  onRefreshStock={syncStockFromServer}
                  onNavigate={navigate}
                />
              )}
              {activeRoute === 'fifo' && (
                <FifoScreen
                  stock={stock}
                  lotVerified={lotVerified}
                  onToggleVerify={handleToggleVerifyLot}
                  onConfirmWaste={handleConfirmWaste}
                  onNavigate={navigate}
                />
              )}
              {activeRoute === 'receiving' && (
                <ReceivingScreen
                  onCompleteReceiving={handleCompleteReceiving}
                  onNavigate={navigate}
                />
              )}
              {activeRoute === 'order' && (
                <OrderScreen
                  user={safeUser}
                  onNavigate={navigate}
                  onLogout={handleLogout}
                />
              )}
              {activeRoute === 'prep' && (
                <PrepScreen
                  user={safeUser}
                  stock={stock}
                  onDepleteStock={handleDepleteStock}
                  onRefreshStock={syncStockFromServer}
                  onNavigate={navigate}
                  onLogout={handleLogout}
                />
              )}
              {activeRoute === 'audit' && (
                <AuditScreen events={auditEvents} onNavigate={navigate} />
              )}
              {activeRoute === 'chat' && (
                <ChatScreen
                  key={safeUser}
                  user={safeUser}
                  onNavigate={navigate}
                  onLogout={handleLogout}
                />
              )}
            </View>

            {/* Global In-App Toast */}
            {globalToast ? (
              <View style={styles.globalToast}>
                <Icon name="check" size={18} color="#16A34A" />
                <Text style={styles.globalToastText}>{globalToast}</Text>
              </View>
            ) : null}

            {/* 5-Tab Bottom Navigation Bar — auto-hides while keyboard is open so inputs are never blocked */}
            {!keyboardVisible && (
              <View style={styles.bottomTabBar}>
                {TABS.map((tab) => {
                  const isSelected = highlightedTab === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      style={styles.tabItem}
                      onPress={() => navigate(tab.key)}
                      activeOpacity={0.7}
                    >
                      <Icon
                        name={tab.icon}
                        size={24}
                        color={isSelected ? '#1E293B' : '#5E6E85'}
                        style={styles.tabIcon}
                      />
                      <Text
                        style={[
                          styles.tabLabel,
                          isSelected ? styles.tabLabelSelected : styles.tabLabelUnselected,
                        ]}
                        numberOfLines={1}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ImageBackground>
        )}
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  mainContent: {
    flex: 1,
  },
  // 5 equal tabs: 390 dp / 5 = 78 dp
  bottomTabBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60 + androidNavInset,
    paddingBottom: androidNavInset,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 6,
    backgroundColor: 'rgba(248, 250, 252, 0.98)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(26, 32, 44, 0.10)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 10,
  },
  tabItem: {
    flex: 1,
    maxWidth: 78,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 4,
  },
  tabIcon: {
    width: 24,
    height: 24,
    marginBottom: 3,
  },
  tabLabel: {
    fontSize: 10.5,
    textAlign: 'center',
  },
  tabLabelSelected: {
    color: '#1E293B',
    fontWeight: '600',
  },
  tabLabelUnselected: {
    color: '#5E6E85',
    fontWeight: '500',
  },

  // Global Toast
  globalToast: {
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
    elevation: 8,
    zIndex: 30,
  },
  globalToastText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1A202C',
  },

  // Error boundary styles
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F8FAFC',
  },
  errorHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: '#B03A3A',
    marginBottom: 10,
  },
  errorMessage: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 20,
  },
  restartButton: {
    backgroundColor: '#2F3B52',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
  },
  restartButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
