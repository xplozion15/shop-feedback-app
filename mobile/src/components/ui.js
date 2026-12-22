import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';

export function Screen({ children, style }) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function PrimaryButton({ label, onPress, disabled }) {
  return <Pressable disabled={disabled} onPress={onPress} style={[styles.primaryButton, disabled && styles.disabled]}><Text style={styles.primaryButtonText}>{label}</Text></Pressable>;
}

export function StatusBadge({ label, tone = 'primary' }) {
  const style = tone === 'pending' ? styles.pending : tone === 'success' ? styles.success : styles.badge;
  return <View style={[styles.badgeBase, style]}><Text style={styles.badgeText}>{label}</Text></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  primaryButton: { minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: colors.primary, paddingHorizontal: 20 },
  primaryButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  badgeBase: { borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  badge: { backgroundColor: colors.primary },
  success: { backgroundColor: colors.success },
  pending: { backgroundColor: '#FEF3C7' },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '700' },
});
