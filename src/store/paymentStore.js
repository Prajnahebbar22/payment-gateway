
export const initialPaymentState = {
  status: "idle",
  message: "",
  transactionId: null,
  amount: null,
  attemptCount: 0,
  history: []
};

export const PAYMENT_ACTIONS = {
  START: "START",
  SUCCESS: "SUCCESS",
  FAILURE: "FAILURE",
  TIMEOUT: "TIMEOUT",
  RESET: "RESET"
};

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

export function loadPaymentState() {
  try {
    const saved = localStorage.getItem("paymentHistory");

    return {
      ...initialPaymentState,
      history: saved ? JSON.parse(saved) : []
    };
  } catch {
    return initialPaymentState;
  }
}

export function paymentReducer(state, action) {
  switch (action.type) {
    case PAYMENT_ACTIONS.START: {
      const transaction = {
        transactionId: action.payload.transactionId,
        amount: Number(action.payload.amount),
        currency: action.payload.currency || "INR",
        status: "processing",
        timestamp: new Date().toISOString()
      };

      return {
        ...state,
        status: "processing",
        message: "Processing your payment...",
        transactionId: transaction.transactionId,
        amount: transaction.amount,
        attemptCount: action.payload.attemptCount,
        history: updateHistory(state.history, transaction)
      };
    }

    case PAYMENT_ACTIONS.SUCCESS:
    case PAYMENT_ACTIONS.FAILURE:
    case PAYMENT_ACTIONS.TIMEOUT: {
      const status = {
        SUCCESS: "success",
        FAILURE: "failed",
        TIMEOUT: "timeout"
      }[action.type];

      return {
        ...state,
        status,
        message: action.payload.message,
        history: updateHistory(state.history, {
          transactionId: state.transactionId,
          amount: Number(state.amount),
          currency: action.payload.currency || "INR",
          status
        })
      };
    }

    case PAYMENT_ACTIONS.RESET:
      return {
        ...initialPaymentState,
        history: state.history
      };

    default:
      return state;
  }
}
