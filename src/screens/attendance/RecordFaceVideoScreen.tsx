import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/types';
import { Camera, useCameraDevice, useCameraFormat } from 'react-native-vision-camera';
import { openSettings } from 'react-native-permissions';
import RNFS from 'react-native-fs';
import { Icon } from 'react-native-elements';
import AsyncStorage from '@react-native-async-storage/async-storage';
import UniversalModal, { UniversalModalProps } from '../../components/UniversalModal';
import Tts from 'react-native-tts';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

// ─── Constants ───────────────────────────────────────────────────────────────
const DRAFT_KEY          = 'addEmployeeDraft:v1';
const RESTORE_FLAG_KEY   = 'addEmployee:restoreOnReturn';
const DEFAULT_UPLOAD_URL = 'http://148.66.155.196:6900/register';
const FRAME_INTERVAL_MS  = 900;
const PROMPT_DURATION_MS = 6000;
const MAX_BATCH_FRAMES   = 20;


const FACE_PROMPTS: ReadonlyArray<string> = [
  'Look Straight', 'Turn Left', 'Turn Right',
  'Look Up', 'Look Down', 'Smile',
];

const buildDebugInfo = (label: string, data: any) => {
  try { return `${label}:\n${JSON.stringify(data, null, 2)}`; }
  catch { return `${label}: [unserializable]`; }
};

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  bg:       '#060C16',
  surface:  '#0D1526',
  surface2: '#142035',
  border:   'rgba(255,255,255,0.07)',
  border2:  'rgba(255,255,255,0.13)',
  blue:     '#0EA5E9',
  blueDim:  'rgba(14,165,233,0.14)',
  blueGlow: 'rgba(14,165,233,0.35)',
  green:    '#22C55E',
  greenDim: 'rgba(34,197,94,0.12)',
  amber:    '#F59E0B',
  amberDim: 'rgba(245,158,11,0.12)',
  red:      '#EF4444',
  text:     '#F1F5F9',
  text2:    '#94A3B8',
  text3:    '#475569',
  scanLine: 'rgba(14,165,233,0.5)',
};

const { width: SW } = Dimensions.get('window');
const OVAL_W       = Math.round(SW * 0.52);
const OVAL_H_STYLE = Math.round(OVAL_W * 1.32);
const CORNER_LEN   = 20;
const CORNER_THICK = 3;

// ─── Sub-components ───────────────────────────────────────────────────────────

const PulseDot: React.FC<{ color?: string; size?: number }> = ({ color = C.blue, size = 7 }) => {
  const anim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 0.2, duration: 550, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 1,   duration: 550, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();
  }, [anim]);
  return <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: anim }} />;
};

const ScanLine: React.FC<{ active: boolean }> = ({ active }) => {
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { opacity.setValue(0); translateY.setValue(0); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity,    { toValue: 0.7,          duration: 260, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: OVAL_H_STYLE, duration: 1700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(opacity,    { toValue: 0,            duration: 260, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0,            duration: 0,   useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active]);
  return (
    <Animated.View pointerEvents="none" style={[s.scanLine, { opacity, transform: [{ translateY }] }]} />
  );
};

const AngleChip: React.FC<{ label: string; state: 'idle' | 'active' | 'done' }> = ({ label, state }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (state === 'active') {
      Animated.spring(scaleAnim, { toValue: 1.08, useNativeDriver: true, tension: 80, friction: 6 }).start();
    } else {
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 6 }).start();
    }
  }, [state]);

  const bg     = state === 'done' ? C.greenDim : state === 'active' ? C.blueDim  : 'rgba(255,255,255,0.04)';
  const border = state === 'done' ? 'rgba(34,197,94,0.38)' : state === 'active' ? 'rgba(14,165,233,0.5)' : 'rgba(255,255,255,0.08)';
  const color  = state === 'done' ? C.green : state === 'active' ? C.blue : C.text3;

  return (
    <Animated.View style={[s.chip, { backgroundColor: bg, borderColor: border, transform: [{ scale: scaleAnim }] }]}>
      {state === 'done'
        ? <Icon name="check" type="feather" size={9} color={C.green} style={{ marginRight: 3 }} />
        : state === 'active'
        ? <PulseDot color={C.blue} size={5} />
        : null
      }
      <Text style={[s.chipTxt, { color, marginLeft: state !== 'idle' ? 4 : 0 }]}>{label.toUpperCase()}</Text>
    </Animated.View>
  );
};

// ─── Types ────────────────────────────────────────────────────────────────────
type CaptureStatus = 'idle' | 'capturing' | 'uploading' | 'done' | 'error';
type Props = NativeStackScreenProps<RootStackParamList, 'RecordFaceVideo'>;

