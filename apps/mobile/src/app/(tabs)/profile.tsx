import { router } from 'expo-router';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { CHAPTERS } from '../../content/world';
import { SCHOOL_ORDER } from '../../content/guides/practice';
import { CHARACTERS, Character, type CharacterName } from '../../design/characters';
import { haptic } from '../../design/feedback';
import { Meter } from '../../design/game-ui';
import { Spark, Tick } from '../../design/icons';
import { Title } from '../../design/text';
import { colors } from '../../design/tokens';
import { Action, SandboxBanner } from '../../design/ui';
import { OUTFITS } from '../../state/game';
import { useGame } from '../../state/game-context';
import { useGuest } from '../../state/guest-context';
import { computeLearningSummary } from '../../state/milestones';
import { SCHOOLS } from '../../features/demo/scene';

const unitWith = (outfitId: string) =>
  CHAPTERS.flatMap((c) => c.units).find((u) => u.chest?.outfitId === outfitId)?.title;

const OPEN_SOURCE_TEXTS = [
  {
    title: "Al-Maturidi's Kitab al-Tawhid · Arabic manuscript",
    url: 'https://cudl.lib.cam.ac.uk/view/MS-ADD-03651/1',
  },
  {
    title: "Al-Tahawi's creed · Arabic text",
    url: 'https://ar.wikisource.org/wiki/متن_العقيدة_الطحاوية',
  },
  {
    title: "Al-Quduri's Hanafi fiqh manual · Arabic text",
    url: 'https://www.ihyaussunnah.co.uk/kutub/mukhtasar-al-quduri',
  },
] as const;

