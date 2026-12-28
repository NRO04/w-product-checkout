import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { z } from "zod";

/** The number and the CVC never get here: only what the gateway needs to charge, and what we show. */
const savedCardSchema = z.object({
  token: z.string(),
  brand: z.enum(["visa", "mastercard"]),
  lastFour: z.string(),
  installments: z.int(),
});

export const checkoutStateSchema = z.object({
  card: savedCardSchema.optional(),
  delivery: z.object({
    fullName: z.string(),
    email: z.string(),
    phoneNumber: z.string(),
    addressLine1: z.string(),
    addressLine2: z.string(),
    city: z.string(),
    region: z.string(),
    recipientName: z.string().optional(),
  }),
});

export type SavedCard = z.infer<typeof savedCardSchema>;
export type CheckoutState = z.infer<typeof checkoutStateSchema>;

const initialState: CheckoutState = {
  delivery: {
    fullName: "",
    email: "",
    phoneNumber: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    region: "",
  },
};

export const checkoutSlice = createSlice({
  name: "checkout",
  initialState,
  reducers: {
    cardSaved(state, { payload }: PayloadAction<SavedCard>) {
      state.card = payload;
    },
    /** It saves while the user writes, so a refresh doesn't lose anything. */
    deliveryChanged(state, { payload }: PayloadAction<Partial<CheckoutState["delivery"]>>) {
      Object.assign(state.delivery, payload);
    },
  },
});

export const { cardSaved, deliveryChanged } = checkoutSlice.actions;
