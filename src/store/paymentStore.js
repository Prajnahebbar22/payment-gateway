// Initial payment state

export const initialPaymentState = {
  status: "idle",
  message: "",
  transactionId: null,
  amount: null
};

// Payment actions

export const PAYMENT_ACTIONS = {
  START: "START",
  SUCCESS: "SUCCESS",
  FAILURE: "FAILURE",
  RESET: "RESET"
};

// Update payment state

export function paymentReducer(state, action) {

  switch (action.type) {

    case PAYMENT_ACTIONS.START:
      return {
        ...state,
        status: "processing",
        message: "Processing your payment...",
        transactionId: null
      };

    case PAYMENT_ACTIONS.SUCCESS:
      return {
        ...state,
        status: "success",
        message: action.payload.message,
        transactionId: action.payload.transactionId,
        amount: action.payload.amount
      };

    case PAYMENT_ACTIONS.FAILURE:
      return {
        ...state,
        status: "failed",
        message: action.payload.message
      };

    case PAYMENT_ACTIONS.RESET:
      return initialPaymentState;

    default:
      return state;
  }
}