// Laeuft gerade eine Videoaufnahme? Eigene kleine Datei, damit pwaUpdate.ts nicht die ganze Aufnahme laedt.
let recording = false;
export const setRecording = (value: boolean) => { recording = value; };
export const isRecording = () => recording;
