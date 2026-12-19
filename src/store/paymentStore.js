
import { create } from "zustand";

function loadHistory() {
  try {
    return JSON.parse(localStorage.getItem("paymentHistory") || "[]");
  } catch {
    return [];
  }
}

function saveHistory(history) {
  localStorage.setItem("paymentHistory", JSON.stringify(history));
}

function updateHistory(history, transaction) {
  const exists = history.some(
    item => item.transactionId === transaction.transactionId
  );

  if (exists) {
    return history.map(item =>
      item.transactionId === transaction.transactionId
        ? { ...item, ...transaction }
        : item
    );
  }

  return [transaction, ...history];
}

export const usePaymentStore = create((set, get) => ({
  status: "idle",
  message: "",
  transactionId: null,
  amount: null,
  attemptCount: 0,
  history: loadHistory(),

  startPayment: ({ transactionId, amount, currency, attemptCount }) => {
    const transaction = {
      transactionId,
      amount: Number(amount),
      currency,
      status: "processing",
      timestamp: new Date().toISOString()
    };

    const history = updateHistory(get().history, transaction);
    saveHistory(history);

    set({
      status: "processing",
      message: "Processing your payment...",
      transactionId,
      amount: Number(amount),
      attemptCount,
      history
    });
  },

  finishPayment: (status, message, currency) => {
    const state = get();

    const history = updateHistory(state.history, {
      transactionId: state.transactionId,
      amount: Number(state.amount),
      currency,
      status
    });

    saveHistory(history);

    set({ status, message, history });
  },

  resetPayment: () => {
    set({
      status: "idle",
      message: "",
      transactionId: null,
      amount: null,
      attemptCount: 0
    });
  }
}));