export default function ProfileScreen() {
  const { state, school, chooseSchool, effectiveReduceMotion, updatePreferences, reset } =
    useGuest();
  const { game, sparks, level, owned, toggleOutfit, resetGame, guide, chooseGuide } = useGame();
  const { badges, earnedBadgesCount, completedLessons } = computeLearningSummary(state);
  const prefs = state.preferences;

  const confirmReset = () =>
    Alert.alert(
      'Reset local progress?',
      'This clears your lessons, sparks, outfits and rehearsed Practice steps on this device. Reading preferences stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset progress',
          style: 'destructive',
          onPress: () => {
            resetGame();
            void reset(true);
          },
        },
      ],
    );

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas }}>
      {prefs.reviewSandboxEnabled ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}
      <ScrollView contentContainerStyle={styles.page}>
        <View style={{ gap: 10 }}>
          <Title size={30} header>{`Level ${level.number}: ${level.name}`}</Title>
          <View style={styles.line}>
            <Spark size={28} />
            <Meter
              value={Math.round(level.progress * 100)}
              total={100}
              color={colors.gold}
              height={20}
            />
          </View>
          <Text style={styles.small} maxFontSizeMultiplier={1.5}>
            {`${sparks} sparks, ${completedLessons} ${completedLessons === 1 ? 'lesson' : 'lessons'} finished, ${game.days.count} learning ${game.days.count === 1 ? 'day' : 'days'}. Kept only on this device.`}
          </Text>
        </View>

        <View style={{ gap: 4 }}>
          <Title size={24} header>
            Settings
          </Title>
          <Title size={20}>Practice school</Title>
          <Text style={styles.small} maxFontSizeMultiplier={1.5}>
            Guides and school-specific Ask answers start in the Hanafi school. Choose another Sunni
            fiqh school for this session. This choice is kept off device storage.
          </Text>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Practice school"
            style={styles.schoolOptions}
          >
            {SCHOOL_ORDER.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={SCHOOLS[option]}
                accessibilityState={{ checked: school === option }}
                onPress={() => chooseSchool(option)}
                style={[styles.schoolOption, school === option && styles.schoolOptionSelected]}
              >
                <Text style={[styles.settingTitle, school === option && styles.schoolOptionText]}>
                  {SCHOOLS[option]}
                </Text>
                {school === option ? <Tick size={18} color={colors.surface} /> : null}
              </Pressable>
            ))}
          </View>
          <Setting
            title="Larger reading text"
            about="Makes lessons and Arabic bigger."
            value={prefs.textScale === 'large'}
            onChange={(v) => void updatePreferences({ textScale: v ? 'large' : 'default' })}
          />
          <Setting
            title="Show transliteration"
            about="Shows Arabic sounds in Latin letters."
            value={prefs.showTransliteration}
            onChange={(v) => void updatePreferences({ showTransliteration: v })}
          />
          <Setting
            title="Reduce motion"
            about={
              effectiveReduceMotion && !prefs.reduceMotion
                ? 'Already on for this device.'
                : 'Keeps the characters still.'
            }
            value={prefs.reduceMotion}
            onChange={(v) => void updatePreferences({ reduceMotion: v })}
          />
          <Setting
            title="Draft Review Sandbox"
            about="Shows lessons no scholar has reviewed yet."
            value={prefs.reviewSandboxEnabled}
            onChange={(v) => void updatePreferences({ reviewSandboxEnabled: v })}
          />
          <Title size={20}>About this learning path</Title>
          <Text style={styles.small} maxFontSizeMultiplier={1.5}>
            Belief lessons begin with al-Tahawi’s Hanafi creed and al-Maydani’s commentary. They
            explain Maturidi belief and note some Ash‘ari differences. Changing the fiqh school
            changes Practice and school-specific Ask answers, not the belief lessons. All religious
            lessons still await qualified review.
          </Text>
          <Title size={18}>Open Arabic source texts</Title>
          {OPEN_SOURCE_TEXTS.map((source) => (
            <Pressable
              key={source.url}
              accessibilityRole="link"
              accessibilityLabel={source.title}
              onPress={() =>
                void Linking.openURL(source.url).catch(() =>
                  Alert.alert('Link unavailable', 'Please try opening this source again later.'),
                )
              }
              style={styles.sourceLink}
            >
              <Text style={styles.sourceLinkText} maxFontSizeMultiplier={1.5}>
                {source.title} ↗
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: 14 }}>
          <Title size={24} header>
            Your crew
          </Title>
          <Text style={styles.small} maxFontSizeMultiplier={1.5}>
            Pick a guide to walk with you. Your guide leads Base camp and Belief and waits for you
            in Ask.
          </Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Your guide" style={{ gap: 14 }}>
            {(Object.keys(CHARACTERS) as CharacterName[]).map((name) => {
              const wearing = game.outfits[name];
              const leads = guide === name;
              return (
                <View key={name} style={styles.crew}>
                  <Character
                    name={name}
                    size={92}
                    mood={leads ? 'encouraging' : wearing ? 'happy' : 'idle'}
                  />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Title size={20}>{CHARACTERS[name].name}</Title>
                    <Text style={styles.small} maxFontSizeMultiplier={1.5}>
                      {CHARACTERS[name].about}
                    </Text>
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityLabel={`${CHARACTERS[name].name} as your guide`}
                      accessibilityState={{ checked: leads }}
                      onPress={() => {
                        haptic.select();
                        chooseGuide(name);
                      }}
                      style={[styles.outfit, styles.guide, leads && styles.guideOn]}
                    >
                      <Text
                        style={[styles.outfitText, leads && styles.guideOnText]}
                        maxFontSizeMultiplier={1.4}
                      >
                        {leads ? 'Your guide' : 'Walk with me'}
                      </Text>
                      {leads ? <Tick size={18} color={colors.surface} /> : null}
                    </Pressable>
                    {OUTFITS.filter((o) => o.character === name).map((outfit) => {
                      const has = owned.some((o) => o.id === outfit.id);
                      const on = wearing === outfit.id;
                      return (
                        <Pressable
                          key={outfit.id}
                          accessibilityRole="button"
                          accessibilityLabel={
                            has
                              ? `${outfit.name}. ${on ? 'Take it off' : 'Wear it'}`
                              : `${outfit.name}. In the chest after ${unitWith(outfit.id)}`
                          }
                          accessibilityState={{ disabled: !has, selected: on }}
                          disabled={!has}
                          onPress={() => {
                            haptic.select();
                            toggleOutfit(outfit.id);
                          }}
                          style={[
                            styles.outfit,
                            has && {
                              borderStyle: 'solid',
                              backgroundColor: on ? colors.goldSoft : colors.surface,
                              borderColor: on ? colors.goldEdge : colors.borderStrong,
                            },
                          ]}
                        >
                          <View
                            style={[
                              styles.swatch,
                              {
                                backgroundColor: has ? outfit.fill : 'transparent',
                                borderColor: has ? outfit.edge : colors.borderStrong,
                              },
                            ]}
                          />
                          <Text style={styles.outfitText} maxFontSizeMultiplier={1.4}>
                            {has ? outfit.name : `In the chest after "${unitWith(outfit.id)}"`}
                          </Text>
                          {on ? <Tick size={18} color={colors.goldInk} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 14 }}>
          <Title size={24} header>{`Badges, ${earnedBadgesCount} of ${badges.length}`}</Title>
          <View style={styles.badges}>
            {badges.map((b) => (
              <View
                key={b.id}
                style={styles.badge}
                accessible
                accessibilityLabel={`${b.title}. ${b.progressLabel}`}
              >
                <View style={[styles.medal, b.earned && styles.medalEarned]}>
                  <Spark
                    size={b.earned ? 44 : 34}
                    color={b.earned ? undefined : colors.borderStrong}
                  />
                </View>
                <Title size={15} center>
                  {b.title}
                </Title>
                <Text style={styles.badgeText} maxFontSizeMultiplier={1.4}>
                  {b.progressLabel}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.support}>
          <View style={{ flex: 1, gap: 8 }}>
            <Title size={22} color="#FFFFFF">
              Support Sabilo
            </Title>
            <Text style={styles.supportText} maxFontSizeMultiplier={1.5}>
              See what a gift would pay for.
            </Text>
            <Action label="Have a look" variant="gold" onPress={() => router.push('/support')} />
          </View>
          <Character name="jamal" size={104} mood="happy" />
        </View>

        <Action label="Reset local progress" variant="danger" onPress={confirmReset} />
      </ScrollView>
    </View>
  );
}

function Setting({
  title,
  about,
  value,
  onChange,
}: {
  title: string;
  about: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={`${title}. ${about}`}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.setting}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.settingTitle} maxFontSizeMultiplier={1.5}>
          {title}
        </Text>
        <Text style={styles.small} maxFontSizeMultiplier={1.5}>
          {about}
        </Text>
      </View>
      {/* The whole row is the control, so it is easy to hit; this only shows the state. */}
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch
          value={value}
          trackColor={{ false: colors.borderStrong, true: colors.forest }}
          thumbColor={colors.surface}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 44, gap: 34 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  small: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  crew: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  outfit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  outfitText: { flex: 1, color: colors.ink, fontSize: 15, lineHeight: 20 },
  swatch: { width: 22, height: 22, borderRadius: 8, borderWidth: 3 },
  // Choosing a guide is always open, so its button is solid, never dashed like a locked outfit.
  guide: {
    borderStyle: 'solid',
    borderColor: colors.forestBorder,
    backgroundColor: colors.surface,
  },
  guideOn: { borderColor: colors.forestDark, backgroundColor: colors.forest },
  guideOnText: { color: colors.surface, fontWeight: '700' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 18 },
  badge: { width: '33.3%', alignItems: 'center', gap: 4, paddingHorizontal: 4 },
  medal: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medalEarned: {
    borderStyle: 'solid',
    borderColor: colors.goldEdge,
    backgroundColor: colors.goldSoft,
  },
  badgeText: { color: colors.muted, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  support: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.plum,
    borderColor: colors.plumDark,
    borderBottomWidth: 7,
    borderRadius: 28,
    padding: 18,
  },
  supportText: { color: '#FFFFFF', fontSize: 16, lineHeight: 22 },
  setting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingVertical: 8,
  },
  settingTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  schoolOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 16 },
  schoolOption: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  schoolOptionSelected: { borderColor: colors.forest, backgroundColor: colors.forest },
  schoolOptionText: { color: colors.surface },
  sourceLink: {
    minHeight: 48,
    justifyContent: 'center',
    paddingVertical: 10,
  },
  sourceLinkText: {
    color: colors.forest,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
