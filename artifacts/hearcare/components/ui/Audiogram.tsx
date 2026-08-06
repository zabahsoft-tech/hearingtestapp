/**
 * Audiogram – standard clinical audiogram chart rendered in SVG.
 *
 * Convention (ISO 8253-1):
 *   Right ear → red  × symbol, dashed connecting line
 *   Left  ear → blue ○ symbol, solid  connecting line
 *
 * X-axis: frequency in Hz on a log₁₀ scale (250 → 8000 Hz)
 * Y-axis: hearing level in dB HL, −10 (top/best) → 100 (bottom/worst)
 *
 * Normal hearing zone (≤ 25 dB HL) is shaded green at the top.
 */
import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Rect,
  Stop,
  LinearGradient as SvgGradient,
  Text as SvgText,
  G,
} from 'react-native-svg';
import { useColors } from '@/hooks/useColors';
import { TEST_FREQUENCIES } from '@/types/models';
import type { FrequencyResult } from '@/types/models';

// ── Constants ────────────────────────────────────────────────────────────────
const FREQS = TEST_FREQUENCIES; // [250, 500, 1000, 2000, 4000, 8000]
const DB_MIN = -10;
const DB_MAX = 100;
const DB_RANGE = DB_MAX - DB_MIN;
const NORMAL_DB = 25; // threshold for "normal" zone

const DB_GRID = [0, 20, 40, 60, 80, 100];
const CHART_HEIGHT = 268;
const MARGIN = { top: 20, right: 20, bottom: 44, left: 50 };

// ── Coordinate helpers ───────────────────────────────────────────────────────
const logMin = Math.log10(FREQS[0]);
const logRange = Math.log10(FREQS[FREQS.length - 1]) - logMin;

function xForFreq(freq: number, plotW: number) {
  return MARGIN.left + ((Math.log10(freq) - logMin) / logRange) * plotW;
}

function yForDb(db: number, plotH: number) {
  return MARGIN.top + ((db - DB_MIN) / DB_RANGE) * plotH;
}

function freqLabel(f: number): string {
  return f >= 1000 ? `${f / 1000}k` : String(f);
}

/** Resolve effective threshold dB from a FrequencyResult (with fallback). */
function effectiveDb(r: FrequencyResult): number {
  if (r.thresholdDb !== undefined) return r.thresholdDb;
  return r.responded ? 15 : 65;
}

// ── Severity color helper ─────────────────────────────────────────────────────
function severityColor(db: number): string {
  if (db <= 25) return '#10B981'; // normal
  if (db <= 40) return '#F59E0B'; // mild
  if (db <= 55) return '#F97316'; // moderate
  if (db <= 70) return '#EF4444'; // moderately severe
  return '#991B1B';               // severe / profound
}

// ── ThresholdBarChart ─────────────────────────────────────────────────────────
/**
 * Grouped bar chart — two bars per frequency (Left = navy, Right = red),
 * each bar coloured by WHO severity grade.
 * Shorter bar = lower threshold = better hearing.
 */
