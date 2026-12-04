import mongoose, { InferSchemaType, Schema } from 'mongoose';

// Einmalige Ankuendigungen per Push (z.B. "Dein BiPo Wrapped ist da"): jeder key wird nur einmal verschickt
const AnnouncementSchema = new Schema(
    {
        key: { type: String, required: true, unique: true },
        sentAt: { type: Number, required: true },
        recipients: { type: Number, default: 0 }
    },
    { versionKey: false }
);

export type IAnnouncementModel = InferSchemaType<typeof AnnouncementSchema>;

export default mongoose.model<IAnnouncementModel>('Announcement', AnnouncementSchema, 'announcements');
