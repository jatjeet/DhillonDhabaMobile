import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius } from '../theme';

interface StepTrackerProps {
  currentStatus: 'placed' | 'accepted' | 'confirmed' | 'preparing' | 'ready' | 'out_for_delivery' | 'delivered' | 'cancelled' | string;
}

const STEPS = [
  { key: 'placed', aliases: [], label: 'Placed', icon: 'receipt-outline' },
  { key: 'accepted', aliases: ['confirmed'], label: 'Accepted', icon: 'checkmark-circle-outline' },
  { key: 'preparing', aliases: [], label: 'In Tandoor', icon: 'flame-outline' },
  { key: 'out_for_delivery', aliases: ['ready'], label: 'On The Way', icon: 'bicycle-outline' },
  { key: 'delivered', aliases: [], label: 'Delivered', icon: 'home-outline' },
];

export const StepTracker: React.FC<StepTrackerProps> = ({ currentStatus }) => {
  if (currentStatus === 'cancelled') {
    return (
      <View style={styles.cancelledBanner}>
        <Ionicons name="close-circle" size={24} color={Colors.badgeClosed} />
        <View style={styles.cancelledTextWrap}>
          <Text style={styles.cancelledTitle}>Order Cancelled</Text>
          <Text style={styles.cancelledSubtitle}>This order was cancelled.</Text>
        </View>
      </View>
    );
  }

  const cleanStatus = (currentStatus || '').toLowerCase();
  let activeIndex = STEPS.findIndex(
    s => s.key === cleanStatus || s.aliases.includes(cleanStatus)
  );
  if (activeIndex === -1) {
    activeIndex = 0;
  }

  return (
    <View style={styles.container}>
      <View style={styles.stepsRow}>
        {STEPS.map((step, idx) => {
          const isDone = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          const isPending = idx > activeIndex;

          return (
            <React.Fragment key={step.key}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.iconCircle,
                    isDone && styles.circleDone,
                    isCurrent && styles.circleCurrent,
                    isPending && styles.circlePending,
                  ]}
                >
                  <Ionicons
                    name={isDone ? 'checkmark' : (step.icon as any)}
                    size={16}
                    color={isPending ? Colors.textLight : '#FFFFFF'}
                  />
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    isCurrent && styles.stepLabelCurrent,
                    isDone && styles.stepLabelDone,
                  ]}
                  numberOfLines={1}
                >
                  {step.label}
                </Text>
              </View>

              {idx < STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    idx < activeIndex ? styles.lineDone : styles.linePending,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  stepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    width: 58,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  circleDone: {
    backgroundColor: Colors.badgeOpen,
  },
  circleCurrent: {
    backgroundColor: Colors.primary,
    elevation: 3,
    shadowColor: Colors.primary,
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
  },
  circlePending: {
    backgroundColor: '#F0F0F0',
  },
  stepLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  stepLabelCurrent: {
    color: Colors.primaryDark,
    fontWeight: '800',
  },
  stepLabelDone: {
    color: Colors.badgeOpen,
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 2,
    marginBottom: 20,
    marginHorizontal: 2,
  },
  lineDone: {
    backgroundColor: Colors.badgeOpen,
  },
  linePending: {
    backgroundColor: '#EEEEEE',
  },
  cancelledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFEBEE',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  cancelledTextWrap: {
    flex: 1,
  },
  cancelledTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.badgeClosed,
  },
  cancelledSubtitle: {
    fontSize: 12,
    color: Colors.badgeClosed,
    marginTop: 2,
  },
});
