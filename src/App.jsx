
import { useState, useReducer } from 'react';
import './App.css';

import { processPayment } from './services/mockGateway';

import {
  initialPaymentState,
  paymentReducer,
  PAYMENT_ACTIONS
} from './store/paymentStore';

function App() {
  // Form states
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");

  const [touched, setTouched] = useState({});
  const [transactionId, setTransactionId] = useState(null);

  // Payment lifecycle state
  const [paymentState, dispatch] = useReducer(
    paymentReducer,
    initialPaymentState
  );

  const digits = cardNumber.replace(/\D/g, "");

  // Detect card brand
  const isAmex = /^(34|37)/.test(digits);
  const isVisa = /^4/.test(digits);
  const isMastercard = /^(5[1-5]|2[2-7])/.test(digits);

  let cardBrand = "";

  if (isVisa) cardBrand = "VISA";
  else if (isMastercard) cardBrand = "MASTERCARD";
  else if (isAmex) cardBrand = "AMEX";

  // Format card number
  function handleCardNumberChange(event) {
    const numbers = event.target.value
      .replace(/\D/g, "")
      .slice(0, 16);

    setCardNumber(numbers.replace(/(\d{4})(?=\d)/g, "$1 "));
  }

  // Validate expiry date
  function isFutureExpiry(value) {
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(value)) {
      return false;
    }

    const [month, year] = value.split("/").map(Number);
    const fullYear = 2000 + year;
    const now = new Date();

    return (
      fullYear > now.getFullYear() ||
      (fullYear === now.getFullYear() &&
        month >= now.getMonth() + 1)
    );
  }

  // Validate all fields
  const errors = {
    cardholder:
      cardholder.trim().length < 2
        ? "Please enter your name."
        : "",

    cardNumber:
      !cardBrand
        ? "Enter a supported Visa, Mastercard or Amex number."
        : isAmex && digits.length !== 15
          ? "Amex cards must have 15 digits."
          : !isAmex && digits.length !== 16
            ? "Card number must have 16 digits."
            : "",

    expiry:
      !isFutureExpiry(expiry)
        ? "Enter a valid future date in MM/YY format."
        : "",

    cvv:
      !/^\d+$/.test(cvv) ||
      cvv.length !== (isAmex ? 4 : 3)
        ? `CVV must contain ${isAmex ? 4 : 3} digits.`
        : "",

    amount:
      amount.trim() === "" ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
        ? "Amount must be greater than zero."
        : ""
  };

  const isFormValid = Object.values(errors).every(
    (error) => error === ""
  );

  function showError(field) {
    return touched[field] ? errors[field] : "";
  }

  // Mask card number
  const maskedNumber =
    digits.length === 0
      ? "•••• •••• •••• ••••"
      : (
          "•".repeat(Math.max(0, digits.length - 4)) +
          digits.slice(-4)
        ).replace(/(.{4})/g, "$1 ").trim();

  // Payment summary values
  const displayAmount = Number(amount || 0).toFixed(2);
  const currencySymbol = currency === "INR" ? "₹" : "$";

  // Submit or retry payment
  async function handleSubmit(event) {
    event.preventDefault();

    setTouched({
      cardholder: true,
      cardNumber: true,
      expiry: true,
      cvv: true,
      amount: true
    });

    if (!isFormValid) return;

    // Stop if payment already succeeded or retry limit reached
    if (
      paymentState.status === "success" ||
      paymentState.attemptCount >= 3
    ) {
      return;
    }

    // Generate ID only on the first attempt.
    // Reuse it for every retry.
    const currentTransactionId =
      transactionId || crypto.randomUUID();

    setTransactionId(currentTransactionId);

    // Calculate current attempt
    const currentAttempt = paymentState.attemptCount + 1;

    dispatch({
      type: PAYMENT_ACTIONS.START,
      payload: {
        transactionId: currentTransactionId,
        amount: Number(amount),
        attemptCount: currentAttempt
      }
    });

    // Set timeout controller
    const controller = new AbortController();

    const timeoutId = setTimeout(() => {
      controller.abort();
    }, 6000);

    try {
      const result = await processPayment(
        {
          amount,
          cardNumber,
          transactionId: currentTransactionId
        },
        controller.signal
      );

      clearTimeout(timeoutId);

      if (result.success) {
        dispatch({
          type: PAYMENT_ACTIONS.SUCCESS,
          payload: result
        });
      } else {
        const failureMessage =
          currentAttempt === 3
            ? `${result.message} Maximum attempts reached.`
            : result.message;

        dispatch({
          type: PAYMENT_ACTIONS.FAILURE,
          payload: {
            ...result,
            message: failureMessage
          }
        });
      }

    } catch (error) {
      clearTimeout(timeoutId);

      if (controller.signal.aborted) {
        dispatch({
          type: PAYMENT_ACTIONS.TIMEOUT,
          payload: {
            message:
              currentAttempt === 3
                ? "Payment timed out. Maximum attempts reached."
                : "Payment timed out. Please try again."
          }
        });
      } else {
        dispatch({
          type: PAYMENT_ACTIONS.FAILURE,
          payload: {
            message: "Network error. Please try again."
          }
        });
      }
    }
  }

  const retryLimitReached = paymentState.attemptCount >= 3;

  const canRetry =
    paymentState.status === "failed" ||
    paymentState.status === "timeout";

  return (
    <div className="container">

      <h1>PayFlow</h1>
      <p>Secure Payment Demo</p>

      {/* Live Card Preview */}
      <div className="card-preview">

        <div className="preview-top">
          <span>PAYFLOW</span>
          <strong>{cardBrand || "CARD"}</strong>
        </div>

        <h2>{maskedNumber}</h2>

        <div className="preview-bottom">
          <div>
            <small>CARDHOLDER</small>
            <p>{cardholder || "YOUR NAME"}</p>
          </div>

          <div>
            <small>EXPIRES</small>
            <p>{expiry || "MM/YY"}</p>
          </div>
        </div>
      </div>

      {/* Payment Form */}
      <div className="payment-box">

        <h2>Payment Details</h2>

        <form onSubmit={handleSubmit} noValidate>

          <label htmlFor="cardholder">Cardholder Name</label>
          <input
            id="cardholder"
            type="text"
            value={cardholder}
            onChange={(e) => setCardholder(e.target.value)}
            onBlur={() => setTouched({ ...touched, cardholder: true })}
            placeholder="Enter your name"
            aria-describedby="cardholder-error"
          />
          <p className="error" id="cardholder-error">
            {showError("cardholder")}
          </p>

          <label htmlFor="cardNumber">Card Number</label>
          <input
            id="cardNumber"
            type="text"
            value={cardNumber}
            onChange={handleCardNumberChange}
            onBlur={() => setTouched({ ...touched, cardNumber: true })}
            placeholder="1234 5678 9012 3456"
            inputMode="numeric"
            aria-describedby="cardNumber-error"
          />
          <p className="error" id="cardNumber-error">
            {showError("cardNumber")}
          </p>

          <label htmlFor="expiry">Expiry Date</label>
          <input
            id="expiry"
            type="text"
            value={expiry}
            onChange={(e) => setExpiry(e.target.value)}
            onBlur={() => setTouched({ ...touched, expiry: true })}
            placeholder="MM/YY"
            aria-describedby="expiry-error"
          />
          <p className="error" id="expiry-error">
            {showError("expiry")}
          </p>

          <label htmlFor="cvv">CVV</label>
          <input
            id="cvv"
            type="password"
            value={cvv}
            onChange={(e) =>
              setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            onBlur={() => setTouched({ ...touched, cvv: true })}
            placeholder="Enter CVV"
            inputMode="numeric"
            aria-describedby="cvv-error"
          />
          <p className="error" id="cvv-error">
            {showError("cvv")}
          </p>

          <label htmlFor="currency">Currency</label>
          <select
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            <option value="INR">INR - Indian Rupee (₹)</option>
            <option value="USD">USD - US Dollar ($)</option>
          </select>

          <label htmlFor="amount">Amount</label>
          <input
            id="amount"
            type="number"
            min="0"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            onBlur={() => setTouched({ ...touched, amount: true })}
            placeholder="Enter amount"
            aria-describedby="amount-error"
          />
          <p className="error" id="amount-error">
            {showError("amount")}
          </p>

          {/* Attempt information */}
          {paymentState.attemptCount > 0 && (
            <p className="attempt-info">
              Attempt {paymentState.attemptCount} of 3
            </p>
          )}

          <button
            type="submit"
            disabled={
              !isFormValid ||
              paymentState.status === "processing" ||
              paymentState.status === "success" ||
              retryLimitReached
            }
          >
            {paymentState.status === "processing"
              ? "Processing..."
              : canRetry && !retryLimitReached
                ? "Retry Payment"
                : "Pay Now"}
          </button>

          {/* Payment Result */}
          {paymentState.message && (
            <div className="payment-result">

              <h3>{paymentState.message}</h3>

              <p>
                Transaction ID: {paymentState.transactionId}
              </p>

              {paymentState.status === "timeout" && (
                <p>
                  The request was cancelled because it took too long.
                </p>
              )}

              {retryLimitReached && canRetry && (
                <p>
                  You have used all 3 attempts. Please contact support.
                </p>
              )}

            </div>
          )}

        </form>
      </div>

      {/* Live Payment Summary */}
      <div className="payment-summary">

        <h2>Payment Summary</h2>

        <div className="summary-row">
          <span>Cardholder</span>
          <strong>{cardholder || "Your name"}</strong>
        </div>

        <div className="summary-row">
          <span>Payment Method</span>
          <strong>{cardBrand || "Not selected"}</strong>
        </div>

        <div className="summary-row">
          <span>Card Number</span>
          <strong>{maskedNumber}</strong>
        </div>

        <div className="summary-row">
          <span>Currency</span>
          <strong>{currency}</strong>
        </div>

        <div className="summary-total">
          <span>Total Amount</span>
          <strong>{currencySymbol}{displayAmount}</strong>
        </div>

      </div>

    </div>
  );
}

export default App;
