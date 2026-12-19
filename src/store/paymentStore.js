
export const initialPaymentState = {
  status: "idle",
  message: "",
  transactionId: null,
  amount: null,
  attemptCount: 0
};

export const PAYMENT_ACTIONS = {
  START: "START",
  SUCCESS: "SUCCESS",
  FAILURE: "FAILURE",
  TIMEOUT: "TIMEOUT",
  RESET: "RESET"
};

export function paymentReducer(state, action) {
  switch (action.type) {

    case PAYMENT_ACTIONS.START:
      return {
        ...state,
        status: "processing",
        message: "Processing your payment...",
        transactionId: action.payload.transactionId,
        amount: action.payload.amount,
        attemptCount: action.payload.attemptCount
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

    case PAYMENT_ACTIONS.TIMEOUT:
      return {
        ...state,
        status: "timeout",
        message: "Payment timed out. Please try again."
      };

    case PAYMENT_ACTIONS.RESET:
      return initialPaymentState;

    default:
      return state;
  }
}
