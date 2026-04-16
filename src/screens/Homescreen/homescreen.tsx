import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ActivityIndicator,
  StyleSheet, AppState, Animated, Easing,
} from 'react-native';
import { Camera, useCameraDevice } from 'react-native-vision-camera';
import { Icon } from 'react-native-elements';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { styles } from './homescreen.styles';
import { RootStackParamList } from '../../../navigation/types';
import { useIsFocused } from '@react-navigation/native';
import UniversalModal, { UniversalModalProps } from '../../components/UniversalModal';
import MenuButton from '../../screens/AppDrawer/MenuButton';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Tts from 'react-native-tts';

const VPS_UPLOAD_URL = 'http://148.66.155.196:6900/mark_attendance';
const VPS_LOGOUT_URL  = 'http://148.66.155.196:6900/logout';

const AUTO_SCAN_INTERVAL_MS  = 3000;
const COOLDOWN_AFTER_MARK_MS = 12000;
const COOLDOWN_AFTER_MISS_MS = 1500;

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const CAPTURE_KEY = (day: string) => `attendance:capturePaths:${day}`;

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

const HomeScreen: React.FC<Props> = ({ navigation, route }) => {
  const [cameraReady, setCameraReady]       = useState(false);
  const [hasPermission, setHasPermission]   = useState<boolean | null>(null);
  const [capturing, setCapturing]           = useState(false);
  const [loggingOut, setLoggingOut]         = useState(false);
  const [imagePaths, setImagePaths]         = useState<string[]>([]);
  const [scanStatus, setScanStatus]         = useState<'scanning'|'cooldown'|'idle'>('idle');
  const [lastMarkedName, setLastMarkedName] = useState<string | null>(null);

  const camera    = useRef<Camera>(null);
  const isFocused = useIsFocused();

  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cooldownRef     = useRef<ReturnType<typeof setTimeout>  | null>(null);
  const isScanningRef   = useRef(false);
  const inCooldownRef   = useRef(false);

  // ── Animations ──────────────────────────────────────────────────────────
  const pulseAnim   = useRef(new Animated.Value(1)).current;
  const rotateAnim  = useRef(new Animated.Value(0)).current;
  const successAnim = useRef(new Animated.Value(0)).current;
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  const [uModal, setUModal]     = useState<Omit<UniversalModalProps, 'visible'>>({ kind: 'info', title: '', message: '' });
  const [uVisible, setUVisible] = useState(false);
  const mode = route.params?.mode ?? 'punchIn';

  // Live clock state
  const [timeStr, setTimeStr] = useState('');
  const [dateStr, setDateStr] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      setDateStr(now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }));
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    // Gentle pulse on the oval
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.025, duration: 1600, useNativeDriver: true, easing: Easing.inOut(Easing.sin) }),
        Animated.timing(pulseAnim, { toValue: 1,     duration: 1600, useNativeDriver: true, easing: Easing.inOut(Easing.sin) }),
      ])
    );
    pulse.start();

    // Spinning arc
    const rotate = Animated.loop(
      Animated.timing(rotateAnim, { toValue: 1, duration: 2200, useNativeDriver: true, easing: Easing.linear })
    );
    rotate.start();

    // Scan line sweep
    const scanLine = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, { toValue: 1, duration: 1800, useNativeDriver: true, easing: Easing.inOut(Easing.quad) }),
        Animated.timing(scanLineAnim, { toValue: 0, duration: 0,    useNativeDriver: true }),
      ])
    );
    scanLine.start();

    return () => { pulse.stop(); rotate.stop(); scanLine.stop(); };
  }, []);

  const triggerSuccess = useCallback(() => {
    successAnim.setValue(0);
    Animated.spring(successAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 6 }).start();
  }, [successAnim]);

  const spin = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const openUModal = useCallback((cfg: Omit<UniversalModalProps, 'visible'>) => {
    setUModal({
      dismissible: true,
      ...cfg,
      primaryButton: cfg.primaryButton ? {
        ...cfg.primaryButton,
        onPress: () => { setUVisible(false); cfg.primaryButton?.onPress?.(); },
      } : undefined,
      secondaryButton: cfg.secondaryButton ? {
        ...cfg.secondaryButton,
        onPress: () => { setUVisible(false); cfg.secondaryButton?.onPress?.(); },
      } : undefined,
    });
    setUVisible(true);
  }, []);

  const loadTodayCaptures = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(CAPTURE_KEY(todayKey()));
      const arr = raw ? (JSON.parse(raw) as string[]) : [];
      setImagePaths(Array.isArray(arr) ? arr : []);
    } catch { setImagePaths([]); }
  }, []);

  const saveTodayCaptures = useCallback(async (paths: string[]) => {
    try { await AsyncStorage.setItem(CAPTURE_KEY(todayKey()), JSON.stringify(paths)); }
    catch {}
  }, []);

  const checkOnlyCameraPermission = useCallback(async () => {
    try {
      const s = await Camera.getCameraPermissionStatus();
      setHasPermission(s === 'granted');
    } catch { setHasPermission(false); }
  }, []);

  const requestCameraPermission = useCallback(async () => {
    try {
      const s = await Camera.requestCameraPermission();
      setHasPermission(s === 'granted');
    } catch { setHasPermission(false); }
  }, []);

  const submitPhotoForAttendance = useCallback(async (
    photoPath: string,
    silent: boolean,
  ): Promise<boolean> => {
    const fileUri  = photoPath.startsWith('file://') ? photoPath : `file://${photoPath}`;
    const filename = `frame-${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`;
    const form = new FormData();
    form.append('file', { uri: fileUri, name: filename, type: 'image/jpeg' } as any);

    const res  = await fetch(VPS_UPLOAD_URL, { method: 'POST', body: form });
    const data = await res.json().catch(() => null);

    if (!res.ok)       throw new Error(data?.message || `Upload failed (${res.status})`);
    if (!data?.status) throw new Error('Invalid server response');

    switch (data.status) {
      case 'marked': {
        const shownId   = data.user_id   ?? data.person_id;
        const shownName = data.person_name ?? data.name ?? null;
        const serverMsg = data.message || 'Punch-in marked successfully.';
        const already   = serverMsg.toLowerCase().includes('already checked in');
        setLastMarkedName(shownName);
        triggerSuccess();
        Tts.stop();
        if (already) {
          Tts.speak(shownName ? `${shownName} जी, आपकी उपस्थिति पहले से दर्ज है।` : 'आपकी उपस्थिति पहले से दर्ज है।');
          openUModal({ kind: 'info', title: 'Already Punched In', message: `${shownName ? `Name: ${shownName}\n` : ''}ID: ${shownId}\n${serverMsg}` });
        } else {
          Tts.speak(shownName ? `${shownName} जी, आपकी आज की उपस्थिति सफलतापूर्वक दर्ज कर ली गई है।` : 'आपकी उपस्थिति सफलतापूर्वक दर्ज कर ली गई है।');
          openUModal({ kind: 'success', title: '✓ Punched In Successfully', message: `${shownName ? `Name: ${shownName}\n` : ''}ID: ${shownId}\n${serverMsg}` });
        }
        return true;
      }
      case 'no_face': return false;
      case 'no_match':
      case 'low_confidence': {
        if (!silent) openUModal({ kind: 'warning', title: '⚠ Face Not Recognised', message: `${data?.best?.person_name ? `Name: ${data.best.person_name}\n` : ''}${data?.best?.person_id ? `ID: ${data.best.person_id}\n` : ''}${data.message || 'Attendance could not be marked.'}` });
        return false;
      }
      default:
        if (!silent) openUModal({ kind: 'error', title: '✕ Error', message: data.message || 'Something went wrong.' });
        return false;
    }
  }, [openUModal, triggerSuccess]);

  const submitPhotoForLogout = useCallback(async (
    photoPath: string,
    silent: boolean,
  ): Promise<boolean> => {
    const fileUri  = photoPath.startsWith('file://') ? photoPath : `file://${photoPath}`;
    const filename = `logout-${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`;
    const form = new FormData();
    form.append('file', { uri: fileUri, name: filename, type: 'image/jpeg' } as any);

    const res  = await fetch(VPS_LOGOUT_URL, { method: 'POST', body: form });
    const data = await res.json().catch(() => null);

    if (!res.ok)       throw new Error(data?.message || `Logout failed (${res.status})`);
    if (!data?.status) throw new Error('Invalid server response');

    switch (data.status) {
      case 'logged_out': {
        const shownId   = data.user_id   ?? data.person_id;
        const shownName = data.person_name ?? data.name ?? null;
        const serverMsg = data.message || 'Punch-out marked successfully.';
        const already   = serverMsg.toLowerCase().includes('already logged out');
        setLastMarkedName(shownName);
        triggerSuccess();
        Tts.stop();
        if (already) {
          Tts.speak(shownName ? `${shownName} जी, आपका लॉगआउट पहले से दर्ज है।` : 'आपका लॉगआउट पहले से दर्ज है।');
          openUModal({ kind: 'info', title: 'Already Punched Out', message: `${shownName ? `Name: ${shownName}\n` : ''}ID: ${shownId}\n${serverMsg}` });
        } else {
          Tts.speak(shownName ? `${shownName} जी, आपका लॉगआउट सफलतापूर्वक हो गया है।` : 'आपका लॉगआउट सफलतापूर्वक हो गया है।');
          openUModal({ kind: 'success', title: '✓ Punched Out', message: `${shownName ? `Name: ${shownName}\n` : ''}ID: ${shownId}\n${serverMsg}` });
        }
        return true;
      }
      case 'no_face': return false;
      case 'no_match':
      case 'low_confidence': {
        if (!silent) openUModal({ kind: 'warning', title: '⚠ Punch-out Failed', message: `${data?.best?.person_name ? `Name: ${data.best.person_name}\n` : ''}${data?.best?.person_id ? `ID: ${data.best.person_id}\n` : ''}${data.message || 'Could not be marked.'}` });
        return false;
      }
      default:
        if (!silent) openUModal({ kind: 'error', title: '✕ Error', message: data.message || 'Something went wrong.' });
        return false;
    }
  }, [openUModal, triggerSuccess]);

  const device = useCameraDevice('front');

  const startCooldown = useCallback((ms: number) => {
    inCooldownRef.current = true;
    setScanStatus('cooldown');
    if (cooldownRef.current) clearTimeout(cooldownRef.current);
    cooldownRef.current = setTimeout(() => {
      inCooldownRef.current = false;
      setScanStatus('scanning');
    }, ms);
  }, []);

  const doAutoScan = useCallback(async () => {
    if (isScanningRef.current || inCooldownRef.current || !cameraReady || hasPermission !== true) return;
    isScanningRef.current = true;
    try {
      const photo = await camera.current?.takePhoto({});
      if (!photo?.path) return;
      setImagePaths(prev => { const u = [...prev, photo.path]; saveTodayCaptures(u); return u; });
      const success = mode === 'punchIn'
        ? await submitPhotoForAttendance(photo.path, true)
        : await submitPhotoForLogout(photo.path, true);
      startCooldown(success ? COOLDOWN_AFTER_MARK_MS : COOLDOWN_AFTER_MISS_MS);
    } catch (err) {
      console.warn('[auto-scan] error:', err);
    } finally {
      isScanningRef.current = false;
    }
  }, [cameraReady, hasPermission, mode, saveTodayCaptures, submitPhotoForAttendance, submitPhotoForLogout, startCooldown]);

  const startScanning = useCallback(() => {
    if (scanIntervalRef.current) return;
    setScanStatus('scanning');
    scanIntervalRef.current = setInterval(doAutoScan, AUTO_SCAN_INTERVAL_MS);
  }, [doAutoScan]);

  const stopScanning = useCallback(() => {
    if (scanIntervalRef.current) { clearInterval(scanIntervalRef.current); scanIntervalRef.current = null; }
    if (cooldownRef.current)     { clearTimeout(cooldownRef.current);      cooldownRef.current = null; }
    inCooldownRef.current = false;
    isScanningRef.current = false;
    setScanStatus('idle');
  }, []);

  const handleGoBack = useCallback(() => {
  stopScanning();
  setUVisible(false);
  Tts.stop();
  navigation.replace('AttendanceMode');
}, [navigation, stopScanning]);

  useEffect(() => {
    if (isFocused && cameraReady && hasPermission === true) startScanning();
    else stopScanning();
    return stopScanning;
  }, [isFocused, cameraReady, hasPermission, startScanning, stopScanning]);

  useEffect(() => {
    Tts.setDucking(true);
    Tts.getInitStatus().then(() => {
      Tts.setDefaultLanguage('hi-IN').catch(() => Tts.setDefaultLanguage('en-IN').catch(() => {}));
      Tts.setDefaultRate(0.85, true);
    }).catch(() => {});
    return () => { Tts.stop(); };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s === 'active') checkOnlyCameraPermission(); });
    return () => sub.remove();
  }, [checkOnlyCameraPermission]);

  useEffect(() => { if (isFocused) loadTodayCaptures(); }, [isFocused, loadTodayCaptures]);
  useEffect(() => { checkOnlyCameraPermission(); }, [checkOnlyCameraPermission]);

  const isScanning = scanStatus === 'scanning' && !capturing && !loggingOut;
  const isCooldown = scanStatus === 'cooldown';

  const ovalColor = () => {
    if (capturing || loggingOut) return '#3B82F6';
    if (isCooldown)   return '#F59E0B';
    if (isScanning)   return '#22C55E';
    if (!cameraReady) return '#4B5563';
    return '#3B82F6';
  };

  const statusLabel = () => {
    if (capturing || loggingOut) return 'Processing…';
    if (!cameraReady)  return 'Initialising camera…';
    if (isCooldown)    return 'Please wait…';
    if (isScanning)    return mode === 'punchIn' ? 'Scanning for punch in…' : 'Scanning for punch out…';
    return 'Ready';
  };

  // ── Permission / device guards ───────────────────────────────────────────

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#22C55E" />
        <Text style={styles.text}>Checking camera permission…</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Attendance</Text>
        <TouchableOpacity style={styles.permCard} onPress={requestCameraPermission} activeOpacity={0.8}>
          <Icon name="camera" type="feather" size={40} color="#22C55E" style={{ marginBottom: 10 }} />
          <Text style={styles.cardTitle}>Camera Permission Required</Text>
          <Text style={styles.cardSubtitle}>Tap to grant access</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#22C55E" />
        <Text style={styles.text}>Loading Camera…</Text>
        <UniversalModal visible={uVisible} {...uModal} onRequestClose={() => setUVisible(false)} />
      </View>
    );
  }

  const color = ovalColor();

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>

      {/* Full-screen camera */}
      <Camera
        ref={camera}
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={isFocused}
        photo={true}
        onInitialized={() => setCameraReady(true)}
        onError={(error) => {
          console.error('Camera Error:', error);
          openUModal({ kind: 'error', title: 'Camera Error', message: error.message });
        }}
      />

      {/* Dark vignette overlay */}
      <View style={styles.vignette} pointerEvents="none" />

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <View style={styles.topBar}>
        <MenuButton />
        <View style={styles.topRight}>
          {/* LIVE / IDLE chip */}
          <View style={[styles.liveChip, isScanning && styles.liveChipActive]}>
            <Animated.View style={[
              styles.liveDot,
              isScanning && styles.liveDotActive,
              isScanning && { opacity: pulseAnim },
            ]} />
            <Text style={styles.liveChipText}>{isScanning ? 'LIVE' : 'IDLE'}</Text>
          </View>

          {/* Mode badge */}
          <View style={[
            styles.modeBadge,
            mode === 'punchIn' ? styles.modeBadgePunchIn : styles.modeBadgePunchOut,
          ]}>
            <Text style={[
              styles.modeBadgeText,
              mode === 'punchIn' ? styles.modeBadgeTextIn : styles.modeBadgeTextOut,
            ]}>
              {mode === 'punchIn' ? 'PUNCH IN' : 'PUNCH OUT'}
            </Text>
          </View>
        </View>
      </View>

      {/* ── Oval zone ───────────────────────────────────────────────────── */}
      <View style={[styles.ovalZone, { paddingBottom: 50 }]} pointerEvents="none">

        {/* Main oval frame */}
        <Animated.View style={[
          styles.ovalFrame,
          { borderColor: color, shadowColor: color, transform: [{ scale: pulseAnim }] },
        ]}>
          {/* Scan sweep line — only while scanning */}
          {isScanning && (
            <Animated.View style={[
              styles.scanLine,
              {
                transform: [{
                  translateY: scanLineAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-80, 80],
                  }),
                }],
              },
            ]} />
          )}

          {/* Corner accent ticks */}
          <View style={[styles.cornerTL, { borderColor: color }]} />
          <View style={[styles.cornerTR, { borderColor: color }]} />
          <View style={[styles.cornerBL, { borderColor: color }]} />
          <View style={[styles.cornerBR, { borderColor: color }]} />
        </Animated.View>

        {/* Spinning outer arc */}
        {isScanning && (
          <Animated.View style={[
            styles.scanArc,
            { borderTopColor: color, transform: [{ rotate: spin }] },
          ]} />
        )}

        {/* Status pill */}
        <View style={styles.ovalLabel}>
          <View style={[styles.statusDot, { backgroundColor: color }]} />
          <Text style={[styles.ovalLabelText, { color }]}>{statusLabel()}</Text>
        </View>

        {/* Success name badge */}
        {lastMarkedName && (
          <Animated.View style={[styles.nameBadge, { transform: [{ scale: successAnim }] }]}>
            <View style={styles.checkIcon}>
              <Icon name="check" type="feather" size={10} color="#fff" />
            </View>
            <Text style={styles.nameBadgeText}>{lastMarkedName}</Text>
          </Animated.View>
        )}
      </View>

      {/* ── Bottom sheet ─────────────────────────────────────────────────── */}
      <View style={styles.bottomSheet}>
        <View style={styles.sheetPill} />

        {/* Header row */}
        <View style={styles.sheetTitleRow}>
          <View>
            <Text style={styles.sheetTitle}>Attendance</Text>
            <Text style={styles.sheetSubtitle}>{dateStr} · {timeStr}</Text>
          </View>
          <View style={styles.captureCount}>
            <Text style={styles.captureCountNum}>{imagePaths.length}</Text>
            <Text style={styles.captureCountLabel}>today</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Mode info card */}
        <View style={[
          styles.modeCard,
          mode === 'punchIn' ? styles.modeCardIn : styles.modeCardOut,
        ]}>
          <View style={styles.modeCardHead}>
            <View style={[
              styles.modeIconWrap,
              mode === 'punchIn' ? styles.modeIconWrapIn : styles.modeIconWrapOut,
            ]}>
              <Icon
                name={mode === 'punchIn' ? 'log-in' : 'log-out'}
                type="feather"
                size={14}
                color={mode === 'punchIn' ? '#22C55E' : '#F87171'}
              />
            </View>
            <Text style={styles.modeCardTitle}>
              {mode === 'punchIn' ? 'Auto Punch In Active' : 'Auto Punch Out Active'}
            </Text>
          </View>
          <Text style={styles.modeCardSubtitle}>
            {mode === 'punchIn'
              ? 'Stand in front of the camera and attendance will be marked automatically.'
              : 'Stand in front of the camera and logout will be marked automatically.'}
          </Text>
        </View>

        {/* Auto-scan status bar */}
        <View style={[styles.autoScanBar, {
          borderColor: isScanning
            ? 'rgba(34,197,94,0.18)'
            : isCooldown
            ? 'rgba(245,158,11,0.18)'
            : 'rgba(255,255,255,0.05)',
        }]}>
          <Icon
            name={isScanning ? 'radio' : isCooldown ? 'pause-circle' : 'circle'}
            type="feather"
            size={13}
            color={isScanning ? '#22C55E' : isCooldown ? '#F59E0B' : '#4B5563'}
          />
          <Text style={[styles.autoScanText, {
            color: isScanning ? '#22C55E' : isCooldown ? '#F59E0B' : '#4B5563',
          }]}>
            {isScanning
              ? mode === 'punchIn'
                ? 'Auto punch-in active — no need to press anything'
                : 'Auto punch-out active — no need to press anything'
              : isCooldown
              ? 'Cooldown — resuming shortly…'
              : 'Auto-scan paused'}
          </Text>
        </View>
      </View>

      <UniversalModal visible={uVisible} {...uModal} onRequestClose={() => setUVisible(false)} />
    </View>
  );
};

export default HomeScreen;