export function ThresholdBarChart({ results }: { results: FrequencyResult[] }) {
  const c = useColors();
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.min(screenWidth - 40, 480);

  const CHART_H = 220;
  const M = { top: 20, right: 16, bottom: 44, left: 48 };
  const plotW = chartWidth - M.left - M.right;
  const plotH = CHART_H - M.top - M.bottom;
  const DB_MAX = 100;
  const NORMAL_DB = 25;

  const DB_TICKS = [0, 25, 50, 75, 100];

  const groupW = plotW / FREQS.length;
  const barW = Math.max(groupW * 0.28, 8);
  const barGap = groupW * 0.05;
  const rx = 4;

  // y=0 at top of plot area, bars grow downward from bottom
  // barTop = plotH - barHeight, barHeight = (db/DB_MAX)*plotH
  function barY(db: number) {
    const h = (Math.min(db, DB_MAX) / DB_MAX) * plotH;
    return M.top + (plotH - h);
  }
  function barH(db: number) {
    return (Math.min(db, DB_MAX) / DB_MAX) * plotH;
  }

  // Normal threshold line Y
  const normalLineY = M.top + plotH - (NORMAL_DB / DB_MAX) * plotH;

  return (
    <View>
      <Svg width={chartWidth} height={CHART_H}>
        <Defs>
          <SvgGradient id="barGradLeft" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1A3F6F" stopOpacity="0.9" />
            <Stop offset="1" stopColor="#1A3F6F" stopOpacity="0.6" />
          </SvgGradient>
          <SvgGradient id="barGradRight" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#DC2626" stopOpacity="0.9" />
            <Stop offset="1" stopColor="#DC2626" stopOpacity="0.6" />
          </SvgGradient>
        </Defs>

        {/* Horizontal grid lines */}
        {DB_TICKS.map((db) => {
          const y = M.top + plotH - (db / DB_MAX) * plotH;
          return (
            <G key={`tick-${db}`}>
              <Line
                x1={M.left} y1={y}
                x2={M.left + plotW} y2={y}
                stroke={c.border}
                strokeWidth={db === 0 ? 1.2 : 0.6}
                strokeDasharray={db === 0 ? undefined : '3 3'}
              />
              <SvgText
                x={M.left - 6} y={y + 4}
                fontSize={10} fill={c.mutedForeground} textAnchor="end"
              >
                {db}
              </SvgText>
            </G>
          );
        })}

        {/* Normal threshold line (25 dB) */}
        <Line
          x1={M.left} y1={normalLineY}
          x2={M.left + plotW} y2={normalLineY}
          stroke="#10B981" strokeWidth={1.5}
          strokeDasharray="6 3"
        />
        <SvgText
          x={M.left + plotW - 2} y={normalLineY - 4}
          fontSize={9} fill="#10B981" textAnchor="end" fontStyle="italic"
        >
          Normal ≤25 dB
        </SvgText>

        {/* Bars + frequency labels */}
        {FREQS.map((freq, fi) => {
          const groupCenter = M.left + groupW * fi + groupW / 2;
          const lx = groupCenter - barGap / 2 - barW;
          const rx_ = groupCenter + barGap / 2;

          const lResult = results.find((r) => r.ear === 'left' && r.frequency === freq);
          const rResult = results.find((r) => r.ear === 'right' && r.frequency === freq);
          const lDb = lResult !== undefined ? effectiveDb(lResult) : 0;
          const rDb = rResult !== undefined ? effectiveDb(rResult) : 0;
          const lH = barH(lDb);
          const rH = barH(rDb);

          return (
            <G key={`bar-${freq}`}>
              {/* Left ear bar */}
              {lResult !== undefined && (
                <G>
                  <Rect
                    x={lx} y={barY(lDb)}
                    width={barW} height={lH}
                    fill={severityColor(lDb)}
                    rx={rx} ry={rx}
                    opacity={0.9}
                  />
                  {/* dB label above bar */}
                  {lH > 18 && (
                    <SvgText
                      x={lx + barW / 2} y={barY(lDb) + 12}
                      fontSize={9} fill="#fff" textAnchor="middle"
                      fontWeight="bold"
                    >
                      {lDb}
                    </SvgText>
                  )}
                </G>
              )}

              {/* Right ear bar */}
              {rResult !== undefined && (
                <G>
                  <Rect
                    x={rx_} y={barY(rDb)}
                    width={barW} height={rH}
                    fill={severityColor(rDb)}
                    rx={rx} ry={rx}
                    opacity={0.9}
                  />
                  {rH > 18 && (
                    <SvgText
                      x={rx_ + barW / 2} y={barY(rDb) + 12}
                      fontSize={9} fill="#fff" textAnchor="middle"
                      fontWeight="bold"
                    >
                      {rDb}
                    </SvgText>
                  )}
                </G>
              )}

              {/* L / R micro-labels */}
              <SvgText
                x={lx + barW / 2} y={M.top + plotH + 12}
                fontSize={8} fill="#1A3F6F" textAnchor="middle"
              >L</SvgText>
              <SvgText
                x={rx_ + barW / 2} y={M.top + plotH + 12}
                fontSize={8} fill="#DC2626" textAnchor="middle"
              >R</SvgText>

              {/* Frequency label */}
              <SvgText
                x={groupCenter} y={CHART_H - 6}
                fontSize={10} fill={c.mutedForeground} textAnchor="middle"
              >
                {freq >= 1000 ? `${freq / 1000}k` : freq}
              </SvgText>
            </G>
          );
        })}

        {/* Y-axis label */}
        <SvgText
          x={0} y={0}
          fontSize={10} fill={c.mutedForeground} textAnchor="middle"
          transform={`rotate(-90) translate(-${M.top + plotH / 2}, 12)`}
        >
          dB HL
        </SvgText>

        {/* X-axis label */}
        <SvgText
          x={M.left + plotW / 2} y={CHART_H - 24}
          fontSize={10} fill={c.mutedForeground} textAnchor="middle"
        >
          Frequency (Hz)
        </SvgText>

        {/* Axis border */}
        <Rect
          x={M.left} y={M.top}
          width={plotW} height={plotH}
          fill="none" stroke={c.border} strokeWidth={1}
        />
      </Svg>

      {/* Legend */}
      <View style={styles.barLegend}>
        <View style={styles.legendItem}>
          <View style={[styles.barSwatch, { backgroundColor: '#1A3F6F' }]} />
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Left ear</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.barSwatch, { backgroundColor: '#DC2626' }]} />
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Right ear</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.barSwatch, { backgroundColor: '#10B981' }]} />
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Normal</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.barSwatch, { backgroundColor: '#F59E0B' }]} />
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Mild</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.barSwatch, { backgroundColor: '#EF4444' }]} />
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Moderate+</Text>
        </View>
      </View>
    </View>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

