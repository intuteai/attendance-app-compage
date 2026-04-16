import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../navigation/types';
import { Icon } from 'react-native-elements';
import { styles } from './AddEmployeeScreen.styles';
import { useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import UniversalModal, { UniversalModalProps } from '../../components/UniversalModal';
import MenuButton from '../../screens/AppDrawer/MenuButton';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = NativeStackScreenProps<RootStackParamList, 'AddEmployee'>;

const ML_BASE_URL = 'http://148.66.155.196:6900';
const ML_REGISTER_URL = `${ML_BASE_URL}/register`;
const ERP_BASE_URL = 'https://5ye41lpfm5.execute-api.ap-south-1.amazonaws.com';
const ERP_CREATE_EMPLOYEE_URL = ERP_BASE_URL ? `${ERP_BASE_URL}/employee` : '';

const DRAFT_KEY = 'addEmployeeDraft:v1';
const RESTORE_FLAG_KEY = 'addEmployee:restoreOnReturn';

export const FACE_PROMPTS: ReadonlyArray<string> = [
  'Look straight', 'Turn left', 'Turn right',
  'Look up', 'Look down', 'Smile',
];

// ─── Animated Input Field ────────────────────────────────────────────────────

const AnimatedInput: React.FC<{
  label: string;
  icon: string;
  iconType?: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  editable?: boolean;
  keyboardType?: any;
  autoCapitalize?: any;
  multiline?: boolean;
  numberOfLines?: number;
  returnKeyType?: any;
}> = ({ label, icon, iconType = 'feather', value, onChangeText, placeholder,
        editable = true, keyboardType, autoCapitalize, multiline, numberOfLines, returnKeyType }) => {
  const [focused, setFocused] = useState(false);
  const borderAnim = useRef(new Animated.Value(0)).current;

  const onFocus = () => {
    setFocused(true);
    Animated.timing(borderAnim, { toValue: 1, duration: 180, useNativeDriver: false }).start();
  };
  const onBlur = () => {
    setFocused(false);
    Animated.timing(borderAnim, { toValue: 0, duration: 180, useNativeDriver: false }).start();
  };

  const borderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#1E2D45', '#0EA5E9'],
  });

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <Animated.View style={[styles.inputWrap, { borderColor }]}>
        <View style={[styles.inputIconBox, focused && styles.inputIconBoxFocused]}>
          <Icon name={icon} type={iconType} size={15} color={focused ? '#0EA5E9' : '#475569'} />
        </View>
        <TextInput
          style={[styles.input, multiline && styles.inputMultiline]}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#334155"
          editable={editable}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          multiline={multiline}
          numberOfLines={numberOfLines}
          textAlignVertical={multiline ? 'top' : 'center'}
          returnKeyType={returnKeyType}
          onFocus={onFocus}
          onBlur={onBlur}
        />
        {!!value && (
          <View style={styles.inputDot} />
        )}
      </Animated.View>
    </View>
  );
};

// ─── Step Indicator ──────────────────────────────────────────────────────────

const StepIndicator: React.FC<{
  step: number; label: string; status: 'done' | 'active' | 'idle'; isLast?: boolean;
}> = ({ step, label, status, isLast }) => {
  const scaleAnim = useRef(new Animated.Value(status === 'active' ? 1 : 0.9)).current;

  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: status === 'active' ? 1.08 : status === 'done' ? 1 : 0.88,
      useNativeDriver: true, tension: 80, friction: 8,
    }).start();
  }, [status]);

  const bgColor = status === 'done' ? '#064E3B' : status === 'active' ? '#0C2A42' : '#0F172A';
  const borderColor = status === 'done' ? '#10B981' : status === 'active' ? '#0EA5E9' : '#1E2D45';
  const numColor = status === 'done' ? '#10B981' : status === 'active' ? '#0EA5E9' : '#334155';
  const textColor = status === 'done' ? '#6EE7B7' : status === 'active' ? '#7DD3FC' : '#475569';

  return (
    <View style={styles.stepItem}>
      <Animated.View style={[styles.stepBubble, { backgroundColor: bgColor, borderColor }, { transform: [{ scale: scaleAnim }] }]}>
        {status === 'done'
          ? <Icon name="check" type="feather" size={13} color="#10B981" />
          : <Text style={[styles.stepNum, { color: numColor }]}>{step}</Text>
        }
      </Animated.View>
      <Text style={[styles.stepLabel, { color: textColor }]}>{label}</Text>
      {!isLast && (
        <View style={[styles.stepLine, status === 'done' && styles.stepLineDone]} />
      )}
    </View>
  );
};

