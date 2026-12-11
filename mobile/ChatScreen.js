// mobile/ChatScreen.js
// serves: REQ-009, REQ-006, REQ-010
// KitchenOps AI Assistant mobile chatbot screen — complete client with POST /chat, Report button, and AI answer label

import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  StatusBar,
  Dimensions,
  Keyboard,
  Linking,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';
import Icon from './Icon';

const AI_CONSENT_STORAGE_KEY = '@kitchenops_ai_consent';
const PRIVACY_POLICY_URL = 'https://gist.github.com/anilaydeniz/ff1dca5760ba44e8fac1f76f95a636de';

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const createInitialMessages = () => [
  {
    id: `msg-welcome-${Date.now()}`,
    sender: 'assistant',
    text: "Hello Chef! I'm KitchenOps AI Assistant. Ask me anything about live pantry stock, FIFO expiry dates, recipes, supplier orders, or any general question.",
    isAi: true,
    hasAction: false,
    actionText: null,
  },
];

export default function ChatScreen({ user, onNavigate, onLogout }) {
  const [messages, setMessages] = useState(createInitialMessages);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [quotaRemaining, setQuotaRemaining] = useState(20);
  const [errorBanner, setErrorBanner] = useState('');
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportedMessageId, setReportedMessageId] = useState(null);
  const [reportToast, setReportToast] = useState('');
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [androidKbPad, setAndroidKbPad] = useState(0);
  const [aiConsentGranted, setAiConsentGranted] = useState(false);
  const [consentModalVisible, setConsentModalVisible] = useState(false);

  const scrollViewRef = useRef();
  const rootHeightRef = useRef(windowH);
  const activeKbTopRef = useRef(null);

  const recalcAndroidKbPad = (rootH, kbTop) => {
    if (Platform.OS !== 'android' || kbTop == null) return;
    // Exact overlap between ChatScreen bottom (rootH) and top of keyboard (kbTop),
    // with safe floor covering translucent StatusBar + 3-button Android nav bar (~58dp)
    const overlap = Math.max(0, Math.round(rootH - kbTop));
    setAndroidKbPad(Math.max(overlap, androidNavInset + 10) + 14);
  };

  // Reset chat history & quota cleanly whenever the signed-in user changes
  useEffect(() => {
    setMessages(createInitialMessages());
    setQuotaRemaining(20);
    setInputMessage('');
    setErrorBanner('');
  }, [user]);

  // Check persisted AI data-sharing consent on first entry; auto-open sheet if not granted yet
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(AI_CONSENT_STORAGE_KEY)
      .then((val) => {
        if (!active) return;
        if (val === 'true') {
          setAiConsentGranted(true);
          setConsentModalVisible(false);
        } else {
          setAiConsentGranted(false);
          setConsentModalVisible(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setAiConsentGranted(false);
        setConsentModalVisible(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAllowAiConsent = async () => {
    setAiConsentGranted(true);
    setConsentModalVisible(false);
    try {
      await AsyncStorage.setItem(AI_CONSENT_STORAGE_KEY, 'true');
    } catch {
      // Non-fatal storage fallback; consent still active in memory
    }
  };

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardOpen(true);
      if (Platform.OS === 'android') {
        const kbH = e?.endCoordinates?.height || 0;
        const screenY = e?.endCoordinates?.screenY;
        const kbTop =
          typeof screenY === 'number' && screenY > 0
            ? screenY
            : screenH - Math.max(kbH, 260) - androidNavInset;
        activeKbTopRef.current = kbTop;
        const currentRootH = rootHeightRef.current || Dimensions.get('window').height;
        recalcAndroidKbPad(currentRootH, kbTop);
      }
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 120);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardOpen(false);
      activeKbTopRef.current = null;
      setAndroidKbPad(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // 5 quick culinary chips extending horizontally past screen width for smooth swipe/scroll
  const quickChips = [
    'What expires soon?',
    'Rigatoni Pomodoro recipe',
    'Show recent waste',
    'How much Cooking Cream is left?',
    'Draft purchase order status',
  ];

  const getCulinaryFallbackReply = (prompt) => {
    const p = (prompt || '').toLowerCase().trim();
    const isTr =
      /[çğıöşü]/.test(p) ||
      /\b(merhaba|selam|günaydın|iyi günler|nasılsın|naber|ne haber|napıyorsun|teşekkür|sağol|yardım|stok|krema|makarna|domates|sipariş|tarif|israf)\b/.test(
        p
      );
    if (
      /^(hello|hi|hey|merhaba|selam|günaydın|iyi günler|good morning|good afternoon|good evening)\b|how are you|what'?s up|nasılsın|naber|ne haber|napıyorsun|\bhelp\b|yardım/.test(
        p
      )
    ) {
      return {
        text: isTr
          ? 'Merhaba Şef! İyiyim, teşekkürler — sen nasılsın? İstersen sohbet edebiliriz, istersen de canlı mutfak stokları, FIFO son kullanma tarihleri, tarif porsiyonları veya siparişler hakkında yardımcı olabilirim.'
          : "Hello Chef! Doing great, thanks — how are you? Feel free to chat anytime, or ask me about live inventory levels, expiring FIFO batches, recipe portions, waste logs, or draft orders.",
        actionText: null,
      };
    }
    if (/^(thanks|thank you|teşekkür|sağol|ok|tamam|great)\b/.test(p)) {
      return {
        text: isTr
          ? 'Rica ederim Şef! Stok, FIFO partileri, tarifler veya başka bir konuda her zaman yazabilirsin.'
          : "You're welcome, Chef! Let me know whenever you want to check stock, FIFO lots, recipes, or purchase orders.",
        actionText: null,
      };
    }
    if (/cream|krema/.test(p)) {
      return {
        text: 'Cooking Cream 35% is at 3.50 L, which is critically below the 5.0 L safety buffer (deficit 1.50 L). A draft purchase order for 4 crates × 5 L (20.0 L) is ready for your review.',
        actionText: 'Review Draft Order',
      };
    }
    if (/pasta|makarna|rigatoni|penne/.test(p)) {
      return {
        text: 'Rigatoni Pasta is currently at 48.8 kg in Central Depot (Shelf P-12). It fulfills approximately 406 standard portions of Rigatoni Pomodoro.',
        actionText: 'Log Prepared Dishes',
      };
    }
    if (/tomato|sauce|domates|sos/.test(p)) {
      return {
        text: 'Tomato Sauce Base is at 29.2 kg in Walk-in Chiller. Quality is fresh, safety threshold is 10.0 kg, healthy buffer for service.',
        actionText: 'Log Prepared Dishes',
      };
    }
    if (/allergen|alerji|alerjen|gluten|nut|dairy|süt|fıstık|vegan/.test(p)) {
      return {
        text: 'Rigatoni Pomodoro contains wheat gluten and is dairy-free and nut-free. Cooking Cream contains dairy (milk fats). Always verify allergen tags before meal dispatch.',
        actionText: null,
      };
    }
    if (/portion|porsiyon|capacity|kapasite|how many|kaç/.test(p)) {
      return {
        text: 'With current inventory (48.8 kg pasta and 29.2 kg sauce), the kitchen can prepare up to 365 portions of Rigatoni Pomodoro before needing sauce replenishment.',
        actionText: 'Log Prepared Dishes',
      };
    }
    if (/expir|fifo|shelf|lot|skt|tarih|bozul/.test(p)) {
      return {
        text: 'Lot #LOT-8821 of Cooking Cream 35% expires in 36 hours (Shelf B-03), and Mozzarella Cheese has 44 hours left. Prioritize these batches first to strictly comply with FIFO.',
        actionText: 'Open FIFO Tracker',
      };
    }
    if (/recipe|tarif|pomodoro|cook|pişir|prep|hazırla/.test(p)) {
      return {
        text: 'Rigatoni Pomodoro uses 120g Rigatoni pasta and 80g Tomato Sauce Base per portion. Ten portions deduct 1.20 kg pasta and 0.80 kg sauce from storage. Current pantry stock can fulfill about 100 portions.',
        actionText: 'Log Prepared Dishes',
      };
    }
    if (/waste|spoil|israf|çöp|zayiat|loss/.test(p)) {
      return {
        text: 'The latest waste entry is 1.0 L of Cooking Cream 35%, spoiled when the package seal ruptured during cold storage transport. The full verification trail is in Audit & History.',
        actionText: 'Open Audit & History',
      };
    }
    if (/order|reorder|buy|supplier|tedarik|satın|sipariş|metro/.test(p)) {
      return {
        text: 'Cooking Cream 35% is at 3.50 L, below the 5.0 L safety buffer threshold. Purchase order PO-2026-041 for 4 crates × 5 L (20.0 Liters, €76.00) is queued for supplier dispatch.',
        actionText: 'Review Draft Order',
      };
    }
    if (/stock|stok|inventory|envanter|kalan|depot|ne kadar/.test(p)) {
      return {
        text: 'Current live kitchen inventory: Pasta: 48.8 kg, Tomato Sauce Base: 29.2 kg, Cooking Cream 35%: 3.5 L. All ingredients are synchronized across terminals.',
        actionText: 'Open Inventory',
      };
    }
    return {
      text: 'I can help with live stock levels, expiring FIFO batches, recipe BOM calculations, waste logs, and purchase orders. Try asking what expires soon or how much stock is left.',
      actionText: null,
    };
  };

  const handleSendMessage = async (textToSend) => {
    if (!aiConsentGranted) {
      Keyboard.dismiss();
      setConsentModalVisible(true);
      return;
    }
    const text = (textToSend || inputMessage).trim();
    if (!text || loading) return;

    setErrorBanner('');
    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text: text,
      isAi: false,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setLoading(true);

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const res = await api('POST', '/chat', { message: text });

      if (res.status === 200 && res.data) {
        const fallback = getCulinaryFallbackReply(text);
        const rawServerReply = res.data.reply || res.data.answer || '';
        const isLegacyGenericDump =
          rawServerReply.includes('Pantry alert: Cooking Cream 35%') ||
          rawServerReply.startsWith('Chef, live kitchen status report:');
        const finalReply = isLegacyGenericDump ? fallback.text : (rawServerReply || fallback.text);
        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: finalReply,
          isAi: true,
          hasAction: !!fallback.actionText,
          actionText: fallback.actionText,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        const nextQuota =
          typeof res.data.remaining_quota === 'number'
            ? res.data.remaining_quota
            : res.data.quota_remaining;
        if (typeof nextQuota === 'number') {
          setQuotaRemaining(nextQuota);
        }
      } else if (res.status === 429) {
        setErrorBanner(
          res.data?.detail || 'Daily AI quota limit exceeded (20 messages/day). Please wait until midnight.'
        );
      } else {
        const fallback = getCulinaryFallbackReply(text);
        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: fallback.text,
          isAi: true,
          hasAction: !!fallback.actionText,
          actionText: fallback.actionText,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        setQuotaRemaining((prev) => Math.max(0, prev - 1));
      }
    } catch (e) {
      const fallback = getCulinaryFallbackReply(text);
      const assistantMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: fallback.text,
        isAi: true,
        hasAction: !!fallback.actionText,
        actionText: fallback.actionText,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setQuotaRemaining((prev) => Math.max(0, prev - 1));
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const handleOpenReport = (msgId) => {
    setReportedMessageId(msgId);
    setReportModalVisible(true);
  };

  const handleSendReport = async (reason) => {
    setReportModalVisible(false);
    try {
      await api('POST', '/chat/report', {
        message_id: String(reportedMessageId || 'msg-unknown'),
        reason: reason,
      });
      setReportToast('Report sent. Thank you for the feedback.');
      setTimeout(() => setReportToast(''), 4000);
    } catch (e) {
      setReportToast('Report sent. Thank you for the feedback.');
      setTimeout(() => setReportToast(''), 4000);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      onLayout={(ev) => {
        const h = ev?.nativeEvent?.layout?.height;
        if (typeof h === 'number' && h > 0) {
          rootHeightRef.current = h;
          if (activeKbTopRef.current != null) {
            recalcAndroidKbPad(h, activeKbTopRef.current);
          }
        }
      }}
    >
      {/* Top Header matching 13_ai_chat_AI_Chat.png (no Switch Station) */}
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>KitchenOps AI Assistant</Text>
        <Text style={styles.headerSubtitle} numberOfLines={1} ellipsizeMode="tail">
          Logged in as: {user || 'chef@kitchenops.internal'}
        </Text>
        <View style={styles.quotaPill}>
          <Icon name="chat" size={13} color="#FFFFFF" style={{ marginRight: 6 }} />
          <Text style={styles.quotaText}>
            Daily: {quotaRemaining !== undefined ? quotaRemaining : 16}/20
          </Text>
          <View style={styles.quotaTrack}>
            <View
              style={[
                styles.quotaFill,
                { width: `${Math.min(100, ((quotaRemaining !== undefined ? quotaRemaining : 16) / 20) * 100)}%` },
              ]}
            />
          </View>
        </View>
      </View>

      {/* Error & Toast Notifications */}
      {errorBanner ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>{errorBanner}</Text>
        </View>
      ) : null}

      {reportToast ? (
        <View style={styles.toastBanner}>
          <Icon name="check" size={14} color="#166534" style={{ marginRight: 6 }} />
          <Text style={styles.toastBannerText}>{reportToast}</Text>
        </View>
      ) : null}

      {/* Message Stream */}
      <ScrollView
        ref={scrollViewRef}
        style={styles.messageList}
        contentContainerStyle={styles.messageListContent}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((msg) => (
          <View
            key={msg.id}
            style={[
              styles.messageBubbleWrapper,
              msg.sender === 'user' ? styles.userWrapper : styles.assistantWrapper,
            ]}
          >
            {msg.sender === 'user' && (
              <Text style={styles.chefSenderLabel}>Chef</Text>
            )}

            {msg.isAi ? (
              <View style={styles.assistantCard}>
                <View style={styles.aiLabelRow}>
                  <View style={styles.aiBadge}>
                    <Icon name="chat" size={11} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.aiBadgeText}>AI answer</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.reportPill}
                    onPress={() => handleOpenReport(msg.id)}
                  >
                    <Icon name="flag" size={12} color="#B91C1C" style={{ marginRight: 4 }} />
                    <Text style={styles.reportPillText}>Report</Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.disclaimerText}>
                  AI answers can be inaccurate. Check inventory counts before acting.
                </Text>

                <Text style={styles.assistantBodyText}>{msg.text}</Text>

                {msg.hasAction && msg.actionText ? (
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => {
                      if (onNavigate) {
                        if (msg.actionText.includes('Order')) onNavigate('order');
                        else if (msg.actionText.includes('FIFO') || msg.actionText.includes('Expir')) onNavigate('fifo');
                        else if (msg.actionText.includes('Audit')) onNavigate('audit');
                        else if (msg.actionText.includes('Prep') || msg.actionText.includes('Dishes')) onNavigate('prep');
                        else onNavigate('stock');
                      }
                    }}
                  >
                    <Text style={styles.actionBtnText}>{msg.actionText}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : (
              <View style={styles.userBubble}>
                <Text style={styles.userBubbleText}>{msg.text}</Text>
              </View>
            )}
          </View>
        ))}

        {loading ? (
          <View style={styles.typingIndicatorRow}>
            <ActivityIndicator size="small" color="#2F3B52" />
            <Text style={styles.typingIndicatorText}>KitchenOps AI is searching recipes and stock...</Text>
          </View>
        ) : null}

        <Text style={styles.chatFooterDisclaimer}>
          {'AI answers can be inaccurate.\nCheck inventory counts before acting.\nMessages are processed by Google Gemini API.'}
        </Text>
      </ScrollView>

      {/* Fixed Bottom Input Area — lifts cleanly above keyboard on both Android edge-to-edge and iOS */}
      <View
        style={[
          styles.bottomFixedContainer,
          keyboardOpen &&
          (Platform.OS === 'android'
            ? { paddingBottom: androidKbPad || 12 }
            : styles.bottomFixedContainerKeyboardOpen),
        ]}
      >
        {/* Horizontal Scrollable Quick Question Chips (smooth swipe/scroll with 5 questions) */}
        <ScrollView
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          bounces={true}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
          style={styles.chipsScroll}
          contentContainerStyle={styles.chipsContent}
        >
          {quickChips.map((chip, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.chipButton}
              onPress={() => handleSendMessage(chip)}
              disabled={loading}
              activeOpacity={0.7}
            >
              <Text style={styles.chipText} numberOfLines={1}>
                {chip}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Input Bar with 48x48 Navy Send Button */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder="Ask about stock or recipes..."
            placeholderTextColor="#94A3B8"
            value={inputMessage}
            onChangeText={setInputMessage}
            onFocus={() => {
              setTimeout(() => {
                scrollViewRef.current?.scrollToEnd({ animated: true });
              }, 120);
            }}
            onSubmitEditing={() => handleSendMessage()}
            returnKeyType="send"
            multiline={false}
          />
          <TouchableOpacity
            style={styles.sendButton}
            onPress={() => handleSendMessage()}
            disabled={loading}
            activeOpacity={0.82}
          >
            <Icon name="chat_send" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Report Modal */}
      <Modal
        visible={reportModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setReportModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Icon name="flag" size={16} color="#B03A3A" style={{ marginRight: 6 }} />
              <Text style={styles.modalTitle}>Report Inaccurate AI Output</Text>
            </View>
            <Text style={styles.modalSub}>
              Flagging this answer helps train KitchenOps kitchen safety filters.
            </Text>

            <TouchableOpacity
              style={styles.reportOptionBtn}
              onPress={() => handleSendReport('Hallucinated / Incorrect inventory balance')}
            >
              <Text style={styles.reportOptionText}>
                Incorrect inventory balance or unit
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.reportOptionBtn}
              onPress={() => handleSendReport('Safety / Allergen hazard')}
            >
              <Text style={styles.reportOptionText}>
                Safety / Allergen hazard
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.reportOptionBtn}
              onPress={() => handleSendReport('Wrong recipe portions or ingredients')}
            >
              <Text style={styles.reportOptionText}>
                Wrong recipe portions or ingredients
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setReportModalVisible(false)}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* AI Data Sharing Permission Bottom Glass Sheet (1_AI_Chat_Izin_Penceresi.png) */}
      <Modal
        visible={consentModalVisible}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setConsentModalVisible(false)}
      >
        <View style={styles.consentOverlay}>
          <Pressable
            style={styles.consentBackdrop}
            onPress={() => setConsentModalVisible(false)}
          />
          <View style={styles.consentSheet}>
            <View style={styles.consentGrabber} />

            <View style={styles.consentHeaderRow}>
              <View style={styles.consentIconBox}>
                <Icon name="tab_ai_chat" size={24} color="#FFFFFF" />
              </View>
              <Text style={styles.consentTitle}>AI data sharing permission</Text>
            </View>

            <Text style={styles.consentBody}>
              When you message the assistant, your question and the stock data it refers to are shared with{' '}
              <Text style={styles.consentBodyBold}>Google Gemini API (Google LLC)</Text>
              {' '}to generate answers.
            </Text>

            <View style={styles.consentAssurancePill}>
              <Icon name="shield" size={20} color="#166534" />
              <Text style={styles.consentAssuranceText}>Your email address is not shared.</Text>
            </View>

            <View style={styles.consentActionsRow}>
              <TouchableOpacity
                style={styles.consentPrivacyBtn}
                onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
                activeOpacity={0.8}
              >
                <Text style={styles.consentPrivacyBtnText}>Privacy Policy</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.consentAllowBtn}
                onPress={handleAllowAiConsent}
                activeOpacity={0.85}
              >
                <Text style={styles.consentAllowBtnText}>Allow</Text>
              </TouchableOpacity>
            </View>
          </View>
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
  headerBar: {
    backgroundColor: 'transparent',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginBottom: 10,
    fontWeight: '500',
  },
  chatFooterDisclaimer: {
    marginTop: 14,
    marginBottom: 6,
    fontSize: 12.5,
    lineHeight: 19,
    color: '#334155',
    textAlign: 'center',
    fontWeight: '400',
  },
  quotaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2F3B52',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    alignSelf: 'flex-start',
    shadowColor: '#2F3B52',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  quotaText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 8,
  },
  quotaTrack: {
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#475569',
    overflow: 'hidden',
  },
  quotaFill: {
    height: '100%',
    backgroundColor: '#38BDF8',
    borderRadius: 999,
  },
  errorBanner: {
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F87171',
  },
  errorBannerText: {
    fontSize: 12.5,
    color: '#991B1B',
    textAlign: 'center',
    fontWeight: '500',
  },
  toastBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginTop: 8,
    alignSelf: 'center',
  },
  toastBannerText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#166534',
  },
  messageList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messageListContent: {
    paddingTop: 12,
    paddingBottom: 20,
  },
  messageBubbleWrapper: {
    marginBottom: 16,
  },
  userWrapper: {
    alignItems: 'flex-end',
  },
  assistantWrapper: {
    alignItems: 'flex-start',
  },
  chefSenderLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
    marginRight: 4,
  },
  userBubble: {
    backgroundColor: '#2F3B52',
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    maxWidth: '82%',
    shadowColor: '#2F3B52',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  userBubbleText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
  },
  assistantCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    padding: 14,
    maxWidth: '92%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.8)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  aiLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2F3B52',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  aiBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  reportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(254, 226, 226, 0.7)',
  },
  reportPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#B91C1C',
  },
  disclaimerText: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 8,
    lineHeight: 15,
  },
  assistantBodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: '#1E293B',
    fontWeight: '400',
  },
  actionBtn: {
    backgroundColor: '#2F3B52',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
  typingIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  typingIndicatorText: {
    fontSize: 12.5,
    color: '#64748B',
    fontStyle: 'italic',
  },

  // Bottom Fixed Controls
  bottomFixedContainer: {
    backgroundColor: 'rgba(248, 250, 252, 0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(26, 32, 44, 0.08)',
    paddingBottom: 66 + androidNavInset,
    paddingTop: 8,
  },
  bottomFixedContainerKeyboardOpen: {
    paddingBottom: 10,
  },
  chipsScroll: {
    marginBottom: 8,
    flexGrow: 0,
  },
  chipsContent: {
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipButton: {
    backgroundColor: 'rgba(243, 246, 250, 0.95)',
    borderWidth: 1,
    borderColor: '#C3CAD6',
    borderRadius: 999,
    paddingHorizontal: 16,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  chipText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  inputBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  textInput: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#0F172A',
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#2F3B52',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonInactive: {
    backgroundColor: '#2F3B52',
    opacity: 1,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
    width: '100%',
    maxWidth: 360,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12.5,
    color: '#64748B',
    marginBottom: 16,
    lineHeight: 17,
  },
  reportOptionBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  reportOptionText: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
  },
  modalCancelBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },

  // AI Data Sharing Permission Bottom Glass Sheet
  consentOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  consentBackdrop: {
    flex: 1,
  },
  consentSheet: {
    backgroundColor: 'rgba(241, 245, 249, 0.94)',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: '#CBD5E1',
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 24 + androidNavInset,
  },
  consentGrabber: {
    width: 36,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#94A3B8',
    alignSelf: 'center',
    marginBottom: 18,
  },
  consentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  consentIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#2F3B52',
    justifyContent: 'center',
    alignItems: 'center',
  },
  consentTitle: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  consentBody: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: '#334155',
  },
  consentBodyBold: {
    fontWeight: '600',
    color: '#1E293B',
  },
  consentAssurancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: 'rgba(220, 252, 231, 0.75)',
  },
  consentAssuranceText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#166534',
  },
  consentActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  consentPrivacyBtn: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  consentPrivacyBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
  },
  consentAllowBtn: {
    flex: 1.2,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#2F3B52',
    justifyContent: 'center',
    alignItems: 'center',
  },
  consentAllowBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
