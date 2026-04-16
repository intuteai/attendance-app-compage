import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Animated,
  Easing,
  AccessibilityInfo,
  findNodeHandle,
  AccessibilityRole,
  Dimensions,
} from 'react-native';
import { Icon } from 'react-native-elements';

const { width: W } = Dimensions.get('window');

type ModalKind = 'info' | 'success' | 'warning' | 'error' | 'confirm';

type ButtonDef = {
  text: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'destructive';
  testID?: string;
};

export type UniversalModalProps = {
  visible: boolean;
  kind?: ModalKind;
  title?: string;
  message?: string;
  children?: React.ReactNode;
  primaryButton?: ButtonDef;
  secondaryButton?: ButtonDef;
  dismissible?: boolean;
  onRequestClose?: () => void;
};

// ─── Per-kind visual config ──────────────────────────────────────────────────

const KIND_CONFIG: Record<ModalKind, {
  iconName: string;
  iconType: string;
  accent: string;       // primary brand color
  accentDim: string;    // muted tint for bg glow
  accentBand: string;   // top band background
  bandText: string;     // text on band
  btnBg: string;
  btnText: string;
}> = {
  success: {
    iconName: 'check-circle',
    iconType: 'feather',
    accent: '#22C55E',
    accentDim: 'rgba(34,197,94,0.12)',
    accentBand: '#14532D',
    bandText: '#BBF7D0',
    btnBg: '#16A34A',
    btnText: '#F0FDF4',
  },
  error: {
    iconName: 'x-circle',
    iconType: 'feather',
    accent: '#EF4444',
    accentDim: 'rgba(239,68,68,0.12)',
    accentBand: '#7F1D1D',
    bandText: '#FECACA',
    btnBg: '#DC2626',
    btnText: '#FEF2F2',
  },
  warning: {
    iconName: 'alert-triangle',
    iconType: 'feather',
    accent: '#F59E0B',
    accentDim: 'rgba(245,158,11,0.12)',
    accentBand: '#78350F',
    bandText: '#FDE68A',
    btnBg: '#D97706',
    btnText: '#FFFBEB',
  },
  info: {
    iconName: 'info',
    iconType: 'feather',
    accent: '#3B82F6',
    accentDim: 'rgba(59,130,246,0.12)',
    accentBand: '#1E3A5F',
    bandText: '#BFDBFE',
    btnBg: '#2563EB',
    btnText: '#EFF6FF',
  },
  confirm: {
    iconName: 'help-circle',
    iconType: 'feather',
    accent: '#A855F7',
    accentDim: 'rgba(168,85,247,0.12)',
    accentBand: '#3B0764',
    bandText: '#E9D5FF',
    btnBg: '#7C3AED',
    btnText: '#F5F3FF',
  },
};

// ─── Component ───────────────────────────────────────────────────────────────