// ─── Screen ───────────────────────────────────────────────────────────────────
const RecordFaceVideoScreen: React.FC<Props> = ({ navigation, route }) => {
  const { userId, fullName, uploadUrl } = (route.params as any) || {};
  const isFocused = useIsFocused();
  const ML_REGISTER_URL: string = uploadUrl || DEFAULT_UPLOAD_URL;

  const frontDevice = useCameraDevice('front');
const backDevice = useCameraDevice('back');
const device = frontDevice ?? backDevice;
  const format = useCameraFormat(device ?? undefined, [
    { photoResolution: { width: 1280, height: 720 } },
  ]);
  const camera = useRef<Camera>(null);

  const [permissionAsked, setPermissionAsked] = useState(false);
  const [hasPermission, setHasPermission]     = useState(false);
  const [cameraReady, setCameraReady]         = useState(false);
  const [recording, setRecording]             = useState(false);
  const [captureStatus, setCaptureStatus]     = useState<CaptureStatus>('idle');
  const [promptIndex, setPromptIndex]         = useState(0);
  const [promptCountdown, setPromptCountdown] = useState(PROMPT_DURATION_MS / 1000);
  const [frameCount, setFrameCount]           = useState(0);
  const [isCapturingFrame, setIsCapturingFrame] = useState(false);

  const framePathsRef    = useRef<string[]>([]);
  const stopCaptureRef   = useRef<(() => Promise<void>) | null>(null);
  const timersRef        = useRef<{
    tick?: ReturnType<typeof setInterval>;
    prompt?: ReturnType<typeof setInterval>;
    whole?: ReturnType<typeof setTimeout>;
    frame?: ReturnType<typeof setInterval>;
    firstTO?: ReturnType<typeof setTimeout>;
  }>({});

  const [uVisible, setUVisible] = useState(false);
  const [uCfg, setUCfg]         = useState<Omit<UniversalModalProps, 'visible'>>({ kind: 'info', title: '', message: '' });

  // Animations
  const progressAnim  = useRef(new Animated.Value(0)).current;
  const ovalPulseAnim = useRef(new Animated.Value(1)).current;
  const headerAnim    = useRef(new Animated.Value(0)).current;

  // ── entrance animation ──
  useEffect(() => {
    Animated.timing(headerAnim, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []);

  // ── oval pulse while recording ──
  useEffect(() => {
    if (recording) {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(ovalPulseAnim, { toValue: 1.015, duration: 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(ovalPulseAnim, { toValue: 1,     duration: 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      loop.start();
      return () => loop.stop();
    } else {
      ovalPulseAnim.setValue(1);
    }
  }, [recording]);

  // ── Modal helper ──────────────────────────────────────────────────────────
  const openUModal = useCallback((cfg: Omit<UniversalModalProps, 'visible'>) => {
    const hasButtons = cfg.primaryButton || cfg.secondaryButton;
    const primary = cfg.primaryButton || (!hasButtons ? { text: 'OK', onPress: () => setUVisible(false) } : undefined);
    setUCfg({
      dismissible: true, ...cfg,
      primaryButton: primary ? { ...primary, onPress: () => { setUVisible(false); primary?.onPress?.(); } } : undefined,
      secondaryButton: cfg.secondaryButton ? { ...cfg.secondaryButton, onPress: () => { setUVisible(false); cfg.secondaryButton?.onPress?.(); } } : undefined,
    });
    setUVisible(true);
  }, []);

  // ── Permissions ───────────────────────────────────────────────────────────
  const checkPermissions = useCallback(async () => {
    try {
      const cam = await Camera.requestCameraPermission();
      const mic = await Camera.requestMicrophonePermission();
      setHasPermission(cam === 'granted' && mic === 'granted');
    } catch { setHasPermission(false); }
    finally { setPermissionAsked(true); }
  }, []);

  useEffect(() => {
    Tts.setDucking(true);
    Tts.getInitStatus().then(() => {
      Tts.setDefaultLanguage('en-IN').catch(() => Tts.setDefaultLanguage('en-US').catch(() => {}));
      Tts.setDefaultRate(0.62, true);
    }).catch(() => {});
    return () => { Tts.stop(); };
  }, []);

  useEffect(() => { if (!permissionAsked) checkPermissions(); }, [permissionAsked, checkPermissions]);

  useEffect(() => {
    if (!recording) return;
    Tts.stop();
    Tts.speak(FACE_PROMPTS[promptIndex] ?? '');
  }, [promptIndex, recording]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => (recording || captureStatus === 'uploading'));
    return () => sub.remove();
  }, [recording, captureStatus]);

  useEffect(() => { return () => clearTimers(); }, []);

  // ── Progress animation ────────────────────────────────────────────────────
  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: frameCount / MAX_BATCH_FRAMES,
      duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: false,
    }).start();
  }, [frameCount]);

  const clearTimers = () => {
    const t = timersRef.current;
    if (t.tick)    clearInterval(t.tick);
    if (t.prompt)  clearInterval(t.prompt);
    if (t.whole)   clearTimeout(t.whole);
    if (t.frame)   clearInterval(t.frame);
    if (t.firstTO) clearTimeout(t.firstTO);
    timersRef.current = {};
  };

  // ── Frame capture ─────────────────────────────────────────────────────────
  const captureFrame = useCallback(async () => {
    if (!camera.current || !recording || isCapturingFrame) return;
    if (framePathsRef.current.length >= MAX_BATCH_FRAMES) return;
    setIsCapturingFrame(true);
    try {
      const photo = await camera.current.takePhoto({});
      const rawPath = photo?.path ?? '';
      if (!rawPath) throw new Error('No frame path');
      const uri = rawPath.startsWith('file://') ? rawPath : `file://${rawPath}`;
      framePathsRef.current.push(uri);
      const count = framePathsRef.current.length;
      setFrameCount(count);
      if (count >= MAX_BATCH_FRAMES) await stopCaptureRef.current?.();
    } catch (e) { console.warn('Frame error:', e); }
    finally { setIsCapturingFrame(false); }
  }, [recording, isCapturingFrame]);

  const startFrameLoop = useCallback(() => {
    timersRef.current.firstTO = setTimeout(() => {
      captureFrame();
      timersRef.current.frame = setInterval(() => captureFrame(), FRAME_INTERVAL_MS);
    }, 300);
  }, [captureFrame]);

  useEffect(() => {
    if (recording) startFrameLoop();
    return () => {
      if (timersRef.current.frame)   clearInterval(timersRef.current.frame);
      if (timersRef.current.firstTO) clearTimeout(timersRef.current.firstTO);
      timersRef.current.frame = timersRef.current.firstTO = undefined;
    };
  }, [recording, startFrameLoop]);

  // ── Upload ────────────────────────────────────────────────────────────────
  const uploadBatch = useCallback(async (paths: string[]) => {
    const toSend = paths.slice(0, MAX_BATCH_FRAMES);
    if (!toSend.length)   throw new Error('No frames captured.');
    if (!ML_REGISTER_URL) throw new Error('No ML register URL.');

    const form = new FormData();
    form.append('name', String(fullName || ''));
    form.append('user_id', String(userId || ''));
    toSend.forEach((uri, i) =>
      form.append('files', { uri, name: `frame_${i + 1}.jpg`, type: 'image/jpeg' } as any)
    );

    const controller = new AbortController();
    const timeout    = setTimeout(() => controller.abort(), 240_000);
    const startedAt  = Date.now();

    try {
      const res = await fetch(ML_REGISTER_URL, { method: 'POST', body: form, signal: controller.signal });
      clearTimeout(timeout);
      const responseText = await res.text().catch(() => '');
      if (!res.ok) {
        const err: any = new Error(`Register failed: HTTP ${res.status}${responseText ? ` – ${responseText.slice(0, 200)}` : ''}`);
        err.debugInfo = { url: ML_REGISTER_URL, status: res.status, durationMs: Date.now() - startedAt, framesSent: toSend.length, responsePreview: responseText?.slice(0, 500) };
        throw err;
      }
      try { return responseText ? JSON.parse(responseText) : {}; }
      catch { return { raw: responseText }; }
    } catch (e: any) {
      clearTimeout(timeout);
      if (!e.debugInfo) e.debugInfo = { url: ML_REGISTER_URL, framesSent: toSend.length, elapsedMs: Date.now() - startedAt, errorName: e?.name, errorMessage: e?.message };
      throw e;
    }
  }, [ML_REGISTER_URL, userId, fullName]);

  const cleanupPhotos = useCallback(async () => {
    await Promise.allSettled(
      framePathsRef.current.map(async (p) => { try { await RNFS.unlink(p.replace('file://', '')); } catch {} })
    );
  }, []);

  const finalizeUpload = useCallback(async () => {
    setCaptureStatus('uploading');
    Tts.stop();
    Tts.speak('Uploading your face data. Please wait.');
    try {
      if (framePathsRef.current.length === 0 && camera.current) {
        try {
          const photo = await camera.current.takePhoto({});
          const rawPath = photo?.path ?? '';
          if (rawPath) {
            const uri = rawPath.startsWith('file://') ? rawPath : `file://${rawPath}`;
            framePathsRef.current.push(uri);
            setFrameCount(framePathsRef.current.length);
          }
        } catch {}
      }
      await uploadBatch(framePathsRef.current);
      await cleanupPhotos();
      setCaptureStatus('done');
      openUModal({
        kind: 'success', title: 'Face ID Registered',
        message: 'Your Face ID has been registered successfully.',
        primaryButton: {
          text: 'Continue',
          onPress: async () => {
            await AsyncStorage.mergeItem(DRAFT_KEY, JSON.stringify({ videoRecorded: true, registeredOnML: true }));
            await AsyncStorage.setItem(RESTORE_FLAG_KEY, '1');
            navigation.goBack();
          },
        },
      });
    } catch (e: any) {
      console.error('Batch upload error', e);
      setCaptureStatus('error');
      openUModal({
        kind: 'error', title: 'Registration Failed',
        message: `${e?.message ?? 'Could not upload photos.'}\n\n${buildDebugInfo('Debug', { url: ML_REGISTER_URL, framesCaptured: framePathsRef.current.length, errorName: e?.name, errorMessage: e?.message, backendDebug: e?.debugInfo || null })}`,
        primaryButton: {
          text: 'OK',
          onPress: async () => {
            await AsyncStorage.mergeItem(DRAFT_KEY, JSON.stringify({ videoRecorded: true, registeredOnML: false }));
            await AsyncStorage.setItem(RESTORE_FLAG_KEY, '1');
            navigation.goBack();
          },
        },
      });
    } finally { framePathsRef.current = []; setFrameCount(0); }
  }, [uploadBatch, cleanupPhotos, navigation, ML_REGISTER_URL, openUModal]);

  // ── Session controls ──────────────────────────────────────────────────────
  const startCapture = useCallback(async () => {
    if (!device || !cameraReady || !hasPermission) {
      openUModal({ kind: 'warning', title: 'Camera Not Ready', message: 'Ensure camera permission is granted.' }); return;
    }
    if (!userId || !fullName) {
      openUModal({ kind: 'warning', title: 'Missing Info', message: 'User ID and Full Name are required.' }); return;
    }
    try {
      setRecording(true);
      setCaptureStatus('capturing');
      Tts.stop();
      Tts.speak('Starting face registration. Follow the instructions.');
      framePathsRef.current = [];
      setFrameCount(0);
      setPromptIndex(0);
      setPromptCountdown(PROMPT_DURATION_MS / 1000);

      timersRef.current.tick = setInterval(() => {
        setPromptCountdown(s => s <= 1 ? PROMPT_DURATION_MS / 1000 : s - 1);
      }, 1000);

      let idx = 0;
      timersRef.current.prompt = setInterval(() => {
        idx += 1;
        if (idx < FACE_PROMPTS.length) setPromptIndex(idx);
      }, PROMPT_DURATION_MS);

      timersRef.current.whole = setTimeout(() => {
        stopCaptureRef.current?.();
      }, FACE_PROMPTS.length * PROMPT_DURATION_MS);
    } catch (e: any) {
      setRecording(false); setCaptureStatus('idle'); clearTimers();
      openUModal({ kind: 'error', title: 'Error Starting', message: e?.message ?? 'Unable to start.' });
    }
  }, [device, cameraReady, hasPermission, userId, fullName, openUModal]);

  const stopCapture = useCallback(async () => {
    Tts.stop();
    clearTimers();
    try { await finalizeUpload(); }
    finally { setRecording(false); }
  }, [finalizeUpload]);

  useEffect(() => { stopCaptureRef.current = stopCapture; }, [stopCapture]);

  // ── Derived ───────────────────────────────────────────────────────────────
  const disabledStart = !device || !hasPermission || !cameraReady || recording || captureStatus === 'uploading';
  const isDone        = captureStatus === 'done';
  const isUploading   = captureStatus === 'uploading';

  const progressWidth = progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  const chipState = (idx: number): 'idle' | 'active' | 'done' => {
    if (!recording && !isDone) return 'idle';
    if (isDone) return 'done';
    if (idx < promptIndex)  return 'done';
    if (idx === promptIndex) return 'active';
    return 'idle';
  };

  const ovalBorderColor = recording
    ? isDone ? C.green : C.blue
    : 'rgba(255,255,255,0.22)';

  const statusConfig = (() => {
    switch (captureStatus) {
      case 'capturing': return { bg: C.blueDim,  border: 'rgba(14,165,233,0.28)',  icon: 'radio',           iconType: 'feather', iconColor: C.blue,  title: 'Capturing Frames',     sub: 'Follow the on-screen prompts',            showProgress: true  };
      case 'uploading': return { bg: C.blueDim,  border: 'rgba(14,165,233,0.28)',  icon: 'upload-cloud',    iconType: 'feather', iconColor: C.blue,  title: 'Uploading to Server',  sub: 'Processing face data, please wait…',      showProgress: false };
      case 'done':      return { bg: C.greenDim, border: 'rgba(34,197,94,0.28)',   icon: 'check-circle',    iconType: 'feather', iconColor: C.green, title: 'Face ID Registered',   sub: `${MAX_BATCH_FRAMES} frames · Embeddings saved`,  showProgress: false };
      case 'error':     return { bg: 'rgba(239,68,68,0.10)', border: 'rgba(239,68,68,0.28)', icon: 'alert-circle', iconType: 'feather', iconColor: C.red, title: 'Registration Failed', sub: 'Tap retry or check your connection', showProgress: false };
      default:          return { bg: C.amberDim, border: 'rgba(245,158,11,0.28)',  icon: 'alert-triangle',  iconType: 'feather', iconColor: C.amber, title: 'Not Started Yet',      sub: 'Tap Start Registration to begin',         showProgress: false };
    }
  })();

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <View style={s.wrap}>
      <SafeAreaView edges={['top']} style={s.safeTop}>

        {/* ── Top navigation bar ── */}
        {/* Back button ONLY here — MenuButton is NOT used on this screen
            to avoid the collision. The drawer can be accessed from AddEmployee. */}
        <View style={s.navBar}>
          <TouchableOpacity
            style={[s.navBtn, (recording || isUploading) && s.navBtnDisabled]}
            onPress={() => !recording && !isUploading && navigation.goBack()}
            disabled={recording || isUploading}
            activeOpacity={0.8}
          >
            <Icon name="arrow-left" type="feather" size={17} color={(recording || isUploading) ? C.text3 : C.text2} />
          </TouchableOpacity>

          <View style={s.navCenter}>
            <Text style={s.navTitle}>Face Registration</Text>
            <Text style={s.navSub}>{fullName ? `For ${fullName}` : 'Position your face'}</Text>
          </View>

          <View style={s.navBadge}>
            <Text style={s.navBadgeTxt}>2 / 2</Text>
          </View>
        </View>

        {/* ── Step progress bar ── */}
        <View style={s.stepBar}>
          {/* Step 1 — done */}
          <View style={s.stepItem}>
            <View style={[s.stepDot, s.stepDone]}>
              <Icon name="check" type="feather" size={10} color={C.green} />
            </View>
            <Text style={[s.stepLabel, { color: C.green }]}>Details</Text>
          </View>
          <View style={[s.stepConnector, { backgroundColor: C.green }]} />
          {/* Step 2 — active */}
          <View style={s.stepItem}>
            <View style={[s.stepDot, s.stepActive]}>
              <Text style={s.stepNum}>2</Text>
            </View>
            <Text style={[s.stepLabel, { color: C.blue }]}>Face ID</Text>
          </View>
        </View>
      </SafeAreaView>

      {/* ── Camera area ── */}
      <View style={s.cameraBox}>
        {!hasPermission ? (
          <View style={s.center}>
            <View style={s.permIcon}>
              <Icon name="camera-off" type="feather" size={28} color={C.text3} />
            </View>
            <Text style={s.permTitle}>Camera Permission Required</Text>
            <Text style={s.permSub}>Grant access to capture your face angles</Text>
            {permissionAsked && (
              <TouchableOpacity style={s.settingsBtn} onPress={() => openSettings()} activeOpacity={0.85}>
                <Text style={s.settingsBtnTxt}>Open Settings</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : !device ? (
          <View style={s.center}>
            <ActivityIndicator size="large" color={C.blue} />
            <Text style={s.permSub}>Loading camera…</Text>
          </View>
        ) : (
          <>
            <Camera
              ref={camera}
              style={StyleSheet.absoluteFill}
              device={device}
              format={format}
              isActive={isFocused}
              photo={true}
              video={false}
              audio={false}
              onInitialized={() => setCameraReady(true)}
              onError={(err) => openUModal({ kind: 'error', title: 'Camera Error', message: err?.message ?? 'Unknown error.' })}
            />

            {/* Subtle grid */}
            <View style={s.grid} pointerEvents="none">
              {[1, 2].map(i => <View key={`h${i}`} style={[s.gridH, { top: `${i * 33.33}%` as any }]} />)}
              {[1, 2].map(i => <View key={`v${i}`} style={[s.gridV, { left: `${i * 33.33}%` as any }]} />)}
            </View>

            {/* Camera overlay content */}
            <View style={s.camOverlay} pointerEvents="none">

              {/* Prompt / idle hint at top */}
              <View style={s.promptZone}>
                {recording ? (
                  <View style={s.promptPill}>
                    <PulseDot color={C.blue} size={6} />
                    <Text style={s.promptTxt}>{FACE_PROMPTS[promptIndex]}</Text>
                    <View style={s.promptStepBadge}>
                      <Text style={s.promptStepTxt}>{promptIndex + 1}/{FACE_PROMPTS.length}</Text>
                    </View>
                  </View>
                ) : (
                  <View style={s.idleHint}>
                    <Text style={s.idleHintTxt}>
                      {isDone ? '✓  Face ID Registered' : 'Centre your face and tap Start'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Oval + chips */}
              <View style={s.ovalZone}>
                <Animated.View style={[s.ovalContainer, { transform: [{ scale: ovalPulseAnim }] }]}>
                  {/* Outer glow ring when recording */}
                  {recording && (
                    <View style={[s.ovalGlowRing, { borderColor: C.blue + '44' }]} />
                  )}

                  {/* Main oval */}
                  <View style={[s.oval, { borderColor: ovalBorderColor }]}>
                    <ScanLine active={recording} />

                    {/* Corner brackets */}
                    {(['TL','TR','BL','BR'] as const).map(pos => (
                      <View key={pos} style={[s.corner, s[`corner${pos}` as keyof typeof s] as any]}>
                        <View style={[s.cornerH, { backgroundColor: recording ? C.blue : 'rgba(255,255,255,0.5)' }]} />
                        <View style={[s.cornerV, { backgroundColor: recording ? C.blue : 'rgba(255,255,255,0.5)' }]} />
                      </View>
                    ))}

                    {/* Crosshair */}
                    <View style={s.crossH} />
                    <View style={s.crossV} />
                  </View>
                </Animated.View>

                {/* Angle chips */}
                <View style={s.chipsRow}>
                  {FACE_PROMPTS.map((p, i) => (
                    <AngleChip key={p} label={p} state={chipState(i)} />
                  ))}
                </View>
              </View>
            </View>

            {/* Frame counter — bottom-left, outside overlay so it's always on top */}
            {recording && (
              <View style={s.frameCounter}>
                <PulseDot color={C.red} size={5} />
                <Text style={s.frameCountTxt}>{frameCount}<Text style={{ color: C.text3 }}> / {MAX_BATCH_FRAMES}</Text></Text>
              </View>
            )}

            {/* Countdown — bottom-right */}
            {recording && (
              <View style={s.countdown}>
                <Text style={s.countdownNum}>{promptCountdown}</Text>
                <Text style={s.countdownUnit}>s</Text>
              </View>
            )}
          </>
        )}
      </View>

      {/* ── Bottom panel ── */}
      <View style={s.panel}>

        {/* Status strip */}
        <View style={[s.statusStrip, { backgroundColor: statusConfig.bg, borderColor: statusConfig.border }]}>
          <View style={[s.statusIconWrap, { backgroundColor: statusConfig.bg, borderColor: statusConfig.border }]}>
            <Icon name={statusConfig.icon} type={statusConfig.iconType} size={20} color={statusConfig.iconColor} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.statusTitle, { color: statusConfig.iconColor }]}>{statusConfig.title}</Text>
            <Text style={s.statusSub}>{statusConfig.sub}</Text>
            {statusConfig.showProgress && (
              <View style={s.progressTrack}>
                <Animated.View style={[s.progressFill, { width: progressWidth }]} />
                <Text style={s.progressTxt}>{frameCount} / {MAX_BATCH_FRAMES} frames</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action buttons */}
        <View style={s.btnRow}>
          {!recording ? (
            <>
              <TouchableOpacity
                style={[
                  s.btnPrimary,
                  isDone ? s.btnRecapture : s.btnStart,
                  (disabledStart && !isDone) && s.btnDisabled,
                ]}
                disabled={disabledStart && !isDone}
                onPress={isDone ? () => { setCaptureStatus('idle'); setFrameCount(0); } : startCapture}
                activeOpacity={0.85}
              >
                <Icon
                  name={isDone ? 'refresh-cw' : 'video'}
                  type="feather" size={18}
                  color={isDone ? C.green : '#07111E'}
                />
                <Text style={[s.btnPrimaryTxt, isDone && { color: C.green }]}>
                  {isDone ? 'Re-capture' : 'Start Registration'}
                </Text>
              </TouchableOpacity>

              {isDone ? (
                <TouchableOpacity
                  style={[s.btnPrimary, s.btnSubmit]}
                  onPress={async () => {
                    await AsyncStorage.mergeItem(DRAFT_KEY, JSON.stringify({ videoRecorded: true, registeredOnML: true }));
                    await AsyncStorage.setItem(RESTORE_FLAG_KEY, '1');
                    navigation.goBack();
                  }}
                  activeOpacity={0.85}
                >
                  <Icon name="check" type="feather" size={18} color="#07111E" />
                  <Text style={s.btnPrimaryTxt}>Done</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={s.btnInfo}
                  onPress={() => openUModal({
                    kind: 'info', title: 'How It Works',
                    message: `We guide you through ${FACE_PROMPTS.length} poses:\n${FACE_PROMPTS.join(', ')}.\n\nHold each pose for ${PROMPT_DURATION_MS / 1000}s. Ensure good lighting and keep your face centred.`,
                  })}
                  activeOpacity={0.8}
                >
                  <Icon name="info" type="feather" size={18} color={C.text2} />
                </TouchableOpacity>
              )}
            </>
          ) : (
            <TouchableOpacity style={[s.btnPrimary, s.btnStop]} onPress={stopCapture} activeOpacity={0.85}>
              <Icon name="square" type="feather" size={16} color="#1A0800" />
              <Text style={[s.btnPrimaryTxt, { color: '#1A0800' }]}>Stop & Upload</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Uploading full-screen overlay */}
      {isUploading && (
        <View style={s.uploadOverlay}>
          <View style={s.uploadCard}>
            <ActivityIndicator size="large" color={C.blue} />
            <Text style={s.uploadTitle}>Uploading Face Data</Text>
            <Text style={s.uploadSub}>Processing {frameCount} frames…</Text>
            <View style={s.uploadProgressTrack}>
              <View style={[s.uploadProgressFill, { width: '100%' }]} />
            </View>
          </View>
        </View>
      )}

      <UniversalModal visible={uVisible} {...uCfg} onRequestClose={() => setUVisible(false)} />
    </View>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  wrap:    { flex: 1, backgroundColor: C.bg },
  safeTop: { backgroundColor: C.bg },

  // ── Nav bar ──
  // No MenuButton here — back arrow + title + step badge only
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  navBtn: {
    width: 36, height: 36, borderRadius: 11,
    backgroundColor: C.surface2, borderWidth: 1, borderColor: C.border2,
    alignItems: 'center', justifyContent: 'center',
  },
  navBtnDisabled: { opacity: 0.35 },
  navCenter: { flex: 1 },
  navTitle: { color: C.text,  fontWeight: '800', fontSize: 15, letterSpacing: 0.1 },
  navSub:   { color: C.text3, fontWeight: '600', fontSize: 11, marginTop: 1 },
  navBadge: {
    backgroundColor: C.blueDim, borderWidth: 1, borderColor: 'rgba(14,165,233,0.28)',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  navBadgeTxt: { color: C.blue, fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  // ── Step bar ──
  stepBar: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 10,
    backgroundColor: C.surface,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border,
  },
  stepItem:      { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepConnector: { flex: 1, height: 1.5, marginHorizontal: 8, borderRadius: 2 },
  stepDot: {
    width: 26, height: 26, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5,
  },
  stepDone:   { backgroundColor: C.greenDim, borderColor: C.green },
  stepActive: {
    backgroundColor: C.blueDim, borderColor: C.blue,
    shadowColor: C.blue, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.5, shadowRadius: 6, elevation: 4,
  },
  stepNum:   { color: C.blue,  fontWeight: '900', fontSize: 12 },
  stepLabel: { fontSize: 11,   fontWeight: '800', letterSpacing: 0.4 },

  // ── Camera ──
  cameraBox: { flex: 1, backgroundColor: '#040810', overflow: 'hidden' },
  grid:      { ...StyleSheet.absoluteFillObject, zIndex: 1 },
  gridH: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255,255,255,0.035)' },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth,  backgroundColor: 'rgba(255,255,255,0.035)' },

  camOverlay: {
    ...StyleSheet.absoluteFillObject, zIndex: 2,
    alignItems: 'center', justifyContent: 'space-around',
    paddingVertical: 18,
  },

  // ── Prompt ──
  promptZone: { alignItems: 'center', minHeight: 44 },
  promptPill: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: 'rgba(14,165,233,0.18)',
    borderWidth: 1, borderColor: 'rgba(14,165,233,0.45)',
    borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10,
  },
  promptTxt: { color: '#E0F2FE', fontWeight: '800', fontSize: 16, letterSpacing: 0.2 },
  promptStepBadge: {
    backgroundColor: 'rgba(14,165,233,0.25)', borderRadius: 999,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  promptStepTxt: { color: '#7DD3FC', fontWeight: '800', fontSize: 10, letterSpacing: 0.5 },
  idleHint: { paddingHorizontal: 16, paddingVertical: 8, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 999 },
  idleHintTxt: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontWeight: '600', textAlign: 'center' },

  // ── Oval ──
  ovalZone:      { alignItems: 'center', gap: 16 },
  ovalContainer: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  ovalGlowRing: {
    position: 'absolute',
    width: OVAL_W + 24, height: OVAL_H_STYLE + 24,
    borderRadius: (OVAL_W + 24) / 2,
    borderWidth: 1.5,
  },
  oval: {
    width: OVAL_W, height: OVAL_H_STYLE,
    borderRadius: OVAL_W / 2,
    borderWidth: 2,
    backgroundColor: 'rgba(255,255,255,0.02)',
    overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center',
  },
  scanLine: {
    position: 'absolute', top: 0, left: 20, right: 20,
    height: 1.5, backgroundColor: C.scanLine,
  },

  // Corner brackets
  corner:    { position: 'absolute', width: CORNER_LEN + CORNER_THICK, height: CORNER_LEN + CORNER_THICK },
  cornerTL:  { top: 12, left: 12 },
  cornerTR:  { top: 12, right: 12 },
  cornerBL:  { bottom: 12, left: 12 },
  cornerBR:  { bottom: 12, right: 12 },
  cornerH: {
    position: 'absolute', top: 0, left: 0,
    height: CORNER_THICK, width: CORNER_LEN, borderRadius: 2,
  },
  cornerV: {
    position: 'absolute', top: 0, left: 0,
    width: CORNER_THICK, height: CORNER_LEN, borderRadius: 2,
  },
  crossH: { position: 'absolute', top: '50%', left: '28%', right: '28%', height: 1, backgroundColor: 'rgba(14,165,233,0.3)' },
  crossV: { position: 'absolute', left: '50%', top: '28%', bottom: '28%', width: 1,  backgroundColor: 'rgba(14,165,233,0.3)' },

  // Chips
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center', paddingHorizontal: 12 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 9, paddingVertical: 5,
    borderRadius: 8, borderWidth: 1,
  },
  chipTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  // Frame counter & countdown
  frameCounter: {
    position: 'absolute', bottom: 14, left: 14, zIndex: 5,
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: 'rgba(6,12,22,0.80)',
    borderWidth: 1, borderColor: C.border2,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7,
  },
  frameCountTxt: { color: C.text2, fontWeight: '800', fontSize: 12 },
  countdown: {
    position: 'absolute', bottom: 14, right: 14, zIndex: 5,
    flexDirection: 'row', alignItems: 'baseline', gap: 2,
    backgroundColor: 'rgba(6,12,22,0.80)',
    borderWidth: 1, borderColor: C.border2,
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 7,
  },
  countdownNum:  { color: C.text,  fontSize: 22, fontWeight: '900' },
  countdownUnit: { color: C.text3, fontSize: 12, fontWeight: '700' },

  // Permission state
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32 },
  permIcon: {
    width: 64, height: 64, borderRadius: 20,
    backgroundColor: C.surface2, borderWidth: 1, borderColor: C.border2,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  permTitle:    { color: C.text,  fontWeight: '800', fontSize: 16, textAlign: 'center' },
  permSub:      { color: C.text3, fontWeight: '500', fontSize: 13, textAlign: 'center', lineHeight: 20 },
  settingsBtn:  { marginTop: 8, backgroundColor: C.blue, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 14 },
  settingsBtnTxt:{ color: '#07111E', fontWeight: '800', fontSize: 14 },

  // ── Bottom panel ──
  panel: {
    backgroundColor: C.surface,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border,
    paddingHorizontal: 16, paddingTop: 14, paddingBottom: 28, gap: 12,
  },

  statusStrip: {
    borderRadius: 16, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
  },
  statusIconWrap: {
    width: 40, height: 40, borderRadius: 12,
    borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  statusTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 0.1 },
  statusSub:   { color: C.text3, fontSize: 11, fontWeight: '500', marginTop: 3, lineHeight: 16 },
  progressTrack: {
    marginTop: 10, height: 4, borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.07)', overflow: 'visible',
  },
  progressFill: { height: '100%', borderRadius: 99, backgroundColor: C.blue },
  progressTxt:  { color: C.text3, fontSize: 10, fontWeight: '600', marginTop: 5 },

  // Buttons
  btnRow:    { flexDirection: 'row', gap: 10 },
  btnPrimary: {
    flex: 1, height: 54, borderRadius: 18,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
  },
  btnStart: {
    backgroundColor: C.blue,
    shadowColor: C.blue, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.4, shadowRadius: 14, elevation: 8,
  },
  btnRecapture: {
    backgroundColor: C.greenDim, borderWidth: 1.5, borderColor: 'rgba(34,197,94,0.38)',
  },
  btnStop: {
    backgroundColor: C.amber,
    shadowColor: C.amber, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.35, shadowRadius: 14, elevation: 8,
  },
  btnSubmit: {
    backgroundColor: C.green,
    shadowColor: C.green, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.38, shadowRadius: 14, elevation: 8,
  },
  btnDisabled: { opacity: 0.35, shadowOpacity: 0, elevation: 0 },
  btnPrimaryTxt: { color: '#07111E', fontWeight: '900', fontSize: 15, letterSpacing: 0.2 },
  btnInfo: {
    width: 54, height: 54, borderRadius: 18,
    borderWidth: 1.5, borderColor: C.border2,
    backgroundColor: C.surface2,
    alignItems: 'center', justifyContent: 'center',
  },

  // Upload overlay
  uploadOverlay: {
    ...StyleSheet.absoluteFillObject, zIndex: 20,
    backgroundColor: 'rgba(6,12,22,0.85)',
    alignItems: 'center', justifyContent: 'center',
  },
  uploadCard: {
    backgroundColor: C.surface, borderWidth: 1, borderColor: C.border2,
    borderRadius: 24, padding: 36, alignItems: 'center', gap: 12, minWidth: 220,
  },
  uploadTitle: { color: C.text,  fontWeight: '800', fontSize: 16 },
  uploadSub:   { color: C.text2, fontSize: 13, fontWeight: '500' },
  uploadProgressTrack: {
    width: 140, height: 3, borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden', marginTop: 4,
  },
  uploadProgressFill: { height: '100%', borderRadius: 99, backgroundColor: C.blue },
});

export default RecordFaceVideoScreen;