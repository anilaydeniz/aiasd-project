// mobile/AuditScreen.js
// serves: REQ-002, REQ-005, REQ-006
// KitchenOps Screen 12: System Accountability / Audit & History — pixel-matched to 12_audit_log.png

import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Dimensions,
} from 'react-native';
import Icon from './Icon';

const screenH = Dimensions.get('screen').height;
const windowH = Dimensions.get('window').height;
const rawDiff = screenH - windowH;
const androidNavInset = Platform.OS === 'android' ? Math.max(rawDiff > 16 ? rawDiff : 48, 48) : 0;

const FILTERS = [
  { key: 'All Events', label: 'All Events', dotColor: null },
  { key: 'Prep Deductions', label: 'Prep Deductions', dotColor: '#2563EB' },
  { key: 'Goods Receiving', label: 'Goods Receiving', dotColor: '#16A34A' },
  { key: 'Waste & Spoilage', label: 'Waste & Spoilage', dotColor: '#DC2626' },
];

export default function AuditScreen({ events, onNavigate }) {
  const [activeFilter, setActiveFilter] = useState('All Events');

  const list = useMemo(() => {
    const src = Array.isArray(events) ? events : [];
    if (activeFilter === 'All Events') return src;
    return src.filter((ev) => ev.category === activeFilter);
  }, [events, activeFilter]);

  const getNodeColor = (category) => {
    if (category === 'Prep Deductions') return '#2563EB';
    if (category === 'Goods Receiving') return '#16A34A';
    return '#DC2626';
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>SYSTEM ACCOUNTABILITY</Text>
          <Text style={styles.title}>Audit & History</Text>
        </View>
        <TouchableOpacity
          style={styles.headerLink}
          onPress={() => onNavigate && onNavigate('dashboard')}
          activeOpacity={0.7}
        >
          <Text style={styles.headerLinkText}>Dashboard</Text>
        </TouchableOpacity>
      </View>

      {/* Filter Chips with Drawn Shape Dots (Zero Unicode Bullets) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {FILTERS.map((f) => {
          const active = activeFilter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={styles.chipTouch}
              onPress={() => setActiveFilter(f.key)}
              activeOpacity={0.8}
            >
              <View style={[styles.chipVisual, active && styles.chipVisualActive]}>
                {f.dotColor ? (
                  <View
                    style={[
                      styles.chipDot,
                      { backgroundColor: f.dotColor },
                      active && styles.chipDotOnDark,
                    ]}
                  />
                ) : null}
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Vertical Timeline List */}
      {list.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No events</Text>
        </View>
      ) : (
        <View style={styles.timelineWrap}>
          {list.map((ev, index) => {
            const isLast = index === list.length - 1;
            const nodeColor = getNodeColor(ev.category);
            const isWarningBadge = ev.badgeType === 'red';

            return (
              <View key={ev.id} style={styles.timelineRow}>
                {/* Left Node & Connector Rail */}
                <View style={styles.railColumn}>
                  <View style={[styles.nodeOuter, { borderColor: nodeColor }]}>
                    <View style={[styles.nodeInner, { backgroundColor: nodeColor }]} />
                  </View>
                  {!isLast && <View style={styles.railLine} />}
                </View>

                {/* Right Event Card (Code pills are strictly non-clickable display Views) */}
                <View style={styles.eventCard}>
                  <View style={styles.cardTopRow}>
                    <Text style={styles.timeActor}>
                      <Text style={styles.timeMono}>{ev.time}</Text>
                      {' · '}
                      {ev.actor}
                    </Text>

                    <View
                      style={[
                        styles.codePill,
                        isWarningBadge ? styles.codePillRed : styles.codePillGreen,
                      ]}
                    >
                      <Icon
                        name={isWarningBadge ? 'triangle' : 'check'}
                        size={isWarningBadge ? 9 : 11}
                        color={isWarningBadge ? '#991B1B' : '#166534'}
                      />
                      <Text
                        style={[
                          styles.codePillText,
                          isWarningBadge ? styles.codePillTextRed : styles.codePillTextGreen,
                        ]}
                      >
                        {ev.code}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.headline}>{ev.headline}</Text>

                  {ev.detail ? (
                    <Text style={[styles.detailText, ev.isNegative && styles.detailNegative]}>
                      {ev.detail}
                    </Text>
                  ) : null}

                  <Text style={styles.noteText}>{ev.note}</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingBottom: 140 + androidNavInset,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    letterSpacing: 0.9,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1A202C',
    letterSpacing: -0.4,
    marginTop: 1,
  },
  headerLink: {
    minHeight: 48,
    justifyContent: 'center',
    paddingLeft: 12,
  },
  headerLinkText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: '#2F3B52',
  },

  // Filter Chips
  chipsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 2,
    paddingRight: 16,
  },
  chipTouch: {
    minHeight: 48,
    justifyContent: 'center',
  },
  chipVisual: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 38,
    paddingHorizontal: 15,
    borderRadius: 999,
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  chipVisualActive: {
    backgroundColor: '#2F3B52',
    borderColor: '#2F3B52',
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipDotOnDark: {
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1A202C',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },

  // Timeline
  timelineWrap: {
    gap: 0,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  railColumn: {
    width: 20,
    alignItems: 'center',
    paddingTop: 14,
  },
  nodeOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  nodeInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
  },
  railLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#CBD5E1',
    marginTop: 2,
    marginBottom: -14,
  },

  // Event Card
  eventCard: {
    flex: 1,
    backgroundColor: 'rgba(243, 246, 250, 0.92)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 14,
    marginBottom: 14,
    gap: 5,
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  timeActor: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 20,
  },
  timeMono: {
    fontWeight: '700',
    color: '#1A202C',
  },
  codePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  codePillGreen: {
    backgroundColor: '#DCFCE7',
  },
  codePillRed: {
    backgroundColor: '#FEE2E2',
  },
  codePillText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  codePillTextGreen: {
    color: '#166534',
  },
  codePillTextRed: {
    color: '#991B1B',
  },
  headline: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1A202C',
    lineHeight: 20,
    marginTop: 2,
  },
  detailText: {
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 19,
  },
  detailNegative: {
    color: '#991B1B',
    fontWeight: '700',
    backgroundColor: '#F8FAFC',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  noteText: {
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 19,
  },

  // Empty State
  emptyCard: {
    backgroundColor: 'rgba(243, 246, 250, 0.90)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    padding: 28,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
  },
});
