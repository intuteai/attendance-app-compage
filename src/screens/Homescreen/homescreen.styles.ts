import { StyleSheet, Dimensions } from 'react-native';

const { width: W } = Dimensions.get('window');
const OVAL_W = W * 0.60;
const OVAL_H = OVAL_W * 1.38;

export const styles = StyleSheet.create({

  // ── Loading / permission ───────────────────────────────────────────────
  container: {
    flex: 1,
    backgroundColor: '#050A0E',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 32,
    letterSpacing: -0.5,
  },
  permCard: {
    width: '88%',
    backgroundColor: '#0D1117',
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.22)',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F9FAFB',
    marginBottom: 6,
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
  },

  // ── Vignette ──────────────────────────────────────────────────────────
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },

  // ── Top bar ───────────────────────────────────────────────────────────
  topBar: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingHorizontal: 20,
    paddingBottom: 16,
    zIndex: 10,
  },

  
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },

  // Live chip
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: 5,
  },
  liveChipActive: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderColor: 'rgba(34,197,94,0.35)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4B5563',
  },
  liveDotActive: {
    backgroundColor: '#22C55E',
  },
  liveChipText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#E5E7EB',
    letterSpacing: 1,
  },

  // Mode badge
  modeBadge: {
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderWidth: 1,
  },
  modeBadgePunchIn: {
    backgroundColor: 'rgba(34,197,94,0.10)',
    borderColor: 'rgba(34,197,94,0.28)',
  },
  modeBadgePunchOut: {
    backgroundColor: 'rgba(239,68,68,0.10)',
    borderColor: 'rgba(239,68,68,0.28)',
  },
  modeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  modeBadgeTextIn:  { color: '#4ade80' },
  modeBadgeTextOut: { color: '#f87171' },

  // ── Oval zone ─────────────────────────────────────────────────────────
  ovalZone: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'column',
    gap: 14,
  },

  ovalFrame: {
    width: OVAL_W,
    height: OVAL_H,
    borderRadius: OVAL_W / 2,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 22,
    elevation: 16,
    overflow: 'hidden',
  },

  // Horizontal scan sweep line inside oval
  scanLine: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: 1.5,
    backgroundColor: 'rgba(34,197,94,0.55)',
    borderRadius: 1,
  },

  // Corner ticks
  cornerTL: { position: 'absolute', top: -1, left: -1,   width: 20, height: 20, borderTopWidth: 2.5, borderLeftWidth: 2.5,   borderTopLeftRadius: 6 },
  cornerTR: { position: 'absolute', top: -1, right: -1,  width: 20, height: 20, borderTopWidth: 2.5, borderRightWidth: 2.5,  borderTopRightRadius: 6 },
  cornerBL: { position: 'absolute', bottom: -1, left: -1, width: 20, height: 20, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderBottomLeftRadius: 6 },
  cornerBR: { position: 'absolute', bottom: -1, right: -1, width: 20, height: 20, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderBottomRightRadius: 6 },

  // Outer spinning arc
  scanArc: {
    position: 'absolute',
    width: OVAL_W + 16,
    height: OVAL_H + 16,
    borderRadius: (OVAL_W + 16) / 2,
    borderWidth: 2,
    borderColor: 'transparent',
  },

  // Status pill
  ovalLabel: {
    marginTop: OVAL_H / 2 + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  ovalLabelText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },

  // Name badge
  nameBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34,197,94,0.13)',
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.32)',
    gap: 7,
  },
  checkIcon: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#22C55E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4ade80',
    letterSpacing: 0.2,
  },

  // ── Bottom sheet ──────────────────────────────────────────────────────
  bottomSheet: {
    position: 'absolute',
    left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(7,11,18,0.97)',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 36,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -12 },
    shadowOpacity: 0.7,
    shadowRadius: 30,
    elevation: 24,
  },
  sheetPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.13)',
    alignSelf: 'center',
    marginBottom: 16,
  },
  sheetTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F9FAFB',
    letterSpacing: -0.5,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 3,
    fontWeight: '500',
  },
  captureCount: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    minWidth: 52,
  },
  captureCountNum: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F9FAFB',
    textAlign: 'center',
  },
  captureCountLabel: {
    fontSize: 9,
    color: '#6B7280',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: 14,
  },

  // Mode card
  modeCard: {
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  modeCardIn: {
    backgroundColor: 'rgba(34,197,94,0.05)',
    borderColor: 'rgba(34,197,94,0.15)',
  },
  modeCardOut: {
    backgroundColor: 'rgba(239,68,68,0.05)',
    borderColor: 'rgba(239,68,68,0.15)',
  },
  modeCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  modeIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeIconWrapIn: {
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.2)',
  },
  modeIconWrapOut: {
    backgroundColor: 'rgba(239,68,68,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.2)',
  },
  modeCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#F9FAFB',
  },
  modeCardSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: '#9CA3AF',
    fontWeight: '500',
  },

  // Auto-scan bar
  autoScanBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 999,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderWidth: 1,
    gap: 8,
  },
  autoScanText: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.1,
    flex: 1,
  },

  // Legacy stubs
  controlOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'transparent', justifyContent: 'space-between' },
  menuButton: { position: 'absolute', top: 18, left: 16, width: 44, height: 44, borderRadius: 14, backgroundColor: 'rgba(17,24,39,0.55)', alignItems: 'center', justifyContent: 'center', zIndex: 50, elevation: 50 },
  ovalGlow: {},
});