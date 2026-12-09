import { useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { cityCode, claimNumber, colorwayIndex, dashedClaimNumber } from './tripTag';

/**
 * Vertical vintage luggage-tag trip card. Needs the fonts from FontGate
 * (Oswald, Archivo, Old Standard TT) to be loaded to look right.
 */

type TagColorway = { paper: string; band: string; bandInk: string; ink: string; stamp: string };

// Four distinct colorways; a trip's colorway is picked from its id by colorwayIndex.
const COLORWAYS: readonly TagColorway[] = [
  { paper: '#f4a07f', band: '#e8456a', bandInk: '#fbc3a6', ink: '#d9325a', stamp: '#1f1b16' },
  { paper: '#e99bcb', band: '#6656a6', bandInk: '#f0b0d6', ink: '#56489a', stamp: '#c8402a' },
  { paper: '#a6d6c4', band: '#1e6a66', bandInk: '#bfe6d6', ink: '#1e6a66', stamp: '#c8402a' },
  { paper: '#f2d27a', band: '#2f4d9a', bandInk: '#f4d98c', ink: '#2f4d9a', stamp: '#c8402a' },
];

function colorwayFor(tripId: string): TagColorway {
  const colorway = COLORWAYS[colorwayIndex(tripId, COLORWAYS.length)];
  if (!colorway) throw new Error('TripTagCard: colorwayIndex returned an out-of-range index');
  return colorway;
}

type Props = {
  tripId: string;
  tripName: string;
  destination: string;
  style?: StyleProp<ViewStyle>;
};

const HEIGHT = 340;
const NOTCH = 22;
const BG = '#ece6dc';

export function TripTagCard({ tripId, tripName, destination, style }: Props) {
  const colorway = colorwayFor(tripId);
  const code = useMemo(() => cityCode(destination), [destination]);
  const num = useMemo(() => claimNumber(tripId), [tripId]);
  const dash = useMemo(() => dashedClaimNumber(tripId), [tripId]);
  const [width, setWidth] = useState(0);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <View
      style={[styles.shadow, style]}
      onLayout={onLayout}
      accessible
      accessibilityLabel={`Trip for ${tripName.trim() || 'Untitled trip'} to ${destination.trim() || 'unknown destination'}`}
    >
      {width > 0 && (
        <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
          <Polygon
            points={`${NOTCH},0 ${width - NOTCH},0 ${width},${NOTCH} ${width},${HEIGHT} 0,${HEIGHT} 0,${NOTCH}`}
            fill={colorway.paper}
          />
        </Svg>
      )}

      <View style={styles.holeRow}>
        <View style={styles.grommet}>
          <View style={styles.hole} />
        </View>
        <Text style={[styles.rev, { color: colorway.ink }]}>REV. 12/26</Text>
      </View>

      <View style={[styles.band, { backgroundColor: colorway.band }]}>
        <Text style={[styles.code, { color: colorway.bandInk }]}>{code}</Text>
        <Text numberOfLines={2} style={[styles.dest, { color: colorway.bandInk }]}>
          {destination.toUpperCase()}
        </Text>
      </View>

      <Text style={[styles.dash, { color: colorway.stamp }]}>{dash}</Text>

      <View style={styles.spacer} />

      <View style={[styles.perf, { borderColor: colorway.ink }]} />

      <View style={styles.stub}>
        <View style={styles.claimRow}>
          <Text style={[styles.claim, { color: colorway.ink }]}>{'CLAIM\nCHECK'}</Text>
          <Text style={[styles.num, { color: colorway.stamp }]}>{num}</Text>
        </View>
        <View style={[styles.toRow, { borderTopColor: colorway.ink }]}>
          <Text style={[styles.toLabel, { color: colorway.ink }]}>To:</Text>
          <Text numberOfLines={2} style={[styles.name, { color: colorway.ink }]}>
            {tripName.toUpperCase()}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    height: HEIGHT,
    shadowColor: '#1f1b16',
    shadowOpacity: 0.12,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  holeRow: { height: 44, alignItems: 'center', justifyContent: 'center' },
  grommet: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#f7f2ea',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hole: { width: 12, height: 12, borderRadius: 6, backgroundColor: BG },
  rev: { position: 'absolute', right: 12, top: 14, fontFamily: 'Archivo_700Bold', fontSize: 8, letterSpacing: 0.6 },
  band: { marginTop: 4, paddingHorizontal: 10, paddingTop: 12, paddingBottom: 9, alignItems: 'center' },
  // Oswald's glyphs sit high in the line box; a lineHeight near fontSize clips the tops.
  code: { fontFamily: 'Oswald_600SemiBold', fontSize: 64, lineHeight: 80, letterSpacing: 1.2 },
  dest: { fontFamily: 'Archivo_700Bold', fontSize: 9, letterSpacing: 0.9, textAlign: 'center' },
  dash: {
    paddingTop: 10,
    paddingHorizontal: 12,
    fontFamily: 'OldStandardTT_400Regular',
    fontSize: 22,
    textAlign: 'right',
  },
  spacer: { flex: 1 },
  perf: { marginHorizontal: 8, borderTopWidth: 2, borderStyle: 'dashed', height: 0 },
  stub: { paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12, gap: 8 },
  claimRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  claim: { fontFamily: 'Archivo_800ExtraBold', fontSize: 8, lineHeight: 9, letterSpacing: 0.5 },
  num: { fontFamily: 'OldStandardTT_400Regular', fontSize: 24, lineHeight: 26 },
  toRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, borderTopWidth: 1, paddingTop: 6 },
  toLabel: { fontFamily: 'Archivo_700Bold', fontSize: 10 },
  // minHeight reserves two lines so the stub is the same height for one- and two-line names,
  // which keeps the perforation at the same position on every card.
  name: { flex: 1, minHeight: 36, fontFamily: 'Oswald_500Medium', fontSize: 16, lineHeight: 18, letterSpacing: 0.3 },
});
