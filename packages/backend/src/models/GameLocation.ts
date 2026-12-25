import { Schema } from 'mongoose';

// Ort eines Spiels, bei offenen Spielen und Liga-/Pokalspielen gleich.
// approx: nur ungefaehr (Ortsteil), die Koordinaten sind dann gerundet und zeigen keine Adresse.
export const GameLocationSchema = new Schema(
  {
    name: { type: String, required: true },
    address: { type: String },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    approx: { type: Boolean }
  },
  { _id: false }
);
