import { StyleSheet, Dimensions } from 'react-native';

const { width: W } = Dimensions.get('window');

export const styles = StyleSheet.create({

  // ─── Screen ───────────────────────────────────────────────────────────────
  screen: {
    flex: 1,
    backgroundColor: '#060C16',
  },
  pad: {
    paddingTop: 60,   // room for MenuButton
    paddingHorizontal: 16,
    paddingBottom: 28,
  },

  // ─── Header ───────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    marginTop: 4,
  },
  headerTextBlock: {
    flex: 1,
  },
  headerEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1D4ED8',
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: '#F1F5F9',
    letterSpacing: -0.8,
    lineHeight: 34,
  },
  headerBadge: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(14,165,233,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(14,165,233,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ─── Step Indicator ───────────────────────────────────────────────────────
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stepBubble: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNum: {
    fontSize: 12,
    fontWeight: '900',
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 6,
    letterSpacing: 0.2,
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#1E2D45',
    marginHorizontal: 6,
  },
  stepLineDone: {
    backgroundColor: '#10B981',
  },

  // ─── Section Card ─────────────────────────────────────────────────────────
  card: {
    backgroundColor: '#0D1526',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1A2640',
    marginBottom: 14,
    // Subtle inner glow on top edge
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: -1 },
    shadowOpacity: 0.06,
    shadowRadius: 0,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  cardIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#E2E8F0',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
    marginTop: 1,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#1A2640',
    marginBottom: 14,
  },

  // ─── Animated Input ───────────────────────────────────────────────────────
  inputGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 6,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#080F1C',
    borderWidth: 1.5,
    borderRadius: 14,
    paddingRight: 12,
    minHeight: 48,
  },
  inputIconBox: {
    width: 44,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderRightColor: '#1A2640',
    marginRight: 4,
  },
  inputIconBoxFocused: {
    borderRightColor: 'rgba(14,165,233,0.3)',
    backgroundColor: 'rgba(14,165,233,0.05)',
    borderTopLeftRadius: 13,
    borderBottomLeftRadius: 13,
  },
  input: {
    flex: 1,
    color: '#E2E8F0',
    fontWeight: '700',
    fontSize: 14,
    paddingVertical: 12,
    paddingLeft: 4,
  },
  inputMultiline: {
    minHeight: 80,
    paddingTop: 12,
  },
  inputDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#0EA5E9',
  },
  inputRow: {
    flexDirection: 'row',
    gap: 10,
  },

  // ─── Face Capture Section ─────────────────────────────────────────────────
  faceStatusBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginBottom: 14,
  },
  faceStatusBannerIdle: {
    backgroundColor: 'rgba(245,158,11,0.07)',
    borderColor: 'rgba(245,158,11,0.2)',
  },
  faceStatusBannerInfo: {
    backgroundColor: 'rgba(14,165,233,0.07)',
    borderColor: 'rgba(14,165,233,0.2)',
  },
  faceStatusBannerSuccess: {
    backgroundColor: 'rgba(16,185,129,0.07)',
    borderColor: 'rgba(16,185,129,0.25)',
  },
  faceStatusIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faceStatusIconIdle: {
    backgroundColor: 'rgba(245,158,11,0.12)',
    borderColor: 'rgba(245,158,11,0.25)',
  },
  faceStatusIconInfo: {
    backgroundColor: 'rgba(14,165,233,0.12)',
    borderColor: 'rgba(14,165,233,0.25)',
  },
  faceStatusIconSuccess: {
    backgroundColor: 'rgba(16,185,129,0.12)',
    borderColor: 'rgba(16,185,129,0.25)',
  },
  faceStatusTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: -0.1,
  },
  faceStatusSub: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
    marginTop: 3,
    lineHeight: 17,
  },

  // Face angle prompt chips
  promptRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0A1220',
    borderWidth: 1,
    borderColor: '#1E2D45',
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  promptChipDone: {
    backgroundColor: 'rgba(16,185,129,0.08)',
    borderColor: 'rgba(16,185,129,0.3)',
  },
  promptChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.2,
  },

  // Capture button
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0EA5E9',
    borderRadius: 16,
    height: 52,
    paddingHorizontal: 16,
    gap: 10,
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  captureBtnDone: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: 'rgba(16,185,129,0.4)',
    shadowOpacity: 0,
    elevation: 0,
  },
  captureBtnIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnIconDone: {
    backgroundColor: 'rgba(16,185,129,0.12)',
  },
  captureBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0B1220',
    letterSpacing: 0.1,
  },
  captureBtnTextDone: {
    color: '#6EE7B7',
  },

  // ─── Sticky Footer ────────────────────────────────────────────────────────
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 28,
    backgroundColor: 'rgba(6,12,22,0.97)',
    borderTopWidth: 1,
    borderTopColor: '#1A2640',
  },
  footerProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  footerProgressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1E2D45',
    borderWidth: 1,
    borderColor: '#1E2D45',
  },
  footerProgressDotActive: {
    backgroundColor: '#0EA5E9',
    borderColor: '#0EA5E9',
  },
  footerProgressLine: {
    flex: 1,
    height: 2,
    backgroundColor: '#1E2D45',
    marginHorizontal: 4,
    borderRadius: 1,
  },
  footerProgressLineFill: {
    backgroundColor: '#0EA5E9',
  },
  stickySubmit: {
    backgroundColor: '#0EA5E9',
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    shadowColor: '#0EA5E9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 10,
  },
  stickySubmitMuted: {
    backgroundColor: '#0C2035',
    shadowOpacity: 0,
    elevation: 0,
  },
  stickySubmitDisabled: {
    opacity: 0.7,
  },
  stickySubmitText: {
    color: '#0B1220',
    fontWeight: '900',
    fontSize: 16,
    letterSpacing: 0.2,
  },

  // ─── Legacy / unused ─────────────────────────────────────────────────────
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  backBtn: { width: 36, height: 36, borderRadius: 999, borderWidth: 1, borderColor: '#1E293B', backgroundColor: '#111827', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: '#F8FAFC' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#E5E7EB', marginBottom: 10 },
  inputHalf: { flex: 1 },
  submitBtnDisabled: { opacity: 0.8 },
  stepper: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stepChip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1 },
  stepChipActive: { backgroundColor: 'rgba(14,165,233,0.18)', borderColor: 'rgba(14,165,233,0.45)' },
  stepChipIdle: { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: '#1F2937' },
  stepChipText: { color: '#E5E7EB', fontWeight: '800', fontSize: 12 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 },
  addPhotoBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#0F172A', borderWidth: 1, borderColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12 },
  addPhotoText: { color: '#E5E7EB', fontWeight: '800', letterSpacing: 0.3, fontSize: 12 },
  faceStatus: { borderWidth: 1, borderColor: '#1F2937', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 14, padding: 12, marginBottom: 12 },
  faceStatusLeft: { flexDirection: 'row', alignItems: 'flex-start' },
});