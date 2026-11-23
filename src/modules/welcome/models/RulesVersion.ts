/**
 * Each time the rules change significantly, an Admin publishes a new version.
 * Everyone is then asked to agree again.
 */
import { model, Schema } from 'mongoose';

export interface RulesVersionDoc {
  version: number;
  publishedAt: Date;
  publishedBy: string;
  note: string;
}

const schema = new Schema<RulesVersionDoc>(
  {
    version: { type: Number, required: true, unique: true, min: 1 },
    publishedAt: { type: Date, required: true },
    publishedBy: { type: String, required: true },
    note: { type: String, default: '', maxlength: 500 },
  },
  { versionKey: false },
);

export const RulesVersion = model<RulesVersionDoc>('RulesVersion', schema);
