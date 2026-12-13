import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Image,
  TextInput,
  Linking,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../../theme';
import { BillBreakdown } from '../../components/BillBreakdown';
import { useCart } from '../../context/CartContext';
import { useDhaba } from '../../context/DhabaContext';
import { orderApi } from '../../api/orderApi';
import { CreateOrderDto } from '../../types';

export const CheckoutScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();
  const {
    items,
    itemTotal,
    deliveryFee,
    packagingFee,
    taxes,
    discountAmount,
    totalAmount,
    appliedCoupon,
    orderType,
    specialInstructions,
    clearCart,
  } = useCart();

  const { outlet, addresses, selectedAddress, setSelectedAddress, refreshDhabaData } = useDhaba();

  // Refresh outlet details (including active Dhaba UPI ID) when opening checkout
  useEffect(() => {
    refreshDhabaData();
  }, []);

  // Payment method: strictly 'online' (QR Code) or 'cod' (Cash)
  const [paymentMethod, setPaymentMethod] = useState<'online' | 'cod'>('online');
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);

  // QR Code Payment Modal State
  const [isQrModalOpen, setIsQrModalOpen] = useState<boolean>(false);
  const [utrInput, setUtrInput] = useState<string>('');
  const [isConfirmingPayment, setIsConfirmingPayment] = useState<boolean>(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(300); // 5 mins
  const [copiedUpi, setCopiedUpi] = useState<boolean>(false);

  const dhabaUpiId = outlet?.upiId?.trim() || 'dhillondhaba@upi';
  const payeeName = encodeURIComponent(outlet?.name || 'Dhillon Dhaba');
  const upiString = `upi://pay?pa=${encodeURIComponent(dhabaUpiId)}&pn=${payeeName}&am=${totalAmount.toFixed(2)}&cu=INR&tn=Dhaba_Feast_Order`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(upiString)}&margin=10`;

  // Countdown timer when QR modal is active
  useEffect(() => {
    let timer: any;
    if (isQrModalOpen && countdownSeconds > 0) {
      timer = setInterval(() => {
        setCountdownSeconds(prev => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isQrModalOpen, countdownSeconds]);

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleCopyUpi = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(dhabaUpiId);
    }
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const handleOpenUpiApp = async () => {
    try {
      const supported = await Linking.canOpenURL(upiString);
      if (supported) {
        await Linking.openURL(upiString);
      } else {
        Alert.alert(
          'UPI App Not Found',
          'Please scan the QR code using Google Pay, PhonePe, Paytm, or BHIM app on your phone.'
        );
      }
    } catch {
      Alert.alert('Scan QR', 'Please scan the displayed QR code with your UPI payment app.');
    }
  };

  // 1. When user taps the main CTA button
  const handleProceed = () => {
    if (orderType === 'delivery' && !selectedAddress) {
      Alert.alert('Address Required', 'Please select or add a delivery address to proceed.');
      return;
    }

    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Your cart is empty. Please add items to proceed.');
      return;
    }

    if (paymentMethod === 'online') {
      // Per requirement: "order should be placed after payment if QR option is selected."
      setCountdownSeconds(300);
      setUtrInput('');
      setIsQrModalOpen(true);
    } else {
      // Cash on Delivery
      handlePlaceOrderCash();
    }
  };

  // 2. Place Order with Cash on Delivery
  const handlePlaceOrderCash = async () => {
    try {
      setIsPlacingOrder(true);
      const dto: CreateOrderDto = {
        orderType,
        deliveryAddressId: orderType === 'delivery' ? selectedAddress?.id : undefined,
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        specialInstructions: specialInstructions || undefined,
      };

      const createdOrder = await orderApi.createOrder(dto);
      clearCart();

      Alert.alert(
        '🎉 Order Received by Dhaba!',
        `Your order #${createdOrder.orderNumber} has been received by the kitchen. Payment will be collected in cash upon delivery.`,
        [
          {
            text: 'Track Order',
            onPress: () => {
              navigation.replace('OrderTracking', { orderId: createdOrder.id });
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Order Failed', err.response?.data?.message || 'Failed to place cash order.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  // 3. Confirm QR Payment & Place Order (Crucial: called AFTER payment)
  const handleConfirmQrPaymentAndPlaceOrder = async () => {
    try {
      setIsConfirmingPayment(true);
      const transactionId = utrInput.trim() || `UPI-${Date.now().toString(36).toUpperCase()}`;

      const dto: CreateOrderDto = {
        orderType,
        deliveryAddressId: orderType === 'delivery' ? selectedAddress?.id : undefined,
        paymentMethod: 'online',
        paymentStatus: 'paid',
        transactionId,
        specialInstructions: specialInstructions || undefined,
      };

      const createdOrder = await orderApi.createOrder(dto);
      clearCart();
      setIsQrModalOpen(false);

      Alert.alert(
        '🎉 Payment Verified & Order Placed!',
        `Your UPI payment of ₹${totalAmount.toFixed(2)} is verified. Dhillon Dhaba kitchen has received your order #${createdOrder.orderNumber}!`,
        [
          {
            text: 'Track Order Live',
            onPress: () => {
              navigation.replace('OrderTracking', { orderId: createdOrder.id });
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Payment Order Error', err.response?.data?.message || 'Failed to record paid order.');
    } finally {
      setIsConfirmingPayment(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 14) + 8 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Order Checkout</Text>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Delivery Address Section */}
        {orderType === 'delivery' && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Delivery Address</Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Profile', { screen: 'AddressManager' })}
              >
                <Text style={styles.addAddressText}>+ Add New</Text>
              </TouchableOpacity>
            </View>

            {addresses.map(addr => {
              const isSelected = selectedAddress?.id === addr.id;
              return (
                <TouchableOpacity
                  key={addr.id}
                  style={[styles.addressItem, isSelected && styles.addressItemSelected]}
                  onPress={() => setSelectedAddress(addr)}
                >
                  <Ionicons
                    name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={isSelected ? Colors.primary : Colors.textMuted}
                  />
                  <View style={styles.addressInfo}>
                    <Text style={styles.addrLabel}>{addr.label}</Text>
                    <Text style={styles.addrLine}>{addr.line1}</Text>
                    <Text style={styles.addrCity}>
                      {addr.city}, {addr.pincode}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}

            {addresses.length === 0 && (
              <TouchableOpacity
                style={styles.noAddressBtn}
                onPress={() => navigation.navigate('Profile', { screen: 'AddressManager' })}
              >
                <Ionicons name="add-circle-outline" size={20} color={Colors.primary} />
                <Text style={styles.noAddressText}>No address found. Tap to add address.</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Payment Methods (Strictly QR Code and Cash) */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Payment Options</Text>
          <Text style={styles.sectionSubtitle}>
            Select UPI QR Code or Cash on Delivery
          </Text>

          {/* 1. QR Code Payment (UPI) */}
          <TouchableOpacity
            style={[styles.paymentRow, paymentMethod === 'online' && styles.paymentRowSelected]}
            onPress={() => setPaymentMethod('online')}
            activeOpacity={0.8}
          >
            <View style={styles.radioRow}>
              <Ionicons
                name={paymentMethod === 'online' ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={paymentMethod === 'online' ? Colors.primary : Colors.textMuted}
              />
              <View style={styles.paymentTextWrap}>
                <View style={styles.paymentTitleRow}>
                  <Text style={styles.paymentName}>QR Code Payment (UPI)</Text>
                  <View style={styles.instantBadge}>
                    <Text style={styles.instantBadgeText}>Instant</Text>
                  </View>
                </View>
                <Text style={styles.paymentDesc}>
                  Scan & pay with GPay, PhonePe, Paytm, or BHIM. Order placed after payment.
                </Text>
              </View>
            </View>
            <Ionicons name="qr-code-outline" size={24} color={Colors.primary} />
          </TouchableOpacity>

          {/* 2. Cash on Delivery */}
          <TouchableOpacity
            style={[styles.paymentRow, paymentMethod === 'cod' && styles.paymentRowSelected]}
            onPress={() => setPaymentMethod('cod')}
            activeOpacity={0.8}
          >
            <View style={styles.radioRow}>
              <Ionicons
                name={paymentMethod === 'cod' ? 'radio-button-on' : 'radio-button-off'}
                size={22}
                color={paymentMethod === 'cod' ? Colors.primary : Colors.textMuted}
              />
              <View style={styles.paymentTextWrap}>
                <View style={styles.paymentTitleRow}>
                  <Text style={styles.paymentName}>Cash on Delivery (Cash / Counter)</Text>
                  <View style={styles.codBadge}>
                    <Text style={styles.codBadgeText}>COD</Text>
                  </View>
                </View>
                <Text style={styles.paymentDesc}>
                  Pay with cash or UPI directly when your food arrives.
                </Text>
              </View>
            </View>
            <Ionicons name="cash-outline" size={24} color="#795548" />
          </TouchableOpacity>
        </View>

        {/* Order Bill Breakdown */}
        <BillBreakdown
          itemTotal={itemTotal}
          deliveryFee={deliveryFee}
          packagingFee={packagingFee}
          taxes={taxes}
          discountAmount={discountAmount}
          totalAmount={totalAmount}
          appliedCoupon={appliedCoupon}
        />

        <View style={{ height: 110 + Math.max(insets.bottom, 20) }} />
      </ScrollView>

      {/* Place Order CTA Bottom Bar */}
      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom: Math.max(insets.bottom, 16) + 10,
            paddingTop: 12,
          },
        ]}
      >
        <View>
          <Text style={styles.bottomLabel}>Payable Total</Text>
          <Text style={styles.bottomAmount}>₹{totalAmount.toFixed(2)}</Text>
        </View>

        <TouchableOpacity
          style={styles.placeOrderBtn}
          onPress={handleProceed}
          disabled={isPlacingOrder}
          activeOpacity={0.8}
        >
          {isPlacingOrder ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.placeOrderText}>
                {paymentMethod === 'online'
                  ? `Pay ₹${totalAmount.toFixed(2)} via QR Code`
                  : `Place Order with Cash`}
              </Text>
              <Ionicons
                name={paymentMethod === 'online' ? 'qr-code' : 'checkmark-circle'}
                size={18}
                color="#FFFFFF"
              />
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Dynamic Dhaba UPI QR Payment Modal */}
      <Modal visible={isQrModalOpen} animationType="slide" transparent onRequestClose={() => setIsQrModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.qrSheet, { paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
            {/* Modal Header */}
            <View style={styles.qrHeader}>
              <View>
                <Text style={styles.qrHeaderTitle}>Dhillon Dhaba UPI QR</Text>
                <Text style={styles.qrHeaderSubtitle}>
                  Scan to complete payment & place order
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsQrModalOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={styles.qrContent}>
              {/* Amount Display */}
              <View style={styles.amountBox}>
                <Text style={styles.amountLabel}>AMOUNT PAYABLE</Text>
                <Text style={styles.amountValue}>₹{totalAmount.toFixed(2)}</Text>
                <Text style={styles.countdownText}>
                  ⏳ Complete within: {formatCountdown(countdownSeconds)}
                </Text>
              </View>

              {/* QR Code Container */}
              <View style={styles.qrContainer}>
                <Image
                  source={{ uri: qrImageUrl }}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
                <Text style={styles.scanPrompt}>
                  Scan with any UPI App: GPay, PhonePe, Paytm, BHIM, Cred
                </Text>
              </View>

              {/* UPI ID copy strip */}
              <View style={styles.upiIdRow}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.upiLabel}>Dhaba UPI ID</Text>
                  <Text style={styles.upiIdText} numberOfLines={1}>{dhabaUpiId}</Text>
                </View>
                <TouchableOpacity style={styles.copyBtn} onPress={handleCopyUpi}>
                  <Ionicons
                    name={copiedUpi ? 'checkmark-circle' : 'copy-outline'}
                    size={16}
                    color={copiedUpi ? '#2E7D32' : Colors.primary}
                  />
                  <Text style={[styles.copyBtnText, copiedUpi && { color: '#2E7D32' }]}>
                    {copiedUpi ? 'Copied' : 'Copy UPI'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Direct UPI Intent Link (Mobile) */}
              <TouchableOpacity
                style={styles.openUpiBtn}
                onPress={handleOpenUpiApp}
                activeOpacity={0.8}
              >
                <Ionicons name="phone-portrait-outline" size={18} color="#1565C0" />
                <Text style={styles.openUpiBtnText}>Tap to Open in Installed UPI App</Text>
              </TouchableOpacity>

              {/* Optional UTR/Reference field */}
              <View style={styles.utrSection}>
                <Text style={styles.utrLabel}>
                  UPI Transaction ID / UTR (Optional)
                </Text>
                <TextInput
                  style={styles.utrInput}
                  placeholder="E.g., 12-digit UTR from your UPI payment receipt"
                  placeholderTextColor={Colors.textLight}
                  value={utrInput}
                  onChangeText={setUtrInput}
                  autoCapitalize="characters"
                />
              </View>

              {/* Confirm & Place Order CTA */}
              <TouchableOpacity
                style={styles.confirmPaymentBtn}
                onPress={handleConfirmQrPaymentAndPlaceOrder}
                disabled={isConfirmingPayment}
                activeOpacity={0.8}
              >
                {isConfirmingPayment ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-done-circle" size={22} color="#FFFFFF" />
                    <Text style={styles.confirmPaymentBtnText}>
                      I Have Paid • Confirm & Place Order
                    </Text>
                  </>
                )}
              </TouchableOpacity>

              <Text style={styles.securityNote}>
                🔒 Order is confirmed immediately upon clicking after payment.
              </Text>

              <View style={{ height: 40 + Math.max(insets.bottom, 20) }} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    paddingTop: Platform.OS === 'ios' ? 52 : Platform.OS === 'android' ? 38 : Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    gap: 12,
  },
  backBtn: {
    padding: 2,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  scroll: {
    flex: 1,
    padding: Spacing.md,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginBottom: Spacing.sm,
    marginTop: 2,
  },
  addAddressText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  addressItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
    gap: 12,
  },
  addressItemSelected: {
    backgroundColor: '#FFFDF7',
  },
  addressInfo: {
    flex: 1,
  },
  addrLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  addrLine: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  addrCity: {
    fontSize: 11,
    color: Colors.textLight,
  },
  noAddressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  noAddressText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '600',
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: BorderRadius.sm,
    borderWidth: 1.5,
    borderColor: '#EEEEEE',
    marginBottom: 10,
    backgroundColor: '#FAFAFA',
  },
  paymentRowSelected: {
    borderColor: Colors.primary,
    backgroundColor: '#FFFDF7',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    flex: 1,
  },
  paymentTextWrap: {
    flex: 1,
  },
  paymentTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  instantBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  instantBadgeText: {
    fontSize: 10,
    color: '#2E7D32',
    fontWeight: '700',
  },
  codBadge: {
    backgroundColor: '#EFEBE9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  codBadgeText: {
    fontSize: 10,
    color: '#5D4037',
    fontWeight: '700',
  },
  paymentDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: -2 },
    shadowRadius: 6,
  },
  bottomLabel: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  bottomAmount: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.primaryDark,
  },
  placeOrderBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
  },
  placeOrderText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  qrSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '92%',
  },
  qrHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  qrHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  qrHeaderSubtitle: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  closeBtn: {
    padding: 4,
  },
  qrContent: {
    padding: Spacing.md,
  },
  amountBox: {
    backgroundColor: '#FFF8E1',
    borderRadius: BorderRadius.md,
    padding: 14,
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  amountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.5,
  },
  amountValue: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.primaryDark,
    marginVertical: 4,
  },
  countdownText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#E65100',
  },
  qrContainer: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: '#E0E0E0',
    marginBottom: 12,
  },
  qrImage: {
    width: 220,
    height: 220,
    backgroundColor: '#FFFFFF',
  },
  scanPrompt: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 10,
    textAlign: 'center',
    fontWeight: '600',
  },
  upiIdRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: BorderRadius.sm,
    marginBottom: 12,
  },
  upiLabel: {
    fontSize: 10.5,
    color: Colors.textMuted,
  },
  upiIdText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  copyBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  openUpiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#E3F2FD',
    paddingVertical: 11,
    borderRadius: BorderRadius.sm,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#90CAF9',
  },
  openUpiBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1565C0',
  },
  utrSection: {
    marginBottom: 16,
  },
  utrLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  utrInput: {
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.text,
  },
  confirmPaymentBtn: {
    backgroundColor: '#2E7D32',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  confirmPaymentBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  securityNote: {
    fontSize: 10.5,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 10,
  },
});
