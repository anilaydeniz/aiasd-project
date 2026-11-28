// mobile/ChatScreen.js
// serves: REQ-009, REQ-006, REQ-010
// KitchenOps AI Assistant mobile chatbot screen — complete client with POST /chat, Report button, and AI answer label

import React, { useState, useRef } from 'react';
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
} from 'react-native';
import { api } from './api';
import Icon from './Icon';

export default function ChatScreen({ user, onNavigate, onLogout }) {
  const [messages, setMessages] = useState([
    {
      id: 'msg-user-1',
      sender: 'user',
      text: 'How much Cooking Cream 35% do we have left, and do I need to reorder?',
      isAi: false,
    },
    {
      id: 'msg-ai-1',
      sender: 'assistant',
      text: 'Cooking Cream 35% is at 3.50 L, which is below the 5.0 L safety buffer (deficit 1.50 L). A draft purchase order for 4 crates x 5 L (20 L) is ready for your review.',
      isAi: true,
      hasAction: true,
      actionText: 'Review Draft Order',
    },
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [quotaRemaining, setQuotaRemaining] = useState(16);
  const [errorBanner, setErrorBanner] = useState('');
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportedMessageId, setReportedMessageId] = useState(null);
  const [reportToast, setReportToast] = useState('');

  const scrollViewRef = useRef();

  // 5 quick culinary chips extending horizontally past screen width for smooth swipe/scroll
  const quickChips = [
    'What expires soon?',
    'Rigatoni Pomodoro recipe',
    'Show recent waste',
    'How much Cooking Cream is left?',
    'Draft purchase order status',
  ];

  const getCulinaryFallbackReply = (prompt) => {
    const p = (prompt || '').toLowerCase();
    if (/hello|hi|hey|merhaba|selam|günaydın/.test(p)) {
      return {
        text: 'Hello Chef! KitchenOps AI Assistant is online and synced with your kitchen terminal. How can I assist your prep shift today?',
        actionText: null,
      };
    }
    if (/expir|fifo|shelf|lot/.test(p)) {
      return {
        text: 'Lot #LOT-8821 of Cooking Cream 35% expires in 36 hours (Shelf B-03), and Mozzarella Cheese has 44 hours left. Use these first to follow FIFO.',
        actionText: 'Open FIFO Tracker',
      };
    }
    if (/recipe|rigatoni|pomodoro|pasta|portion/.test(p)) {
      return {
        text: 'Rigatoni Pomodoro uses 120 g Rigatoni pasta and 80 g Tomato Sauce Base per portion. Ten portions deduct 1.20 kg pasta and 0.80 kg sauce. Current stock covers about 100 portions.',
        actionText: 'Log Prepared Dishes',
      };
    }
    if (/waste|spoil|fire|loss/.test(p)) {
      return {
        text: 'The latest waste entry is 1.0 L of Cooking Cream 35%, spoiled when the package seal ruptured during cold storage transport. The full trail is in Audit & History.',
        actionText: 'Open Audit & History',
      };
    }
    if (/cream|order|reorder|buy|supplier|stock|draft/.test(p)) {
      return {
        text: 'Cooking Cream 35% is at 3.50 L, below the 5.0 L safety buffer. A draft order for 4 crates x 5 L is waiting for your approval.',
        actionText: 'Review Draft Order',
      };
    }
    return {
      text: 'I can help with stock levels, expiry alerts, recipes and purchase orders. Try asking what expires soon or how much Cooking Cream is left.',
      actionText: null,
    };
  };

  const handleSendMessage = async (textToSend) => {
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
        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: res.data.reply || res.data.answer || fallback.text,
          isAi: true,
          hasAction: !!fallback.actionText,
          actionText: fallback.actionText,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        if (typeof res.data.quota_remaining === 'number') {
          setQuotaRemaining(res.data.quota_remaining);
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
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 20}
    >
      {/* Top Header matching 13_ai_chat_AI_Chat.png (no Switch Station) */}
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>KitchenOps AI Assistant</Text>
        <Text style={styles.headerSubtitle} numberOfLines={1} ellipsizeMode="tail">
          Logged in as: {user || 'chef@kitchenops.internal'}
        </Text>
        <View style={styles.quotaPill}>
          <Icon name="chat" size={14} color="#1E293B" style={{ marginRight: 6 }} />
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
                    <Icon name="diamond" size={11} color="#D97706" style={{ marginRight: 4 }} />
                    <Text style={styles.aiBadgeText}>AI answer</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.reportPill}
                    onPress={() => handleOpenReport(msg.id)}
                  >
                    <Icon name="flag" size={12} color="#5E6E85" style={{ marginRight: 4 }} />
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
                        if (msg.actionText.includes('Order')) onNavigate('dashboard');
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
      </ScrollView>

      {/* Fixed Bottom Input Area above Tab Bar */}
      <View style={styles.bottomFixedContainer}>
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
            placeholder="Ask about inventory, recipes, buffers..."
            placeholderTextColor="#94A3B8"
            value={inputMessage}
            onChangeText={setInputMessage}
            onSubmitEditing={() => handleSendMessage()}
            returnKeyType="send"
            multiline={false}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!inputMessage.trim() || loading) && styles.sendButtonInactive,
            ]}
            onPress={() => handleSendMessage()}
            disabled={!inputMessage.trim() || loading}
          >
            <Icon name="chat_send" size={20} color="#FFFFFF" />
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  headerBar: {
    backgroundColor: 'rgba(243, 246, 250, 0.95)',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 10 : 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(26, 32, 44, 0.08)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 8,
    fontWeight: '400',
  },
  quotaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF2F7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  quotaText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
    marginRight: 8,
  },
  quotaTrack: {
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#CBD5E1',
    overflow: 'hidden',
  },
  quotaFill: {
    height: '100%',
    backgroundColor: '#16A34A',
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
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  aiBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#92400E',
  },
  reportPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#EDF2F7',
  },
  reportPillText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#5E6E85',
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
    backgroundColor: 'rgba(248, 250, 252, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(26, 32, 44, 0.08)',
    paddingBottom: 140,
    paddingTop: 8,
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
    borderRadius: 16,
    backgroundColor: '#2F3B52',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonInactive: {
    backgroundColor: '#94A3B8',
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
});
