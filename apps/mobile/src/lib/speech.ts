import * as Speech from 'expo-speech';

/**
 * Synthèse vocale du mandarin.
 *
 * On s'appuie sur la voix système plutôt que sur des fichiers audio : aucun
 * téléchargement, ça fonctionne hors ligne, et la couverture du lexique est
 * totale. Le compromis est une prosodie moins naturelle qu'un locuteur
 * enregistré — acceptable pour du mot à mot, à revoir pour des dialogues longs.
 */
export function speak(text: string, { slow = false } = {}): void {
  Speech.stop();
  Speech.speak(text, {
    language: 'zh-CN',
    // Le débit natif est trop rapide pour distinguer les tons quand on débute.
    rate: slow ? 0.45 : 0.75,
    pitch: 1,
  });
}

export const stopSpeaking = (): void => {
  Speech.stop();
};
