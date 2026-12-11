import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { CAUTIONS } from '../../content/guides/hardship';
import { PRACTICE_STEPS, SCHOOL_ORDER } from '../../content/guides/practice';
import type { Guide, SourceRecord } from '../../content/contracts';
import { haptic } from '../../design/feedback';
import { Tick } from '../../design/icons';
import { PRACTICE_COLORS } from '../../design/practice-art';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import {
  Action,
  ArabicPassage,
  CollapsibleSection,
  SourceCitationCard,
  type ScreenScrollRef,
} from '../../design/ui';
import { useGuest } from '../../state/guest-context';
import { Footer } from '../player/player';
import { Demo, DemoStill } from './demo';
import type { Wear } from './look';
import { SCHOOLS, type School } from './scene';

const THUMB = 92;

/**
 * The last school and clothing looked at. Kept only while the app is open: which school
 * someone follows is theirs, so it is never written to storage.
 */
const view: { school: School; wear: Wear } = { school: 'hanafi', wear: 'cap' };

function Choice({
  label,
  on,
  onPress,
  color,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  color: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={[styles.choice, on && { backgroundColor: color, borderColor: color }]}
    >
      <Title size={16} color={on ? '#FFFFFF' : colors.ink}>
        {label}
      </Title>
    </Pressable>
  );
}

