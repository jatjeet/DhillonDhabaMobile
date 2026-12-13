import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { showAlert } from '../../utils/alert';

export const OtpScreen = ({ route, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { phone, isRegister, devMessage: initialDevMessage } = route.params || {
    phone: '9876543210',
    isRegister: false,
    devMessage: undefined,
  };

  const [step, setStep] = useState<'otp' | 'register'>('otp');
  const [devMessage, setDevMessage] = useState<string>(
    initialDevMessage || 'OTP sent successfully'
  );
  const matchedDevOtp = devMessage?.match(/\b\d{6}\b/)?.[0] || null;
  const [otp, setOtp] = useState<string>(matchedDevOtp || '');
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [timer, setTimer] = useState<number>(30);

  // Registration step states
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [isSavingProfile, setIsSavingProfile] = useState<boolean>(false);

  const { verifyOtp, requestOtp, updateProfile, user } = useAuth();

  const cleanPhone = (phone || '').replace(/\D/g, '');
  const isAdminCandidate = cleanPhone.endsWith('9876543210') || cleanPhone.endsWith('0001');

  useEffect(() => {
    let interval: any = null;
    if (timer > 0) {
      interval = setInterval(() => setTimer(prev => prev - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const navigateToRoleDestination = (userRole?: string) => {
    const role = (userRole || (isAdminCandidate ? 'admin' : 'customer')).trim().toLowerCase();
    const isAdmin = role === 'admin';

    try {
      const parent = navigation.getParent();
      const targetNav = parent || navigation;

      if (isAdmin) {
        targetNav.reset({
          index: 0,
          routes: [{ name: 'AdminDashboard' }],
        });
      } else {
        targetNav.reset({
          index: 0,
          routes: [{ name: 'MainTabs', params: { screen: 'Home' } }],
        });
      }
    } catch {
      if (isAdmin) {
        navigation.navigate('AdminDashboard');
      } else {
        navigation.navigate('MainTabs', { screen: 'Home' });
      }
    }
  };

  const handleVerify = async () => {
    if (otp.length !== 6) {
      showAlert('Invalid OTP', 'Please enter a 6-digit verification code');
      return;
    }

    try {
      setIsVerifying(true);
      const res = await verifyOtp(phone, otp);
      if (res.success) {
        const userRole = res.user?.role?.toLowerCase() || (isAdminCandidate ? 'admin' : 'customer');
        const isAdmin = userRole === 'admin';

        if (isAdmin) {
          showAlert(
            '👑 Welcome, Dhaba Admin!',
            `Logged in as ${res.user?.name || 'Kamal Dhillon'}. Redirecting to Admin Panel.`
          );
        } else {
          showAlert(
            '🍲 Welcome to Dhillon Dhaba!',
            `Logged in as ${res.user?.name || 'Customer'}. Redirecting to Customer Food Menu.`
          );
        }

        navigateToRoleDestination(userRole);
      } else {
        showAlert('Verification Failed', 'Incorrect OTP. Please check and try again.');
      }
    } catch (err: any) {
      showAlert('Error', err.response?.data?.message || 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCompleteRegistration = async () => {
    if (!name.trim()) {
      showAlert('Name Required', 'Please enter your name to complete registration');
      return;
    }

    try {
      setIsSavingProfile(true);
      await updateProfile(name.trim(), email.trim());
      navigateToRoleDestination(user?.role);
    } catch (err: any) {
      showAlert('Error', err.response?.data?.message || 'Failed to complete registration');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSkipRegistration = () => {
    navigateToRoleDestination(user?.role);
  };

  const handleResend = async () => {
    if (timer > 0) return;
    try {
      const res = await requestOtp(phone);
      setTimer(30);
      const msg = res.message || 'OTP sent successfully';
      setDevMessage(msg);
      const newOtp = msg.match(/\b\d{6}\b/)?.[0] || null;
      if (newOtp) {
        setOtp(newOtp);
        showAlert('OTP Resent', `Your verification code is: ${newOtp}`);
      } else {
        setOtp('');
        showAlert('OTP Resent', 'A new 6-digit verification code has been sent via SMS to your mobile.');
      }
    } catch (err: any) {
      showAlert('Error', err.response?.data?.message || 'Failed to resend OTP');
    }
  };

  const handleQuickFill = () => {
    if (matchedDevOtp) {
      setOtp(matchedDevOtp);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            if (step === 'register') {
              handleSkipRegistration();
            } else {
              navigation.goBack();
            }
          }}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {step === 'otp' ? (
          <View style={styles.card}>
            <View style={styles.badgeHeader}>
              <Text style={styles.stepBadge}>STEP 2 OF 2</Text>
            </View>

            <Text style={styles.title}>Verify Mobile OTP</Text>
            <Text style={styles.subtitle}>
              We sent a 6-digit verification code to{' '}
              <Text style={styles.phoneHighlight}>+91 {phone}</Text>
            </Text>

            {/* Role Destination Banner */}
            <View
              style={[
                styles.roleBadgeBanner,
                isAdminCandidate ? styles.adminRoleBanner : styles.customerRoleBanner,
              ]}
            >
              <Ionicons
                name={isAdminCandidate ? 'shield-checkmark' : 'person-circle'}
                size={18}
                color={isAdminCandidate ? '#E65100' : '#2E7D32'}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.roleBadgeTitle,
                    { color: isAdminCandidate ? '#BF360C' : '#1B5E20' },
                  ]}
                >
                  {isAdminCandidate
                    ? '👑 Identified: Dhaba Admin'
                    : '👤 Identified: Dhaba Customer'}
                </Text>
                <Text
                  style={[
                    styles.roleBadgeSubtitle,
                    { color: isAdminCandidate ? '#E65100' : '#2E7D32' },
                  ]}
                >
                  {isAdminCandidate
                    ? 'Upon verification, you will land on Admin Panel'
                    : 'Upon verification, you will land on Food Ordering Menu'}
                </Text>
              </View>
            </View>

            {/* SMS / Dev Verification Banner */}
            {matchedDevOtp ? (
              <View style={styles.otpHighlightBox}>
                <View style={styles.otpHighlightHeader}>
                  <Ionicons name="key" size={16} color={Colors.primary} />
                  <Text style={styles.otpHighlightTitle}>YOUR VERIFICATION CODE</Text>
                </View>
                <Text style={styles.otpHighlightCode}>{matchedDevOtp}</Text>
                <Text style={styles.otpHighlightSub}>
                  Pre-filled below • Tap &quot;Verify &amp; Proceed&quot; to continue
                </Text>
              </View>
            ) : (
              <View style={styles.smsSentBanner}>
                <Ionicons name="chatbubble-ellipses-outline" size={18} color="#1565C0" />
                <Text style={styles.smsSentText}>
                  Enter the 6-digit OTP sent via SMS to +91 {phone}
                </Text>
              </View>
            )}

            <TextInput
              style={styles.otpInput}
              placeholder="• • • • • •"
              placeholderTextColor={Colors.textLight}
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
              autoFocus
            />

            {/* Quick Fill Button (Dev mode only) */}
            {matchedDevOtp ? (
              <TouchableOpacity
                style={styles.quickFillBtn}
                onPress={handleQuickFill}
                activeOpacity={0.7}
              >
                <Ionicons name="flash" size={15} color={Colors.primary} />
                <Text style={styles.quickFillText}>Re-Fill Dev Code ({matchedDevOtp})</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[styles.verifyBtn, otp.length < 6 && styles.btnDisabled]}
              onPress={handleVerify}
              disabled={isVerifying || otp.length < 6}
              activeOpacity={0.8}
            >
              {isVerifying ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.verifyBtnText}>Verify & Proceed</Text>
              )}
            </TouchableOpacity>

            <View style={styles.resendRow}>
              <Text style={styles.resendText}>Didn't receive OTP? </Text>
              {timer > 0 ? (
                <Text style={styles.timerText}>Resend in {timer}s</Text>
              ) : (
                <TouchableOpacity onPress={handleResend}>
                  <Text style={styles.resendAction}>Resend Code</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : (
          /* Step 2: Complete User Registration */
          <View style={styles.card}>
            <View style={styles.welcomeBadge}>
              <Text style={styles.welcomeEmoji}>🎉</Text>
            </View>

            <Text style={styles.title}>Complete Registration</Text>
            <Text style={styles.subtitle}>
              Phone <Text style={styles.phoneHighlight}>+91 {phone}</Text> verified! Please enter your
              name to complete your Dhillon Dhaba profile.
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Your Full Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Gurpreet Singh"
                placeholderTextColor={Colors.textLight}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email Address (Optional)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. gurpreet@example.com"
                placeholderTextColor={Colors.textLight}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <TouchableOpacity
              style={[styles.verifyBtn, !name.trim() && styles.btnDisabled]}
              onPress={handleCompleteRegistration}
              disabled={isSavingProfile || !name.trim()}
              activeOpacity={0.8}
            >
              {isSavingProfile ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.verifyBtnText}>Finish & Start Ordering</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipRegisterBtn}
              onPress={handleSkipRegistration}
              activeOpacity={0.7}
            >
              <Text style={styles.skipRegisterText}>Skip for Now</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFF8E1',
  },
  topBar: {
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 54 : 36,
    paddingBottom: Spacing.xs,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.md,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  badgeHeader: {
    marginBottom: Spacing.xs,
  },
  stepBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.primary,
    backgroundColor: '#FFF8E1',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  welcomeBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFF8E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    alignSelf: 'center',
  },
  welcomeEmoji: {
    fontSize: 28,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 6,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  phoneHighlight: {
    fontWeight: '700',
    color: Colors.text,
  },
  roleBadgeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.sm,
    gap: 8,
    borderWidth: 1,
  },
  adminRoleBanner: {
    backgroundColor: '#FFF3E0',
    borderColor: '#FFE082',
  },
  customerRoleBanner: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  roleBadgeTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  roleBadgeSubtitle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  otpHighlightBox: {
    backgroundColor: '#FFF8E1',
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: '#FFD54F',
    padding: 12,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  otpHighlightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  otpHighlightTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#E65100',
    letterSpacing: 0.5,
  },
  otpHighlightCode: {
    fontSize: 32,
    fontWeight: '900',
    color: '#D84315',
    letterSpacing: 8,
    marginVertical: 4,
  },
  otpHighlightSub: {
    fontSize: 11,
    color: '#BF360C',
    textAlign: 'center',
    fontWeight: '600',
  },
  smsSentBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E3F2FD',
    borderColor: '#90CAF9',
    borderWidth: 1,
    borderRadius: BorderRadius.sm,
    padding: 12,
    marginBottom: Spacing.md,
  },
  smsSentText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#0D47A1',
  },
  hintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF3E0',
    padding: 10,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
    gap: 8,
  },
  hintText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.primaryDark,
  },
  otpInput: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 14,
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 10,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
    marginBottom: Spacing.sm,
  },
  quickFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF8E1',
    borderWidth: 1,
    borderColor: Colors.primaryLight,
    borderRadius: BorderRadius.md,
    paddingVertical: 8,
    marginBottom: Spacing.md,
    gap: 6,
  },
  quickFillText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  verifyBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  verifyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Spacing.md,
  },
  resendText: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  resendAction: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.text,
    backgroundColor: '#FAFAFA',
  },
  skipRegisterBtn: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: Spacing.xs,
  },
  skipRegisterText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
});
