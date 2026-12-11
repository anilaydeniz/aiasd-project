// mobile/LoginScreen.js
// serves: REQ-001, REQ-006
// KitchenOps mobile authentication screen: passwordless OTP login for commercial kitchen stations
// Features exact chef hat brand logo extracted from 01_index.png and floating OTP layout

import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  SafeAreaView,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  StatusBar,
  Dimensions,
} from 'react-native';
import { api, setToken } from './api';
import Icon from './Icon';

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

export default function LoginScreen({ onLoginSuccess, statusNotice, onClearNotice }) {
  const [step, setStep] = useState(1); // 1: enter email, 2: enter 4-digit code, 3: logged in
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  // Step 1: Request 4-digit verification code sent to email
  const handleRequestCode = async () => {
    if (onClearNotice) onClearNotice();
    if (!email || !email.includes('@')) {
      setMessage('Please enter a valid kitchen email address.');
      setIsError(true);
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      const res = await api('POST', '/auth/code', { email: email.trim().toLowerCase() });
      setLoading(false);

      if (res.status === 200) {
        setStep(2);
        setMessage('');
        setIsError(false);
      } else {
        const err =
          res.data && res.data.detail
            ? res.data.detail
            : 'Could not send verification code. Please try again.';
        setMessage(typeof err === 'string' ? err : 'Could not send verification code.');
        setIsError(true);
      }
    } catch (e) {
      setLoading(false);
      setMessage('Cannot reach server. Please check your connection and try again.');
      setIsError(true);
    }
  };

  // Demo / Review account sign-in (Week 10 §4.5): reads credentials from build env
  const handleDemoLogin = async () => {
    const reviewEmail = (process.env.EXPO_PUBLIC_REVIEW_EMAIL || '').trim().toLowerCase();
    const reviewCode = (process.env.EXPO_PUBLIC_REVIEW_CODE || '').trim();

    if (!reviewEmail || !reviewCode) {
      setMessage('Demo review account is not configured in this build.');
      setIsError(true);
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      const res = await api('POST', '/auth/token', {
        email: reviewEmail,
        code: reviewCode,
      });

      if (res.status === 200 && res.data && res.data.token) {
        setToken(res.data.token);
        const meRes = await api('GET', '/auth/me');
        setLoading(false);

        if (meRes.status === 200) {
          setUserProfile(meRes.data);
          setStep(3);
          setMessage('');
          if (onLoginSuccess) {
            const userStr =
              (meRes.data && (meRes.data.email || meRes.data.user)) || reviewEmail;
            onLoginSuccess(userStr, res.data.token);
          }
        } else {
          setMessage('Could not verify demo profile from server.');
          setIsError(true);
        }
      } else {
        setLoading(false);
        const err =
          res.data && res.data.detail
            ? res.data.detail
            : 'Demo login failed. Make sure the review account is active on the server.';
        setMessage(typeof err === 'string' ? err : 'Demo login failed.');
        setIsError(true);
      }
    } catch (e) {
      setLoading(false);
      setMessage('Cannot reach server for demo sign-in. Please check your connection.');
      setIsError(true);
    }
  };

  // Step 2: Verify code and obtain authentication token
  const handleVerifyCode = async () => {
    if (!code || code.trim().length !== 4) {
      setMessage('Please enter the complete 4-digit verification code.');
      setIsError(true);
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      const res = await api('POST', '/auth/token', {
        email: email.trim().toLowerCase(),
        code: code.trim(),
      });

      if (res.status === 200 && res.data && res.data.token) {
        setToken(res.data.token);
        const meRes = await api('GET', '/auth/me');
        setLoading(false);

        if (meRes.status === 200) {
          setUserProfile(meRes.data);
          setStep(3);
          setMessage('');
          if (onLoginSuccess) {
            const userStr =
              (meRes.data && (meRes.data.email || meRes.data.user)) ||
              email.trim().toLowerCase();
            onLoginSuccess(userStr, res.data.token);
          }
        } else {
          setMessage('Could not verify profile from server.');
          setIsError(true);
        }
      } else {
        setLoading(false);
        const rawErr = res.data && typeof res.data.detail === 'string' ? res.data.detail : '';
        const friendlyErr =
          !rawErr || /wrong code/i.test(rawErr)
            ? 'Wrong code. Check the e-mail and try again.'
            : rawErr;
        setMessage(friendlyErr);
        setIsError(true);
      }
    } catch (e) {
      setLoading(false);
      setMessage('Cannot reach server. Please check your connection and try again.');
      setIsError(true);
    }
  };

  return (
    <ImageBackground
      source={require('./assets/arka_plan_giris_kod.webp')}
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets={true}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {step === 1 && (
              <View style={styles.contentWrap}>
                <View style={styles.brandHeader}>
                  {/* Exact chef hat brand logo from 01_index.png */}
                  <Image
                    source={require('./assets/icons/chef_hat_logo.png')}
                    style={styles.brandIcon}
                    resizeMode="contain"
                  />
                  <Text style={styles.brandTitle}>KitchenOps</Text>
                  <Text style={styles.brandSubtitle}>
                    Commercial Kitchen Inventory & Logistics
                  </Text>
                </View>

                <View style={styles.card}>
                  <Text style={styles.cardHeaderNotice}>
                    Enter staff email to receive a login code.
                  </Text>
                  <Text style={styles.label}>E-mail address</Text>
                  <View style={styles.inputWrapper}>
                    <Icon name="mail" size={20} color="#1E293B" style={styles.inputPrefixIcon} />
                    <TextInput
                      style={styles.inputWithIcon}
                      placeholder="chef@kitchenops.internal"
                      placeholderTextColor="#94A3B8"
                      autoCapitalize="none"
                      keyboardType="email-address"
                      autoCorrect={false}
                      value={email}
                      onChangeText={setEmail}
                    />
                  </View>

                  <TouchableOpacity
                    style={[styles.primaryButton, loading && styles.buttonDisabled]}
                    onPress={handleRequestCode}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryButtonText}>Send code</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.demoButton, loading && styles.demoButtonDisabled]}
                    onPress={handleDemoLogin}
                    disabled={loading}
                  >
                    <Text style={styles.demoButtonText}>Demo</Text>
                  </TouchableOpacity>

                  <View style={styles.legalFooterRow}>
                    <TouchableOpacity
                      onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.privacyLinkText}>Privacy Policy</Text>
                    </TouchableOpacity>
                    <Text style={styles.legalDot}>·</Text>
                    <Text style={styles.versionTagText}>v{APP_VERSION_LABEL}</Text>
                  </View>

                  {message || statusNotice ? (
                    <View
                      style={[
                        styles.messageBanner,
                        isError && message ? styles.messageBannerError : styles.messageBannerSuccess,
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageBannerText,
                          isError && message ? styles.messageTextError : styles.messageTextSuccess,
                        ]}
                      >
                        {message || statusNotice}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            )}

            {step === 2 && (
              <View style={styles.step2Wrap}>
                <TouchableOpacity
                  style={styles.topBackTouch}
                  onPress={() => {
                    setStep(1);
                    setCode('');
                    setMessage('');
                    setIsError(false);
                  }}
                >
                  <Icon name="back" size={18} color="#1E293B" />
                  <Text style={styles.topBackText}>Back</Text>
                </TouchableOpacity>

                <View style={styles.step2Header}>
                  <Text style={styles.step2Title}>Enter verification code</Text>
                  <Text style={styles.step2Subtitle} numberOfLines={1} ellipsizeMode="tail">
                    Code sent to {email || 'chef@kitchenops.internal'} (Valid 10 min)
                  </Text>
                </View>

                {/* 4 Floating OTP Boxes directly on kitchen background matching 02_code.png */}
                <View style={styles.otpGrid}>
                  {[0, 1, 2, 3].map((idx) => {
                    const isActive = code.length === idx || (code.length === 4 && idx === 3);
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.otpBox,
                          isActive && styles.otpBoxActive,
                        ]}
                      >
                        <Text style={styles.otpBoxChar}>{code[idx] || ''}</Text>
                      </View>
                    );
                  })}
                  <TextInput
                    style={styles.hiddenOtpInput}
                    keyboardType="number-pad"
                    maxLength={4}
                    value={code}
                    onChangeText={setCode}
                    autoFocus
                  />
                </View>

                {/* Log in Button matching 02_code.png */}
                <TouchableOpacity
                  style={[styles.primaryButton, loading && styles.buttonDisabled]}
                  onPress={handleVerifyCode}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Log in</Text>
                  )}
                </TouchableOpacity>

                {/* Send a new code pill with 20 dp refresh icon */}
                <TouchableOpacity
                  style={styles.resendPill}
                  onPress={handleRequestCode}
                  disabled={loading}
                >
                  <Icon name="refresh" size={20} color="#2F3B52" style={{ marginRight: 8 }} />
                  <Text style={styles.resendPillText}>Send a new code (01:00)</Text>
                </TouchableOpacity>

                {message ? (
                  <View
                    style={[
                      styles.messageBanner,
                      isError ? styles.messageBannerError : styles.messageBannerSuccess,
                    ]}
                  >
                    <Text
                      style={[
                        styles.messageBannerText,
                        isError ? styles.messageTextError : styles.messageTextSuccess,
                      ]}
                    >
                      {message}
                    </Text>
                  </View>
                ) : null}
              </View>

              {statusNotice && !message ? (
              <View style={styles.deletionNoticeCard}>
                <View style={styles.deletionNoticeIconCircle}>
                  <Icon name="check" size={16} color="#166534" />
                </View>
                <Text style={styles.deletionNoticeText}>{statusNotice}</Text>
              </View>
            ) : null}

            {statusNotice && !message ? (
              <View style={styles.deletionNoticeCard}>
                <View style={styles.deletionNoticeIconCircle}>
                  <Icon name="check" size={16} color="#166534" />
                </View>
                <Text style={styles.deletionNoticeText}>{statusNotice}</Text>
              </View>
            ) : null}
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 8 : 12,
    paddingBottom: 24 + androidNavInset,
  },
  contentWrap: {
    width: '100%',
    maxWidth: 390,
    alignSelf: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  brandIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 4,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
    fontWeight: '500',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.38)', // Designer body.lgn .lcard clean frosted glass
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.65)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 1,
  },
  cardHeaderNotice: {
    fontSize: 13,
    color: '#1E293B',
    marginBottom: 16,
    fontWeight: '400',
    lineHeight: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.65)', // Matches designer body.lgn .lcard .in (seamless, removes nested box look)
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#B8BFCC',
    paddingHorizontal: 14,
    height: 52,
    marginBottom: 20,
  },
  inputPrefixIcon: {
    marginRight: 10,
  },
  inputWithIcon: {
    flex: 1,
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '500',
  },
  primaryButton: {
    backgroundColor: '#2F3B52',
    height: 52,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2F3B52',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  buttonDisabled: {
    backgroundColor: '#94A3B8',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  demoButton: {
    marginTop: 12,
    height: 46,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1.5,
    borderColor: '#2F3B52',
  },
  demoButtonDisabled: {
    opacity: 0.6,
  },
  demoButtonText: {
    color: '#2F3B52',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  deletionNoticeCard: {
    marginTop: 16,
    backgroundColor: 'rgba(243, 246, 250, 0.84)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    paddingHorizontal: 18,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    elevation: 0,
  },
  deletionNoticeIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  deletionNoticeText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: '#1E293B',
  },
  messageBanner: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
  },
  messageBannerError: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171',
  },
  messageBannerSuccess: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  messageBannerText: {
    fontSize: 13,
    textAlign: 'center',
    fontWeight: '500',
  },
  messageTextError: {
    color: '#991B1B',
  },
  messageTextSuccess: {
    color: '#166534',
  },

  // Step 2 Styles
  step2Wrap: {
    width: '100%',
    maxWidth: 390,
    alignSelf: 'center',
    paddingHorizontal: 12,
  },
  topBackTouch: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 0,
    marginBottom: 20,
    backgroundColor: 'transparent',
  },
  topBackText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0F172A',
    marginLeft: 6,
  },
  step2Header: {
    marginBottom: 28,
  },
  step2Title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
    letterSpacing: -0.4,
  },
  step2Subtitle: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '400',
  },
  otpGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 28,
    position: 'relative',
  },
  otpBox: {
    width: 68,
    height: 72,
    borderRadius: 16,
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  otpBoxActive: {
    borderColor: '#2F3B52',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
  },
  otpBoxChar: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },
  hiddenOtpInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0,
  },
  resendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 246, 250, 0.85)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    minHeight: 48,
  },
  resendPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#2F3B52',
  },
});