const UniversalModal: React.FC<UniversalModalProps> = ({
  visible,
  kind = 'info',
  title = '',
  message = '',
  children,
  primaryButton,
  secondaryButton,
  dismissible = true,
  onRequestClose,
}) => {
  const cfg = KIND_CONFIG[kind];

  const scaleAnim   = useRef(new Animated.Value(0.82)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const iconScale   = useRef(new Animated.Value(0)).current;
  const cardRef     = useRef<View>(null);

  const a11yRole: AccessibilityRole | undefined =
    kind === 'error' || kind === 'warning' || kind === 'confirm' ? 'alert' : undefined;

  useEffect(() => {
    if (visible) {
      // Card spring-in
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 80,
          friction: 8,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }),
      ]).start();

      // Icon bounces in slightly later
      setTimeout(() => {
        Animated.spring(iconScale, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 6,
        }).start();
      }, 120);

      if (cardRef.current) {
        const tag = findNodeHandle(cardRef.current);
        if (tag) AccessibilityInfo.setAccessibilityFocus(tag);
      }
    } else {
      scaleAnim.setValue(0.82);
      opacityAnim.setValue(0);
      iconScale.setValue(0);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onRequestClose}
    >
      <Animated.View style={[styles.overlay, { opacity: opacityAnim }]}>
        {/* Scrim tap-to-dismiss */}
        <TouchableOpacity
          accessible={false}
          activeOpacity={1}
          style={StyleSheet.absoluteFill}
          onPress={dismissible ? onRequestClose : undefined}
        />

        <Animated.View
          style={[styles.card, { transform: [{ scale: scaleAnim }] }]}
          ref={cardRef}
          accessibilityRole={a11yRole}
          accessible
          accessibilityViewIsModal
          importantForAccessibility="yes"
          accessibilityLabel={title}
          accessibilityHint={primaryButton?.text ? `Action: ${primaryButton.text}` : undefined}
        >
          {/* ── Coloured top band ── */}
          <View style={[styles.band, { backgroundColor: cfg.accentBand }]}>
            {/* Decorative circles */}
            <View style={[styles.bandCircle, styles.bandCircleL, { backgroundColor: cfg.accent, opacity: 0.15 }]} />
            <View style={[styles.bandCircle, styles.bandCircleR, { backgroundColor: cfg.accent, opacity: 0.10 }]} />

            {/* Big icon */}
            <Animated.View style={[styles.iconOuter, { backgroundColor: cfg.accentDim, borderColor: cfg.accent, transform: [{ scale: iconScale }] }]}>
              <View style={[styles.iconInner, { backgroundColor: cfg.accent + '33' }]}>
                <Icon
                  name={cfg.iconName}
                  type={cfg.iconType}
                  size={38}
                  color={cfg.accent}
                />
              </View>
            </Animated.View>

            {/* Title on band */}
            {!!title && (
              <Text style={[styles.bandTitle, { color: cfg.bandText }]} numberOfLines={2}>
                {title}
              </Text>
            )}
          </View>

          {/* ── Body ── */}
          <View style={styles.body}>
            {children ? (
              children
            ) : !!message ? (
              <Text style={styles.message}>{message}</Text>
            ) : null}
          </View>

          {/* ── Footer buttons ── */}
          {(primaryButton || secondaryButton) && (
            <View style={styles.footer}>
              {secondaryButton && (
                <ModalButton
                  {...secondaryButton}
                  accent={cfg.accent}
                  defaultVariant="secondary"
                  btnBg={cfg.btnBg}
                  btnText={cfg.btnText}
                />
              )}
              {primaryButton && (
                <ModalButton
                  {...primaryButton}
                  accent={cfg.accent}
                  defaultVariant="primary"
                  btnBg={cfg.btnBg}
                  btnText={cfg.btnText}
                />
              )}
            </View>
          )}

          {/* Single dismiss button if no buttons passed */}
          {!primaryButton && !secondaryButton && (
            <TouchableOpacity
              style={[styles.dismissBtn, { backgroundColor: cfg.btnBg }]}
              onPress={onRequestClose}
              activeOpacity={0.85}
              accessibilityRole="button"
            >
              <Text style={[styles.dismissBtnText, { color: cfg.btnText }]}>Got it</Text>
            </TouchableOpacity>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

// ─── ModalButton ─────────────────────────────────────────────────────────────

const ModalButton: React.FC<
  ButtonDef & {
    accent: string;
    defaultVariant: 'primary' | 'secondary';
    btnBg: string;
    btnText: string;
  }
> = ({ text, onPress, variant, testID, defaultVariant, accent, btnBg, btnText }) => {
  const v = variant || defaultVariant;

  const bg          = v === 'primary' ? btnBg : v === 'destructive' ? '#DC2626' : 'transparent';
  const textColor   = v === 'primary' ? btnText : v === 'destructive' ? '#FEF2F2' : '#9CA3AF';
  const borderColor = v === 'secondary' ? 'rgba(255,255,255,0.12)' : 'transparent';

  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      activeOpacity={0.88}
      onPress={onPress}
      style={[styles.btn, { backgroundColor: bg, borderColor, flex: v === 'primary' ? 1 : undefined }]}
    >
      <Text style={[styles.btnText, { color: textColor }]}>{text}</Text>
    </TouchableOpacity>
  );
};

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(2,6,12,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#0D1117',
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    shadowColor: '#000',
    shadowOpacity: Platform.select({ ios: 0.5, android: 0.6 }) as number,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 20 },
    elevation: 24,
  },

  // ── Band ──
  band: {
    alignItems: 'center',
    paddingTop: 36,
    paddingBottom: 28,
    paddingHorizontal: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  bandCircle: {
    position: 'absolute',
    borderRadius: 999,
  },
  bandCircleL: {
    width: 160,
    height: 160,
    top: -60,
    left: -50,
  },
  bandCircleR: {
    width: 120,
    height: 120,
    bottom: -40,
    right: -30,
  },
  iconOuter: {
    width: 86,
    height: 86,
    borderRadius: 43,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  iconInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bandTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: -0.3,
    lineHeight: 26,
  },

  // ── Body ──
  body: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 4,
  },
  message: {
    fontSize: 14,
    color: '#94A3B8',
    lineHeight: 22,
    fontWeight: '500',
    textAlign: 'center',
  },

  // ── Footer ──
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 22,
  },
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 90,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },

  // Single dismiss
  dismissBtn: {
    marginHorizontal: 22,
    marginTop: 18,
    marginBottom: 22,
    paddingVertical: 15,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissBtnText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});

export default UniversalModal;