export function PracticePlayer({
  guide,
  sources,
  banner,
}: {
  guide: Guide;
  sources: SourceRecord[];
  banner: ReactNode;
}) {
  const { state, toggleRehearsedStep, textMultiplier } = useGuest();
  const { width, height } = useWindowDimensions();
  const { step: asked } = useLocalSearchParams<{ step?: string }>();
  const tone = PRACTICE_COLORS[guide.category];
  const caution = CAUTIONS[guide.id];
  const [school, setSchool] = useState<School>(view.school);
  const [wear, setWear] = useState<Wear>(view.wear);
  const linked = Math.min(Math.max(1, Number(asked) || 1), guide.steps.length) - 1;
  const [index, setIndex] = useState(linked);
  const [all, setAll] = useState(false);
  const scroll = useRef<ScreenScrollRef>(null);
  const strip = useRef<ScreenScrollRef>(null);

  const steps = guide.steps.flatMap((s) => PRACTICE_STEPS.get(s.id) ?? []);
  const step = steps[index]!;
  const last = index === steps.length - 1;
  const done = state.rehearsedGuideSteps[guide.id] ?? [];
  const practised = done.includes(step.id);
  const say = step.sayBySchool?.[school] ?? step.say;
  const woman = wear === 'scarf';
  const rule = (woman && step.womenInstead?.[school]) || step.schools?.[school];
  const women = woman ? step.women?.[school] : undefined;
  // Leaves room to read beneath it on small phones.
  const stage = Math.round(Math.min(width - 24, (height * 0.31) / 0.75, 560));

  const goTo = (next: number) => {
    setIndex(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  // A link to another step of the guide that is already open.
  useEffect(() => {
    setIndex(linked);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [linked]);
  useEffect(() => {
    strip.current?.scrollTo({ x: Math.max(0, index * (THUMB + 10) - width / 3), animated: true });
  }, [index, width]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      {banner}
      <View style={styles.stage}>
        <Demo
          scene={step.scene}
          school={school}
          wear={wear}
          width={stage}
          label={`Animation of step ${index + 1}, ${step.title}. ${step.instruction}`}
          onDone={all ? () => (last ? setAll(false) : goTo(index + 1)) : undefined}
        />
      </View>
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={styles.page}>
        <ScrollView
          ref={strip}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.strip}
          contentContainerStyle={styles.stripRow}
        >
          {steps.map((s, i) => (
            <Pressable
              key={s.id}
              accessibilityRole="button"
              accessibilityLabel={`Go to step ${i + 1}, ${s.title}${done.includes(s.id) ? ', practised' : ''}`}
              accessibilityState={{ selected: i === index }}
              onPress={() => {
                setAll(false);
                goTo(i);
              }}
              style={[styles.thumb, { borderColor: i === index ? tone.fill : colors.border }]}
            >
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={styles.thumbArt}
              >
                <DemoStill scene={s.scene} school={school} wear={wear} width={THUMB - 6} />
                <View
                  style={[styles.thumbTag, done.includes(s.id) && { backgroundColor: tone.fill }]}
                >
                  {done.includes(s.id) ? (
                    <Tick size={13} />
                  ) : (
                    <Title size={13}>{String(i + 1)}</Title>
                  )}
                </View>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.text}>
          <Text style={styles.kicker} maxFontSizeMultiplier={1.5}>
            {`Step ${index + 1} of ${steps.length}`}
          </Text>
          <Title size={28} header>
            {step.title}
          </Title>
          <Text
            style={[
              styles.body,
              {
                fontSize: Math.round(18 * textMultiplier),
                lineHeight: Math.round(27 * textMultiplier),
              },
            ]}
          >
            {step.instruction}
          </Text>
        </View>

        {rule || women ? (
          <View style={[styles.rule, { backgroundColor: tone.soft }]}>
            <View style={styles.ruleHead}>
              <Title size={17} color={tone.edge}>{`In the ${SCHOOLS[school]} school`}</Title>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change school"
                onPress={() => scroll.current?.scrollToEnd({ animated: true })}
                style={styles.change}
              >
                <Title size={16} color={tone.edge}>
                  Change
                </Title>
              </Pressable>
            </View>
            {rule ? (
              <Text style={styles.ruleText} maxFontSizeMultiplier={1.6}>
                {rule}
              </Text>
            ) : null}
            {women ? (
              <Text
                style={styles.ruleText}
                maxFontSizeMultiplier={1.6}
              >{`For women: ${women}`}</Text>
            ) : null}
          </View>
        ) : null}

        {caution ? (
          <Text style={styles.small} maxFontSizeMultiplier={1.6}>
            {caution}
          </Text>
        ) : null}

        {say ? (
          <ArabicPassage
            label="Say"
            arabic={say.arabic}
            transliteration={say.transliteration}
            translation={say.translation}
            showTransliteration={state.preferences.showTransliteration}
          />
        ) : null}

        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`Step ${index + 1}: ${step.title}. I have practised this`}
          accessibilityState={{ checked: practised }}
          onPress={() => {
            haptic.select();
            void toggleRehearsedStep(guide.id, step.id);
          }}
          style={styles.check}
        >
          <View
            style={[
              styles.box,
              practised && { backgroundColor: tone.fill, borderColor: tone.fill },
            ]}
          >
            {practised ? <Tick size={18} /> : null}
          </View>
          <Title size={18}>I have practised this</Title>
        </Pressable>

        <Action
          label={all ? 'Stop playing all steps' : 'Play all steps'}
          variant="secondary"
          onPress={() => {
            if (!all && last) goTo(0);
            setAll(!all);
          }}
        />

        <View style={styles.settings}>
          <Title size={20} header>
            Whose prayer is shown
          </Title>
          <Text style={styles.small} maxFontSizeMultiplier={1.6}>
            The schools differ in small ways, and each has its reasons. Follow the one your local
            mosque follows.
          </Text>
          <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="School">
            {SCHOOL_ORDER.map((s) => (
              <Choice
                key={s}
                label={SCHOOLS[s]}
                on={s === school}
                color={tone.fill}
                onPress={() => {
                  view.school = s;
                  setSchool(s);
                }}
              />
            ))}
          </View>
          <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Figure">
            {(
              [
                ['cap', 'Show a man'],
                ['scarf', 'Show a woman'],
              ] as const
            ).map(([w, label]) => (
              <Choice
                key={w}
                label={label}
                on={w === wear}
                color={tone.fill}
                onPress={() => {
                  view.wear = w;
                  setWear(w);
                }}
              />
            ))}
          </View>
        </View>

        <CollapsibleSection title="Where this comes from" subtitle={`${sources.length} sources`}>
          {sources.map((s) => (
            <SourceCitationCard key={s.id} source={s} />
          ))}
        </CollapsibleSection>
      </ScrollView>

      <Footer>
        <View style={styles.nav}>
          <View style={{ flex: index === 0 ? 1.25 : 0.8 }}>
            <Action
              label={index === 0 ? 'Back to Practice' : 'Back'}
              variant="secondary"
              onPress={() => {
                setAll(false);
                if (index === 0) router.navigate('/practice');
                else goTo(index - 1);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Action
              label={last ? 'Finish' : 'Next step'}
              onPress={() => {
                setAll(false);
                if (last) router.navigate('/practice');
                else goTo(index + 1);
              }}
            />
          </View>
        </View>
      </Footer>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', paddingTop: 10 },
  page: { padding: 16, paddingTop: 12, gap: 18, paddingBottom: 28 },
  strip: { marginHorizontal: -16, flexGrow: 0 },
  stripRow: { paddingHorizontal: 16, gap: 10 },
  thumb: { width: THUMB, borderWidth: 3, borderRadius: 16, overflow: 'hidden' },
  thumbArt: { width: THUMB - 6, height: (THUMB - 6) * 0.75 },
  thumbTag: {
    position: 'absolute',
    left: 4,
    top: 4,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  text: { gap: 4 },
  kicker: { color: colors.muted, fontSize: 15 },
  body: { color: colors.ink },
  rule: { borderRadius: 20, padding: 16, gap: 4 },
  ruleHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  change: {
    minHeight: 48,
    minWidth: 48,
    marginVertical: -10,
    paddingLeft: 12,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  ruleText: { color: colors.ink, fontSize: 17, lineHeight: 25 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52 },
  box: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 3,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settings: { gap: 12, paddingTop: 6 },
  small: { color: colors.muted, fontSize: 16, lineHeight: 23 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nav: { flexDirection: 'row', gap: 12 },
});
