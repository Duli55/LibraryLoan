import { Schema, model, Types } from "mongoose";

export type ReservationStatus = "waiting" | "ready" | "collected" | "cancelled";

export interface IReservation {
  book: Types.ObjectId;
  member: Types.ObjectId;
  placedOn: Date;
  status: ReservationStatus;
  holdUntil?: Date;
}

const reservationSchema = new Schema<IReservation>(
  {
    book: { type: Schema.Types.ObjectId, ref: "Book", required: [true, "Book is required"] },
    member: { type: Schema.Types.ObjectId, ref: "Member", required: [true, "Member is required"] },
    placedOn: { type: Date, required: true, default: Date.now },
    status: { type: String, enum: ["waiting", "ready", "collected", "cancelled"], default: "waiting" },
    holdUntil: { type: Date },
  },
  { timestamps: true }
);

export default model<IReservation>("Reservation", reservationSchema);
