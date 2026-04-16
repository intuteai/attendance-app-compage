import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Image,
  StatusBar,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/types';
import MenuButton from '../../screens/AppDrawer/MenuButton';

type Props = NativeStackScreenProps<RootStackParamList, 'AttendanceMode'>;

const AttendanceModeScreen: React.FC<Props> = ({ navigation }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const buttonSlide = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(buttonSlide, {
      toValue: 0,
      duration: 500,
      delay: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  const now = new Date();
  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateString = now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' });

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
  <MenuButton />
</View>
      <StatusBar barStyle="light-content" backgroundColor="#050A0E" />

      {/* Subtle radial glow behind logo */}
      <View style={styles.glowCircle} />

      {/* Logo + Header */}
      <Animated.View
        style={[
          styles.topSection,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}
      >
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/intuteLogo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Text style={styles.title}>Attendance</Text>
        <Text style={styles.subtitle}>Mark your attendance for today</Text>

        <View style={styles.timeBadge}>
          <Text style={styles.timeBadgeText}>
            {dateString} · {timeString}
          </Text>
        </View>
      </Animated.View>

      {/* Buttons */}
      <Animated.View
        style={[
          styles.buttonSection,
          { opacity: fadeAnim, transform: [{ translateY: buttonSlide }] },
        ]}
      >
        <TouchableOpacity
          style={[styles.button, styles.punchInButton]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Home', { mode: 'punchIn' })}
        >
          <View style={[styles.buttonIconWrap, styles.punchInIconWrap]}>
            <Text style={styles.buttonIcon}>▶</Text>
          </View>
          <View style={styles.buttonTextWrap}>
            <Text style={styles.buttonLabel}>Punch In</Text>
            <Text style={[styles.buttonSub, styles.punchInSub]}>Start your shift</Text>
          </View>
          <Text style={[styles.buttonArrow, styles.punchInArrow]}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.punchOutButton]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Home', { mode: 'punchOut' })}
        >
          <View style={[styles.buttonIconWrap, styles.punchOutIconWrap]}>
            <Text style={styles.buttonIcon}>■</Text>
          </View>
          <View style={styles.buttonTextWrap}>
            <Text style={styles.buttonLabel}>Punch Out</Text>
            <Text style={[styles.buttonSub, styles.punchOutSub]}>End your shift</Text>
          </View>
          <Text style={[styles.buttonArrow, styles.punchOutArrow]}>›</Text>
        </TouchableOpacity>
      </Animated.View>

      <Text style={styles.footerNote}>Your data is encrypted & secure</Text>
    </View>
  );
};

export default AttendanceModeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050A0E',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  topBar: {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  paddingTop: 56,
  paddingHorizontal: 20,
  zIndex: 20,
},
  // Decorative glow behind the logo
  glowCircle: {
    position: 'absolute',
    top: '20%',
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(59,130,246,0.05)',
    alignSelf: 'center',
  },

  // Top section
  topSection: {
    alignItems: 'center',
    marginBottom: 36,
  },

  // Logo
  logoContainer: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 10,
  },

  // Text
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },

  // Time pill
  timeBadge: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  timeBadgeText: {
    color: '#9CA3AF',
    fontSize: 12,
    fontWeight: '500',
  },

  // Button section
  buttonSection: {
    width: '100%',
  },

  // Shared button styles
  button: {
    width: '100%',
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  // Punch In
  punchInButton: {
    backgroundColor: '#0d3321',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.25)',
  },
  punchInIconWrap: {
    backgroundColor: 'rgba(34,197,94,0.12)',
  },
  punchInSub: {
    color: 'rgba(74,222,128,0.55)',
  },
  punchInArrow: {
    color: '#4ade80',
  },

  // Punch Out
  punchOutButton: {
    backgroundColor: 'rgba(80,10,10,0.75)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.20)',
  },
  punchOutIconWrap: {
    backgroundColor: 'rgba(239,68,68,0.12)',
  },
  punchOutSub: {
    color: 'rgba(239,68,68,0.5)',
  },
  punchOutArrow: {
    color: '#f87171',
  },

  // Button internals
  buttonIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    fontSize: 13,
    color: '#FFFFFF',
    opacity: 0.85,
  },
  buttonTextWrap: {
    flex: 1,
  },
  buttonLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  buttonSub: {
    fontSize: 12,
    marginTop: 2,
  },
  buttonArrow: {
    fontSize: 22,
    opacity: 0.5,
    fontWeight: '300',
  },

  // Footer
  footerNote: {
    marginTop: 28,
    color: '#1F2937',
    fontSize: 11,
  },
});