/** Standard audiogram 'X' symbol for the right ear */
function XMark({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  const arm = 6;
  return (
    <G>
      <Line x1={cx - arm} y1={cy - arm} x2={cx + arm} y2={cy + arm} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={cx + arm} y1={cy - arm} x2={cx - arm} y2={cy + arm} stroke={color} strokeWidth={2.5} strokeLinecap="round" />
    </G>
  );
}

/** Standard audiogram 'O' symbol for the left ear */
function OMark({ cx, cy, color, bg }: { cx: number; cy: number; color: string; bg: string }) {
  return <Circle cx={cx} cy={cy} r={6} stroke={color} strokeWidth={2.5} fill={bg} />;
}

// ── Main component ────────────────────────────────────────────────────────────

interface AudiogramProps {
  results: FrequencyResult[];
}

export function Audiogram({ results }: AudiogramProps) {
  const c = useColors();
  const { width: screenWidth } = useWindowDimensions();
  const chartWidth = Math.min(screenWidth - 40, 480);

  const plotW = chartWidth - MARGIN.left - MARGIN.right;
  const plotH = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;

  const leftResults = results.filter((r) => r.ear === 'left');
  const rightResults = results.filter((r) => r.ear === 'right');

  // Build SVG path for connecting line (one ear)
  function buildLinePath(earResults: FrequencyResult[]): string {
    const sorted = [...earResults].sort((a, b) => a.frequency - b.frequency);
    return sorted
      .map((r, i) => {
        const x = xForFreq(r.frequency, plotW);
        const y = yForDb(effectiveDb(r), plotH);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }

  const leftPath = buildLinePath(leftResults);
  const rightPath = buildLinePath(rightResults);

  // Normal zone
  const normalTop = yForDb(DB_MIN, plotH);
  const normalBot = yForDb(NORMAL_DB, plotH);
  const normalHeight = normalBot - normalTop;

  return (
    <View>
      {/* Chart */}
      <Svg width={chartWidth} height={CHART_HEIGHT}>
        <Defs>
          <SvgGradient id="normalZone" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#10B981" stopOpacity="0.18" />
            <Stop offset="1" stopColor="#10B981" stopOpacity="0.06" />
          </SvgGradient>
        </Defs>

        {/* Normal hearing zone */}
        <Rect
          x={MARGIN.left}
          y={normalTop}
          width={plotW}
          height={normalHeight}
          fill="url(#normalZone)"
        />

        {/* "Normal" zone label */}
        <SvgText
          x={MARGIN.left + plotW - 4}
          y={normalBot - 4}
          fontSize={9}
          fill="#10B981"
          textAnchor="end"
          fontStyle="italic"
        >
          Normal ≤25 dB
        </SvgText>

        {/* Horizontal grid lines */}
        {DB_GRID.map((db) => {
          const y = yForDb(db, plotH);
          return (
            <G key={`hgrid-${db}`}>
              <Line
                x1={MARGIN.left}
                y1={y}
                x2={MARGIN.left + plotW}
                y2={y}
                stroke={c.border}
                strokeWidth={db === 0 ? 1.5 : 0.8}
                strokeDasharray={db === 0 ? undefined : '3 3'}
              />
              <SvgText
                x={MARGIN.left - 6}
                y={y + 4}
                fontSize={10}
                fill={c.mutedForeground}
                textAnchor="end"
              >
                {db}
              </SvgText>
            </G>
          );
        })}

        {/* DB_MIN label */}
        <SvgText
          x={MARGIN.left - 6}
          y={yForDb(DB_MIN, plotH) + 4}
          fontSize={10}
          fill={c.mutedForeground}
          textAnchor="end"
        >
          {DB_MIN}
        </SvgText>

        {/* Vertical grid lines + frequency labels */}
        {FREQS.map((freq) => {
          const x = xForFreq(freq, plotW);
          return (
            <G key={`vgrid-${freq}`}>
              <Line
                x1={x}
                y1={MARGIN.top}
                x2={x}
                y2={MARGIN.top + plotH}
                stroke={c.border}
                strokeWidth={0.8}
                strokeDasharray="3 3"
              />
              <SvgText
                x={x}
                y={MARGIN.top + plotH + 16}
                fontSize={10}
                fill={c.mutedForeground}
                textAnchor="middle"
              >
                {freqLabel(freq)}
              </SvgText>
            </G>
          );
        })}

        {/* Axis border */}
        <Rect
          x={MARGIN.left}
          y={MARGIN.top}
          width={plotW}
          height={plotH}
          fill="none"
          stroke={c.border}
          strokeWidth={1}
        />

        {/* X-axis label */}
        <SvgText
          x={MARGIN.left + plotW / 2}
          y={CHART_HEIGHT - 4}
          fontSize={10}
          fill={c.mutedForeground}
          textAnchor="middle"
        >
          Frequency (Hz)
        </SvgText>

        {/* Y-axis label (rotated) */}
        <SvgText
          x={0}
          y={0}
          fontSize={10}
          fill={c.mutedForeground}
          textAnchor="middle"
          transform={`rotate(-90) translate(-${MARGIN.top + plotH / 2}, 12)`}
        >
          dB HL
        </SvgText>

        {/* Left ear connecting line (solid blue) */}
        {leftResults.length > 1 && (
          <Path d={leftPath} stroke="#1A3F6F" strokeWidth={2} fill="none" />
        )}

        {/* Right ear connecting line (dashed red) */}
        {rightResults.length > 1 && (
          <Path d={rightPath} stroke="#DC2626" strokeWidth={2} fill="none" strokeDasharray="5 3" />
        )}

        {/* Left ear symbols – blue O */}
        {leftResults.map((r, i) => {
          const x = xForFreq(r.frequency, plotW);
          const y = yForDb(effectiveDb(r), plotH);
          return (
            <OMark key={`L-${r.frequency}-${i}`} cx={x} cy={y} color="#1A3F6F" bg={c.card} />
          );
        })}

        {/* Right ear symbols – red X */}
        {rightResults.map((r, i) => {
          const x = xForFreq(r.frequency, plotW);
          const y = yForDb(effectiveDb(r), plotH);
          return <XMark key={`R-${r.frequency}-${i}`} cx={x} cy={y} color="#DC2626" />;
        })}
      </Svg>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          {/* Blue O for left */}
          <View style={[styles.legendO, { borderColor: '#1A3F6F' }]} />
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Left ear</Text>
        </View>
        <View style={styles.legendItem}>
          {/* Red X for right */}
          <Text style={[styles.legendX, { color: '#DC2626' }]}>✕</Text>
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Right ear</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendNormal} />
          <Text style={[styles.legendLabel, { color: c.foreground }]}>Normal zone</Text>
        </View>
      </View>
    </View>
  );
}

// ── Per-frequency dB table ────────────────────────────────────────────────────

interface AudiogramTableProps {
  results: FrequencyResult[];
}

export function AudiogramTable({ results }: AudiogramTableProps) {
  const c = useColors();

  return (
    <View style={[styles.table, { borderColor: c.border }]}>
      {/* Header */}
      <View style={[styles.tableRow, styles.tableHeader, { backgroundColor: c.muted }]}>
        <Text style={[styles.tableCell, styles.tableCellHdr, { color: c.mutedForeground, flex: 1.2 }]}>Hz</Text>
        <Text style={[styles.tableCell, styles.tableCellHdr, { color: '#1A3F6F' }]}>Left (dB)</Text>
        <Text style={[styles.tableCell, styles.tableCellHdr, { color: '#DC2626' }]}>Right (dB)</Text>
        <Text style={[styles.tableCell, styles.tableCellHdr, { color: c.mutedForeground }]}>Rating</Text>
      </View>

      {FREQS.map((freq, i) => {
        const left = results.find((r) => r.ear === 'left' && r.frequency === freq);
        const right = results.find((r) => r.ear === 'right' && r.frequency === freq);
        const lDb = left !== undefined ? effectiveDb(left) : null;
        const rDb = right !== undefined ? effectiveDb(right) : null;
        const worstDb = Math.max(lDb ?? 0, rDb ?? 0);
        const ratingColor =
          worstDb <= 25 ? '#10B981' : worstDb <= 40 ? '#F59E0B' : '#EF4444';
        const ratingLabel =
          worstDb <= 25 ? 'Normal' : worstDb <= 40 ? 'Mild' : worstDb <= 70 ? 'Moderate' : 'Severe';

        return (
          <View
            key={freq}
            style={[
              styles.tableRow,
              { backgroundColor: i % 2 === 0 ? c.background : c.muted },
            ]}
          >
            <Text style={[styles.tableCell, { color: c.mutedForeground, flex: 1.2, fontFamily: 'Inter_600SemiBold' }]}>
              {freq >= 1000 ? `${freq / 1000}k` : freq}
            </Text>
            <Text style={[styles.tableCell, { color: lDb !== null && lDb > 25 ? '#EF4444' : '#1A3F6F', fontFamily: 'Inter_600SemiBold' }]}>
              {lDb !== null ? `${lDb} dB` : '—'}
            </Text>
            <Text style={[styles.tableCell, { color: rDb !== null && rDb > 25 ? '#EF4444' : '#DC2626', fontFamily: 'Inter_600SemiBold' }]}>
              {rDb !== null ? `${rDb} dB` : '—'}
            </Text>
            <Text style={[styles.tableCell, { color: ratingColor, fontFamily: 'Inter_600SemiBold' }]}>
              {lDb !== null || rDb !== null ? ratingLabel : '—'}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 8,
    marginBottom: 4,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendO: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: 'transparent',
  },
  legendX: { fontSize: 14, fontFamily: 'Inter_700Bold' },
  legendNormal: { width: 12, height: 12, borderRadius: 2, backgroundColor: '#10B981', opacity: 0.5 },
  legendLabel: { fontFamily: 'Inter_400Regular', fontSize: 12 },
  barLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginTop: 6,
    marginBottom: 4,
  },
  barSwatch: { width: 10, height: 10, borderRadius: 3 },
  table: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 8,
  },
  tableRow: { flexDirection: 'row', alignItems: 'center' },
  tableHeader: {},
  tableCell: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
  tableCellHdr: { fontFamily: 'Inter_700Bold', fontSize: 12 },
});
