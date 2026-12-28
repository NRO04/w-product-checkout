import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { CardBrand } from "../domain/card";
import type { DeliveryForm } from "../domain/delivery";

/** The number and the CVC never get here: only what the gateway needs to charge, and what we show. */
export interface SavedCard {
  token: string;
  brand: CardBrand;
  lastFour: string;
  installments: number;
}

export interface CheckoutState {
  card?: SavedCard;
  delivery: DeliveryForm;
}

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
    deliveryChanged(state, { payload }: PayloadAction<Partial<DeliveryForm>>) {
      Object.assign(state.delivery, payload);
    },
  },
});

export const { cardSaved, deliveryChanged } = checkoutSlice.actions;
