// mobile/App.js
// KitchenOps main mobile container with authentication flow & 5-tab navigation bar
// Matches designer specification: Dashboard · Stock · Prep · Audit · AI Chat (5 x 78 dp = 390 dp)

import React, { useState, Component } from 'react';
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
} from 'react-native';
import LoginScreen from './LoginScreen';
import PrepScreen from './PrepScreen';
import OrderScreen from './OrderScreen';
import ChatScreen from './ChatScreen';
import Icon from './Icon';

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

// Minimal placeholder component for Stock and Audit tabs (as agreed in Section C of audit list)
function PlaceholderScreen({ title, subtitle, iconName }) {
  return (
    <View style={styles.placeholderContainer}>
      <View style={styles.placeholderCard}>
        <View style={styles.placeholderIconWrap}>
          <Icon name={iconName} size={48} color="#2F3B52" />
        </View>
        <Text style={styles.placeholderTitle}>{title}</Text>
        <Text style={styles.placeholderSubtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

export default function App() {
  const [session, setSession] = useState(null);
  // Default to prep tab or dashboard tab
  const [activeTab, setActiveTab] = useState('prep');

  const safeUser = session
    ? typeof session.user === 'object' && session.user !== null
      ? session.user.email || session.user.user || 'chef@kitchenops.internal'
      : String(session.user || 'chef@kitchenops.internal')
    : 'chef@kitchenops.internal';

  // 5 standard tabs matching designer specification (5 x 78 dp = 390 dp)
  const TABS = [
    { key: 'dashboard', label: 'Dashboard', icon: 'tab_dashboard' },
    { key: 'stock', label: 'Stock', icon: 'tab_stock' },
    { key: 'prep', label: 'Prep', icon: 'tab_prep' },
    { key: 'audit', label: 'Audit', icon: 'tab_audit' },
    { key: 'chat', label: 'AI Chat', icon: 'tab_ai_chat' },
  ];

  return (
    <ErrorBoundary>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent={true} />
      <SafeAreaView style={styles.safeContainer}>
        {!session ? (
          <LoginScreen
            onLoginSuccess={(user, token) => {
              setSession({ user, token });
            }}
          />
        ) : (
          <ImageBackground
            source={require('./assets/arka_plan_ic_ekranlar.webp')}
            style={styles.backgroundImage}
            resizeMode="cover"
          >
            <View style={styles.mainContent}>
              {activeTab === 'dashboard' && (
                <OrderScreen
                  user={safeUser}
                  onNavigate={(tab) => setActiveTab(tab)}
                  onLogout={() => setSession(null)}
                />
              )}
              {activeTab === 'stock' && (
                <PlaceholderScreen
                  title="Live Pantry Stock"
                  subtitle="FIFO batch rotation & real-time inventory levels will be available in the upcoming release."
                  iconName="box"
                />
              )}
              {activeTab === 'prep' && (
                <PrepScreen
                  user={safeUser}
                  onNavigate={(tab) => setActiveTab(tab)}
                  onLogout={() => setSession(null)}
                />
              )}
              {activeTab === 'audit' && (
                <PlaceholderScreen
                  title="Audit & History"
                  subtitle="Complete digital audit trail for inventory corrections and supplier intakes."
                  iconName="clock"
                />
              )}
              {activeTab === 'chat' && (
                <ChatScreen
                  user={safeUser}
                  onNavigate={(tab) => setActiveTab(tab)}
                  onLogout={() => setSession(null)}
                />
              )}
            </View>

            {/* 5-Tab Bottom Navigation Bar matching designer specification */}
            <View style={styles.bottomTabBar}>
              {TABS.map((tab) => {
                const isSelected = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={styles.tabItem}
                    onPress={() => setActiveTab(tab.key)}
                    activeOpacity={0.7}
                  >
                    <Icon
                      name={tab.icon}
                      size={24}
                      style={[
                        styles.tabIcon,
                        isSelected ? styles.tabIconSelected : styles.tabIconUnselected,
                      ]}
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
          </ImageBackground>
        )}
      </SafeAreaView>
    </ErrorBoundary>
  );
}

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
// Software navigation bar inset: guarantees that on Android 3-button navigation devices, the bar is lifted 48+ dp safely above system buttons (identical to Instagram)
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
  tabIconSelected: {
    opacity: 1,
  },
  tabIconUnselected: {
    opacity: 0.65,
  },
  tabLabel: {
    fontSize: 10.5,
    textAlign: 'center',
  },
  tabLabelSelected: {
    color: '#1E293B',
    fontWeight: '700',
  },
  tabLabelUnselected: {
    color: '#5E6E85',
    fontWeight: '500',
  },

  // Placeholder screen styles
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    paddingBottom: 140,
  },
  placeholderCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    maxWidth: 340,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  placeholderIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  placeholderTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  placeholderSubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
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
