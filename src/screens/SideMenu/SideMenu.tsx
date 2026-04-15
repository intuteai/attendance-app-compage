import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Pressable,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Easing,
} from 'react-native';
import { Icon } from 'react-native-elements';

type SideMenuProps = {
  visible: boolean;
  onClose: () => void;
  onNavigateAddEmployee: () => void;
  onNavigateHome: () => void;
  onNavigateAttendanceMode: () => void;
  activeRoute?: 'AttendanceMode' | 'Home' | 'AddEmployee';
  userName?: string;
  userRole?: string;
  userInitials?: string;
};

const SCREEN_W = Dimensions.get('window').width;
const DRAWER_W = Math.min(300, SCREEN_W * 0.76);

const NAV_ITEMS = [
  {
    key: 'AttendanceMode',
    label: 'Attendance',
    sublabel: 'Choose punch in or out',
    iconName: 'shield',
    iconType: 'feather',
    accent: '#F59E0B',
    accentDim: 'rgba(245,158,11,0.12)',
  },
  {
    key: 'Home',
    label: 'Scanner',
    sublabel: 'Live camera scanning',
    iconName: 'camera',
    iconType: 'feather',
    accent: '#22C55E',
    accentDim: 'rgba(34,197,94,0.12)',
  },
  {
    key: 'AddEmployee',
    label: 'Add Employee',
    sublabel: 'Register new face',
    iconName: 'user-plus',
    iconType: 'feather',
    accent: '#3B82F6',
    accentDim: 'rgba(59,130,246,0.12)',
  },
] as const;

type NavKey = typeof NAV_ITEMS[number]['key'];

