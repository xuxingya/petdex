export function stopSpeech() {
  window.speechSynthesis?.cancel();
}

export function speak(line: string, muted: boolean, onEnd?: () => void): boolean {
  const synthesis = window.speechSynthesis;
  if (muted || !synthesis || !window.SpeechSynthesisUtterance) return false;
  synthesis.cancel();
  const utterance = new window.SpeechSynthesisUtterance(line);
  utterance.lang = 'zh-CN';
  utterance.rate = 1.05;
  utterance.onend = utterance.onerror = onEnd ?? null;
  synthesis.speak(utterance);
  return true;
}