// ─── Section Card ────────────────────────────────────────────────────────────

const SectionCard: React.FC<{
  icon: string; iconType?: string; accentColor: string;
  title: string; subtitle: string; children: React.ReactNode;
}> = ({ icon, iconType = 'feather', accentColor, title, subtitle, children }) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <View style={[styles.cardIconWrap, { backgroundColor: accentColor + '22', borderColor: accentColor + '44' }]}>
        <Icon name={icon} type={iconType} size={16} color={accentColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
    </View>
    <View style={styles.cardDivider} />
    {children}
  </View>
);

// ─── Main Screen ─────────────────────────────────────────────────────────────

const AddEmployeeScreen: React.FC<Props> = ({ navigation }) => {
  const [fullName, setFullName]         = useState('');
  const [empId, setEmpId]               = useState('');
  const [userId, setUserId]             = useState('');
  const [phone, setPhone]               = useState('');
  const [email, setEmail]               = useState('');
  const [dateOfJoining, setDateOfJoining] = useState('');
  const [address, setAddress]           = useState('');
  const [submitting, setSubmitting]     = useState(false);
  const [videoRecorded, setVideoRecorded] = useState(false);
  const [registeredOnML, setRegisteredOnML] = useState(false);

  const routeAny = useRoute<any>();
  const savingRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hydratedRef = useRef(false);

  const [uVisible, setUVisible]   = useState(false);
  const [uCfg, setUCfg]           = useState<Omit<UniversalModalProps, 'visible'>>({ kind: 'info', title: '', message: '' });

  // Header entrance animation
  const headerAnim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(headerAnim, { toValue: 1, duration: 500, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, []);

  const openUModal = (cfg: Omit<UniversalModalProps, 'visible'>) => {
    const hasButtons = cfg.primaryButton || cfg.secondaryButton;
    const primary = cfg.primaryButton || (!hasButtons ? { text: 'OK', onPress: () => setUVisible(false) } : undefined);
    setUCfg({
      dismissible: true, ...cfg,
      primaryButton: primary ? { ...primary, onPress: () => { setUVisible(false); primary?.onPress?.(); } } : undefined,
      secondaryButton: cfg.secondaryButton ? { ...cfg.secondaryButton, onPress: () => { setUVisible(false); cfg.secondaryButton?.onPress?.(); } } : undefined,
    });
    setUVisible(true);
  };

  const saveDraft = async () => {
    if (!hydratedRef.current) return;
    try {
      await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({
        fullName, empId, userId, phone, email, dateOfJoining, address, videoRecorded, registeredOnML,
      }));
    } catch {}
  };

  const loadDraft = async () => {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.fullName === 'string') setFullName(d.fullName);
      if (typeof d.empId === 'string') setEmpId(d.empId);
      if (typeof d.userId === 'string') setUserId(d.userId);
      if (typeof d.phone === 'string') setPhone(d.phone);
      if (typeof d.email === 'string') setEmail(d.email);
      if (typeof d.dateOfJoining === 'string') setDateOfJoining(d.dateOfJoining);
      if (typeof d.address === 'string') setAddress(d.address);
      if (typeof d.videoRecorded === 'boolean') setVideoRecorded(d.videoRecorded);
      if (typeof d.registeredOnML === 'boolean') setRegisteredOnML(d.registeredOnML);
    } catch {}
  };

  const clearDraft = async () => { try { await AsyncStorage.removeItem(DRAFT_KEY); } catch {} };

  useEffect(() => {
    if (savingRef.current) clearTimeout(savingRef.current);
    savingRef.current = setTimeout(saveDraft, 300);
    return () => { if (savingRef.current) clearTimeout(savingRef.current); };
  }, [fullName, empId, userId, phone, email, dateOfJoining, address, videoRecorded, registeredOnML]);

  useEffect(() => {
    (async () => {
      try {
        const restore = await AsyncStorage.getItem(RESTORE_FLAG_KEY);
        if (restore === '1') { await loadDraft(); }
        else {
          await AsyncStorage.removeItem(DRAFT_KEY);
          setFullName(''); setEmpId(''); setUserId(''); setPhone(''); setEmail('');
          setDateOfJoining(''); setAddress(''); setVideoRecorded(false); setRegisteredOnML(false);
        }
      } finally { hydratedRef.current = true; }
    })();
  }, []);

  useEffect(() => {
    const unsub = navigation.addListener('focus', () => {
      (async () => {
        await loadDraft();
        const done = routeAny?.params?.videoDone;
        const ml = routeAny?.params?.mlRegistered;
        if (done !== undefined) {
          setVideoRecorded(Boolean(done));
          setRegisteredOnML(Boolean(ml));
          navigation.setParams?.({ videoDone: undefined, mlRegistered: undefined } as any);
        }
        await AsyncStorage.removeItem(RESTORE_FLAG_KEY);
      })();
    });
    return unsub;
  }, [navigation, routeAny]);

  const resetForm = () => {
    setFullName(''); setEmpId(''); setUserId(''); setPhone(''); setEmail('');
    setDateOfJoining(''); setAddress(''); setVideoRecorded(false); setRegisteredOnML(false);
    clearDraft();
  };

  const handleSubmit = async () => {
    if (!fullName.trim()) {
      openUModal({ kind: 'warning', title: 'Missing Name', message: 'Please enter the full name.' }); return;
    }
    if (!empId.trim() || !userId.trim() || !phone.trim() || !dateOfJoining.trim() || !address.trim()) {
      openUModal({ kind: 'warning', title: 'Incomplete Details', message: 'Please fill Employee ID, User ID, Phone, Date of Joining, and Address.' }); return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email)) {
      openUModal({ kind: 'warning', title: 'Invalid Email', message: 'Please enter a valid email address.' }); return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfJoining.trim())) {
      openUModal({ kind: 'warning', title: 'Invalid Date', message: 'Date of Joining must be YYYY-MM-DD format.' }); return;
    }
    if (!videoRecorded || !registeredOnML) {
      openUModal({ kind: 'info', title: 'Face Registration Required', message: 'Please complete face capture before submitting.' }); return;
    }
    if (!ERP_CREATE_EMPLOYEE_URL) {
      openUModal({
        kind: 'success', title: 'Registration Complete',
        message: `${fullName} has been registered successfully.`,
        primaryButton: { text: 'Done', onPress: () => navigation.goBack() },
      });
      resetForm(); return;
    }
    try {
      setSubmitting(true);
      const resp = await fetch(ERP_CREATE_EMPLOYEE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          employee_id: empId.trim(), user_id: userId.trim(), phone_number: phone.trim(),
          date_of_joining: dateOfJoining.trim(), address: address.trim(),
          name: fullName.trim(), email: email.trim() || undefined,
        }),
      });
      if (!resp.ok) {
        const t = await resp.text().catch(() => '');
        throw new Error(`HTTP ${resp.status}${t ? ` – ${t}` : ''}`);
      }
      openUModal({
        kind: 'success', title: 'Employee Added',
        message: `${fullName} has been registered successfully.`,
        primaryButton: { text: 'Done', onPress: () => navigation.goBack() },
      });
      resetForm();
    } catch (err: any) {
      openUModal({ kind: 'error', title: 'Submission Failed', message: err?.message ?? 'Could not submit employee.' });
    } finally { setSubmitting(false); }
  };

  // Derive step status
  const hasDetails = !!(fullName && empId && userId && phone);
  const step1Status = hasDetails ? 'done' : 'active';
  const step2Status = registeredOnML ? 'done' : hasDetails ? 'active' : 'idle';
  const step3Status = registeredOnML ? 'active' : 'idle';

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <MenuButton />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.pad}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Header ── */}
          <Animated.View style={[styles.header, {
            opacity: headerAnim,
            transform: [{ translateY: headerAnim.interpolate({ inputRange: [0,1], outputRange: [-16, 0] }) }],
          }]}>
            <View style={styles.headerTextBlock}>
              <Text style={styles.headerEyebrow}>EMPLOYEE REGISTRATION</Text>
              <Text style={styles.headerTitle}>Add Employee</Text>
            </View>
            <View style={styles.headerBadge}>
              <Icon name="user-plus" type="feather" size={18} color="#0EA5E9" />
            </View>
          </Animated.View>

          {/* ── Step Indicator ── */}
          <View style={styles.stepRow}>
            <StepIndicator step={1} label="Details"  status={step1Status} />
            <StepIndicator step={2} label="Face"     status={step2Status} />
            <StepIndicator step={3} label="Submit"   status={step3Status} isLast />
          </View>

          {/* ── Card 1: Personal Details ── */}
          <SectionCard
            icon="user" accentColor="#0EA5E9"
            title="Personal Details" subtitle="Basic identity information"
          >
            <AnimatedInput
              label="Full Name" icon="user" value={fullName} onChangeText={setFullName}
              placeholder="e.g., Aarav Sharma" autoCapitalize="words" editable={!submitting} returnKeyType="next"
            />
            <View style={styles.inputRow}>
              <View style={{ flex: 1 }}>
                <AnimatedInput
                  label="Employee ID" icon="briefcase" value={empId} onChangeText={setEmpId}
                  placeholder="E-1023" autoCapitalize="characters" editable={!submitting}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AnimatedInput
                  label="User ID" icon="hash" value={userId} onChangeText={setUserId}
                  placeholder="U-7788" autoCapitalize="characters" editable={!submitting}
                />
              </View>
            </View>
            <View style={styles.inputRow}>
              <View style={{ flex: 1 }}>
                <AnimatedInput
                  label="Phone Number" icon="phone" value={phone} onChangeText={setPhone}
                  placeholder="+91 98765 43210" keyboardType="phone-pad" editable={!submitting}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AnimatedInput
                  label="Email (optional)" icon="mail" value={email} onChangeText={setEmail}
                  placeholder="name@company.com" keyboardType="email-address" autoCapitalize="none" editable={!submitting}
                />
              </View>
            </View>
          </SectionCard>

          {/* ── Card 2: Employment Details ── */}
          <SectionCard
            icon="calendar" accentColor="#8B5CF6"
            title="Employment Details" subtitle="Work-related information"
          >
            <AnimatedInput
              label="Date of Joining" icon="calendar" value={dateOfJoining} onChangeText={setDateOfJoining}
              placeholder="YYYY-MM-DD  e.g. 2025-10-01" keyboardType="numeric" editable={!submitting}
            />
            <AnimatedInput
              label="Address" icon="map-pin" value={address} onChangeText={setAddress}
              placeholder="Flat 12B, Lotus Heights, Pune" editable={!submitting} multiline numberOfLines={3}
            />
          </SectionCard>

          {/* ── Card 3: Face Capture ── */}
          <SectionCard
            icon="camera" accentColor="#10B981"
            title="Face Capture" subtitle="Required for attendance recognition"
          >
            {/* Status indicator */}
            <View style={[
              styles.faceStatusBanner,
              registeredOnML ? styles.faceStatusBannerSuccess
              : videoRecorded ? styles.faceStatusBannerInfo
              : styles.faceStatusBannerIdle,
            ]}>
              <View style={[
                styles.faceStatusIcon,
                registeredOnML ? styles.faceStatusIconSuccess
                : videoRecorded ? styles.faceStatusIconInfo
                : styles.faceStatusIconIdle,
              ]}>
                <Icon
                  name={registeredOnML ? 'check-circle' : videoRecorded ? 'upload-cloud' : 'aperture'}
                  type="feather" size={20}
                  color={registeredOnML ? '#10B981' : videoRecorded ? '#0EA5E9' : '#F59E0B'}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[
                  styles.faceStatusTitle,
                  { color: registeredOnML ? '#6EE7B7' : videoRecorded ? '#7DD3FC' : '#FCD34D' }
                ]}>
                  {registeredOnML ? 'Face Registered ✓' : videoRecorded ? 'Captured — Uploading…' : 'Not Captured Yet'}
                </Text>
                <Text style={styles.faceStatusSub}>
                  {registeredOnML
                    ? 'Face data is linked to this employee. Attendance enabled.'
                    : videoRecorded
                    ? 'Face captured. Registering with ML service…'
                    : 'Capture 6 face angles to enable auto-attendance.'}
                </Text>
              </View>
            </View>

            {/* Face angle indicators */}
            <View style={styles.promptRow}>
              {FACE_PROMPTS.map((p, i) => (
                <View key={i} style={[
                  styles.promptChip,
                  registeredOnML && styles.promptChipDone,
                ]}>
                  <Icon name={registeredOnML ? 'check' : 'circle'} type="feather" size={10}
                    color={registeredOnML ? '#10B981' : '#334155'} />
                  <Text style={[styles.promptChipText, registeredOnML && { color: '#6EE7B7' }]}>{p}</Text>
                </View>
              ))}
            </View>

            {/* Capture button */}
            <TouchableOpacity
              style={[styles.captureBtn, submitting && { opacity: 0.5 }, registeredOnML && styles.captureBtnDone]}
              onPress={async () => {
                if (!fullName.trim() || !userId.trim()) {
                  openUModal({ kind: 'info', title: 'Details Required', message: 'Please fill Full Name and User ID before capturing.' });
                  return;
                }
                await saveDraft();
                await AsyncStorage.setItem(RESTORE_FLAG_KEY, '1');
                setVideoRecorded(false);
                setRegisteredOnML(false);
                navigation.navigate('RecordFaceVideo', { userId, fullName, uploadUrl: ML_REGISTER_URL } as any);
              }}
              activeOpacity={0.88}
              disabled={submitting}
            >
              <View style={[styles.captureBtnIcon, registeredOnML && styles.captureBtnIconDone]}>
                <Icon
                  name={registeredOnML ? 'refresh-cw' : 'camera'}
                  type="feather" size={16}
                  color={registeredOnML ? '#10B981' : '#0B1220'}
                />
              </View>
              <Text style={[styles.captureBtnText, registeredOnML && styles.captureBtnTextDone]}>
                {registeredOnML ? 'Re-capture Faces' : 'Capture Faces & Upload'}
              </Text>
              {!registeredOnML && (
                <Icon name="chevron-right" type="feather" size={16} color="#0B1220" style={{ marginLeft: 'auto' }} />
              )}
            </TouchableOpacity>
          </SectionCard>

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* ── Sticky Footer ── */}
        <View style={styles.stickyFooter}>
          <View style={styles.footerProgress}>
            <View style={[styles.footerProgressDot, hasDetails && styles.footerProgressDotActive]} />
            <View style={[styles.footerProgressLine, hasDetails && styles.footerProgressLineFill]} />
            <View style={[styles.footerProgressDot, registeredOnML && styles.footerProgressDotActive]} />
            <View style={[styles.footerProgressLine, registeredOnML && styles.footerProgressLineFill]} />
            <View style={[styles.footerProgressDot, (hasDetails && registeredOnML) && styles.footerProgressDotActive]} />
          </View>

          <TouchableOpacity
            style={[styles.stickySubmit, submitting && styles.stickySubmitDisabled,
              (!hasDetails || !registeredOnML) && styles.stickySubmitMuted]}
            onPress={handleSubmit}
            activeOpacity={0.88}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <ActivityIndicator size="small" color="#0B1220" />
                <Text style={styles.stickySubmitText}>Submitting…</Text>
              </>
            ) : (
              <>
                <Icon name="check-circle" type="feather" size={18} color="#0B1220" />
                <Text style={styles.stickySubmitText}>
                  {ERP_CREATE_EMPLOYEE_URL ? 'Submit Employee' : 'Done'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      <UniversalModal visible={uVisible} {...uCfg} onRequestClose={() => setUVisible(false)} />
    </SafeAreaView>
  );
};

export default AddEmployeeScreen;