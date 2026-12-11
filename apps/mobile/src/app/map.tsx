import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { mobileContentAdapter } from '../content/adapter';
import { CHAPTERS } from '../content/world';
import { Character } from '../design/characters';
import { Close } from '../design/icons';
import { Scene } from '../design/scenes';
import { Title } from '../design/text';
import { colors } from '../design/tokens';
import { SandboxBanner } from '../design/ui';
import { useGame } from '../state/game-context';
import { useGuest } from '../state/guest-context';

/** Every chapter as one continuous country. Any of them can be opened at any time. */
export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { state, updatePreferences } = useGuest();
  const { game, hostFor } = useGame();
  const sandbox = state.preferences.reviewSandboxEnabled;
  const visible = new Set(
    mobileContentAdapter.getCatalog({ includeDraftSandbox: sandbox }).lessons.map((l) => l.id),
  );
  const done = new Set(
    state.records.filter((r) => r.status === 'completed').map((r) => r.lessonId),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={[styles.bar, { paddingTop: insets.top }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close the map"
          onPress={() => router.back()}
          style={styles.close}
        >
          <Close />
        </Pressable>
        <Title size={22} header>
          Where to next?
        </Title>
      </View>
      {sandbox ? (
        <SandboxBanner onExit={() => void updatePreferences({ reviewSandboxEnabled: false })} />
      ) : null}
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom }}>
        {CHAPTERS.map((chapter) => {
          const ids = chapter.units.flatMap((u) => u.lessonIds).filter((id) => visible.has(id));
          const finished = ids.filter((id) => done.has(id)).length;
          const status = ids.length ? `${finished} of ${ids.length} lessons lit` : 'Planned';
          return (
            <Pressable
              key={chapter.id}
              accessibilityRole="button"
              accessibilityLabel={`${chapter.title}, ${chapter.place}. ${sandbox && ids.length ? 'Drafts. ' : ''}${status}`}
              onPress={() => router.navigate({ pathname: '/', params: { chapter: chapter.id } })}
              style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
            >
              <Scene chapter={chapter} height={196} built={game.openedChests}>
                <View style={styles.name}>
                  <Title size={29} color={chapter.colors.onSky}>
                    {chapter.title}
                  </Title>
                  <Title size={16} color={chapter.colors.onSky}>
                    {chapter.place}
                  </Title>
                </View>
                <View style={styles.host}>
                  <Character
                    name={hostFor(chapter.host)}
                    size={84}
                    mood={ids.length ? 'happy' : 'resting'}
                    still
                  />
                </View>
                <View style={styles.tag}>
                  <Text style={styles.tagText} maxFontSizeMultiplier={1.3}>
                    {status}
                  </Text>
                </View>
              </Scene>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8 },
  close: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  name: { paddingHorizontal: 20, paddingTop: 14, maxWidth: '86%' },
  host: { position: 'absolute', right: 20, bottom: 20 },
  tag: {
    position: 'absolute',
    left: 16,
    bottom: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
});
