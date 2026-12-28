import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { SavedCard } from "../domain/card";
import type { DeliveryForm } from "../domain/delivery";

/** A payment that was sent, until its answer arrives. */
export interface SentPayment {
  /** Sending the same order again with it never charges twice. */
  idempotencyKey: string;
  productId: string;
  quantity: number;
  totalInCents: number;
}

export interface CheckoutState {
  card?: SavedCard;
  delivery: DeliveryForm;
  /** It's still here after an error only when we don't know if the order arrived. */
  payment?: SentPayment;
  /** The order that these data belong to, once the API has it. */
  transactionId?: string;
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
      delete state.transactionId;
    },
    /** It saves while the user writes, so a refresh doesn't lose anything. */
    deliveryChanged(state, { payload }: PayloadAction<Partial<DeliveryForm>>) {
      Object.assign(state.delivery, payload);
      delete state.transactionId;
    },
    paymentSent(state, { payload }: PayloadAction<SentPayment>) {
      state.payment = payload;
    },
    paymentForgotten(state) {
      delete state.payment;
    },
    orderAccepted(state, { payload }: PayloadAction<string>) {
      state.transactionId = payload;
    },
    /** The token of a card only works once. The delivery stays in case the payment fails. */
    orderPlaced(state) {
      delete state.card;
      delete state.payment;
    },
    /** The next order starts empty. An older order doesn't erase what the user is writing now. */
    orderPaid(state, { payload }: PayloadAction<string>) {
      return state.transactionId === payload ? initialState : state;
    },
  },
});

export const {
  cardSaved,
  deliveryChanged,
  orderAccepted,
  orderPaid,
  orderPlaced,
  paymentForgotten,
  paymentSent,
} = checkoutSlice.actions;
