/**
 * Records that a person set their name and agreed to the rules.
 *
 * Data minimisation: only the Discord ID and dates are stored. The name itself
 * is NOT stored — it only exists as the Discord nickname.
 */
import { model, Schema } from 'mongoose';

export interface RulesAcceptance {
  version: number;
  acceptedAt: Date;
}

export interface MemberOnboardingDoc {
  userId: string;
  nameSetAt: Date | null;
  acceptances: RulesAcceptance[];
}

const schema = new Schema<MemberOnboardingDoc>(
  {
    userId: { type: String, required: true, unique: true, match: /^\d{17,20}$/ },
    nameSetAt: { type: Date, default: null },
    acceptances: {
      type: [
        new Schema<RulesAcceptance>(
          {
            version: { type: Number, required: true, min: 1 },
            acceptedAt: { type: Date, required: true },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true, versionKey: false },
);

export const MemberOnboarding = model<MemberOnboardingDoc>('MemberOnboarding', schema);
