import { Schema, model, Types } from "mongoose";

export interface IFeedback {
  member?: Types.ObjectId;
  type: "feedback" | "bug" | "question";
  subject: string;
  message: string;
  rating?: number;
  status: "new" | "read" | "resolved";
}

const feedbackSchema = new Schema<IFeedback>(
  {
    member: { type: Schema.Types.ObjectId, ref: "Member" },
    type: { type: String, enum: ["feedback", "bug", "question"], default: "feedback" },
    subject: { type: String, required: [true, "Subject is required"], trim: true, maxlength: 120 },
    message: { type: String, required: [true, "Message is required"], trim: true, maxlength: 2000 },
    rating: { type: Number, min: 1, max: 5 },
    status: { type: String, enum: ["new", "read", "resolved"], default: "new" },
  },
  { timestamps: true }
);

export default model<IFeedback>("Feedback", feedbackSchema);
