import mongoose, { InferSchemaType, Schema } from 'mongoose';

// Ein Zuschauer verbindet sich mit dem Kamera-Handy (WebRTC). Hier liegen nur Angebot und Antwort fuer den
// Verbindungsaufbau, das Video laeuft direkt zwischen den Handys. Wird nach ein paar Minuten von selbst geloescht.
const LiveViewerSchema = new Schema(
    {
        streamId: { type: String, required: true, index: true },
        offer: { type: String, required: true },
        taken: { type: Boolean, default: false },       // Kamera-Handy hat das Angebot abgeholt
        answer: { type: String, default: null },
        rejected: { type: Boolean, default: false },    // schon zu viele Zuschauer
        createdAt: { type: Date, required: true, expires: 300 },
    },
    { versionKey: false }
);

export type ILiveViewerModel = InferSchemaType<typeof LiveViewerSchema>;

export default mongoose.model<ILiveViewerModel>('LiveViewer', LiveViewerSchema, 'liveviewers');