const SideMenu: React.FC<SideMenuProps> = ({
  visible,
  onClose,
  onNavigateAddEmployee,
  onNavigateAttendanceMode,
  onNavigateHome,
  activeRoute = 'AttendanceMode',
  userName = 'Admin',
  userRole = 'Attendance Manager',
  userInitials = 'AD',
}) => {
  const slideX  = useRef(new Animated.Value(-DRAWER_W)).current;
  const overlay = useRef(new Animated.Value(0)).current;

  // Staggered item anims
  const itemAnims = useRef(NAV_ITEMS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideX, {
          toValue: 0, duration: 260,
          useNativeDriver: true,
          easing: Easing.out(Easing.cubic),
        }),
        Animated.timing(overlay, {
          toValue: 1, duration: 260,
          useNativeDriver: true,
        }),
      ]).start();

      // Stagger items
      itemAnims.forEach((anim, i) => {
        anim.setValue(0);
        Animated.timing(anim, {
          toValue: 1,
          duration: 220,
          delay: 140 + i * 60,
          useNativeDriver: true,
          easing: Easing.out(Easing.ease),
        }).start();
      });
    } else {
      Animated.parallel([
        Animated.timing(slideX, {
          toValue: -DRAWER_W, duration: 220,
          useNativeDriver: true,
          easing: Easing.in(Easing.cubic),
        }),
        Animated.timing(overlay, {
          toValue: 0, duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

 const handleNav = (key: NavKey) => {
  onClose();

  if (key === 'AttendanceMode') {
    onNavigateAttendanceMode();
  } else if (key === 'Home') {
    onNavigateHome();
  } else {
    onNavigateAddEmployee();
  }
};

  if (!visible) return null;

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 9999, elevation: 9999 }]} pointerEvents="box-none">

      {/* Backdrop */}
      <Animated.View style={[StyleSheet.absoluteFill, styles.overlay, { opacity: overlay }]} />
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

      {/* Drawer */}
      <Animated.View style={[styles.drawer, { transform: [{ translateX: slideX }] }]}>

        {/* ── Top accent bar ── */}
        <View style={styles.accentBar}>
          <View style={styles.accentDot} />
          <View style={[styles.accentDot, { opacity: 0.5, marginLeft: 6 }]} />
        </View>

        {/* ── Profile header ── */}
        <View style={styles.profileBlock}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{userInitials}</Text>
            </View>
            {/* Online dot */}
            <View style={styles.onlineDot} />
          </View>
          <View style={styles.profileText}>
            <Text style={styles.profileName} numberOfLines={1}>{userName}</Text>
            <Text style={styles.profileRole} numberOfLines={1}>{userRole}</Text>
          </View>
        </View>

        {/* ── Section label ── */}
        <Text style={styles.sectionLabel}>NAVIGATION</Text>

        {/* ── Nav items ── */}
        {NAV_ITEMS.map((item, i) => {
          const isActive = activeRoute === item.key;
          return (
            <Animated.View
              key={item.key}
              style={{
                opacity: itemAnims[i],
                transform: [{
                  translateX: itemAnims[i].interpolate({
                    inputRange: [0, 1],
                    outputRange: [-18, 0],
                  }),
                }],
                marginBottom: 8,
              }}
            >
              <TouchableOpacity
                style={[
                  styles.navItem,
                  isActive && { backgroundColor: item.accentDim, borderColor: item.accent },
                ]}
                activeOpacity={0.8}
                onPress={() => handleNav(item.key)}
              >
                {/* Active left bar */}
                {isActive && (
                  <View style={[styles.activeBar, { backgroundColor: item.accent }]} />
                )}

                {/* Icon box */}
                <View style={[
                  styles.iconBox,
                  { backgroundColor: isActive ? item.accentDim : 'rgba(255,255,255,0.06)' },
                ]}>
                  <Icon
                    name={item.iconName}
                    type={item.iconType}
                    size={18}
                    color={isActive ? item.accent : '#9CA3AF'}
                  />
                </View>

                {/* Label */}
                <View style={styles.navLabelWrap}>
                  <Text style={[styles.navLabel, isActive && { color: item.accent }]}>
                    {item.label}
                  </Text>
                  <Text style={styles.navSublabel}>{item.sublabel}</Text>
                </View>

                {/* Chevron */}
                <Icon
                  name="chevron-right"
                  type="feather"
                  size={15}
                  color={isActive ? item.accent : '#374151'}
                />
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* ── Divider ── */}
        <View style={styles.divider} />

        {/* ── Bottom actions ── */}
        {/* <TouchableOpacity style={styles.bottomItem} activeOpacity={0.8}>
          <Icon name="settings" type="feather" size={16} color="#6B7280" />
          <Text style={styles.bottomItemText}>Settings</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bottomItem} activeOpacity={0.8}>
          <Icon name="help-circle" type="feather" size={16} color="#6B7280" />
          <Text style={styles.bottomItemText}>Help & Support</Text>
        </TouchableOpacity> */}

        {/* ── Version tag ── */}
        <View style={styles.versionRow}>
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>v1.0.0</Text>
          </View>
          <Text style={styles.versionLabel}>Attendance App</Text>
        </View>

        {/* ── Close button ── */}
        <TouchableOpacity
          style={styles.closeBtn}
          onPress={onClose}
          activeOpacity={0.85}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Icon name="x" type="feather" size={16} color="#6B7280" />
          <Text style={styles.closeBtnText}>Close menu</Text>
        </TouchableOpacity>

      </Animated.View>
    </View>
  );
};

export default SideMenu;

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.6)',
  },

  drawer: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_W,
    backgroundColor: '#080D13',
    paddingHorizontal: 16,
    paddingBottom: 32,
    borderTopRightRadius: 26,
    borderBottomRightRadius: 26,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255,255,255,0.06)',
  },

  // ── Accent bar ──
  accentBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 54,
    marginBottom: 22,
  },
  accentDot: {
    width: 28,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#22C55E',
  },

  // ── Profile ──
  profileBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: 14,
    marginBottom: 24,
    gap: 12,
  },
  avatarRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#14532D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#22C55E',
    letterSpacing: 0.5,
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#080D13',
  },
  profileText: {
    flex: 1,
  },
  profileName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#F9FAFB',
    letterSpacing: -0.2,
  },
  profileRole: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    marginTop: 2,
  },

  // ── Section label ──
  sectionLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#374151',
    letterSpacing: 1.5,
    marginBottom: 10,
    marginLeft: 4,
  },

  // ── Nav item ──
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 11,
    overflow: 'hidden',
    position: 'relative',
  },
  activeBar: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3,
    borderRadius: 2,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabelWrap: {
    flex: 1,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#E5E7EB',
    letterSpacing: -0.1,
  },
  navSublabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#4B5563',
    marginTop: 2,
  },

  // ── Divider ──
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginVertical: 16,
  },

  // ── Bottom items ──
  bottomItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 4,
    marginBottom: 2,
  },
  bottomItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B7280',
  },

  // ── Version ──
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 'auto',
    paddingTop: 20,
    marginBottom: 12,
  },
  versionBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 7,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  versionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6B7280',
    letterSpacing: 0.5,
  },
  versionLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#374151',
  },

  // ── Close ──
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  closeBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4B5563',
  },
});