
import { useState, useReducer, useEffect } from "react";
import "./App.css";

import { processPayment } from "./services/mockGateway";

import {
  paymentReducer,
  PAYMENT_ACTIONS,
  loadPaymentState
} from "./store/paymentStore";

import TransactionHistory from "./components/TransactionHistory";

function App() {
  const [cardholder, setCardholder] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("INR");

  const [touched, setTouched] = useState({});
  const [transactionId, setTransactionId] = useState(null);

  const [paymentState, dispatch] = useReducer(
    paymentReducer,
    undefined,
    loadPaymentState
  );

  // Save transaction history whenever it changes
  useEffect(() => {
    localStorage.setItem(
      "paymentHistory",
      JSON.stringify(paymentState.history)
    );
  }, [paymentState.history]);

  const digits = cardNumber.replace(/\s/g, "");

  // Detect card type
  const isAmex = /^(34|37)/.test(digits);
  const isVisa = /^4/.test(digits);
  const isMastercard = /^(5[1-5]|2[2-7])/.test(digits);

  let cardType = "";

  if (isAmex) {
    cardType = "American Express";
  } else if (isVisa) {
    cardType = "Visa";
  } else if (isMastercard) {
    cardType = "Mastercard";
  }

  // Format card number
  function formatCardNumber(value) {
    const numbers = value.replace(/\D/g, "").slice(0, 16);
    return numbers.replace(/(.{4})/g, "$1 ").trim();
  }

  // Validate expiry date
  function isValidExpiry(value) {
    if (!/^\d{2}\/\d{2}$/.test(value)) {
      return false;
    }

    const [month, year] = value.split("/").map(Number);

    if (month < 1 || month > 12) {
      return false;
    }

    const expiryDate = new Date(
      2000 + year,
      month,
      0,
      23,
      59,
      59
    );

    return expiryDate >= new Date();
  }

  // Field validation
  const errors = {
    cardholder:
      cardholder.trim().length < 3
        ? "Enter a valid cardholder name"
        : "",

    cardNumber:
      !(
        (isAmex && digits.length === 15) ||
        (!isAmex && digits.length === 16)
      )
        ? "Enter a valid card number"
        : !cardType
          ? "Unsupported card type"
          : "",

    expiry:
      !isValidExpiry(expiry)
        ? "Enter a valid future expiry date (MM/YY)"
        : "",

    cvv:
      !new RegExp(`^\\d{${isAmex ? 4 : 3}}$`).test(cvv)
        ? `CVV must contain ${isAmex ? 4 : 3} digits`
        : "",

    amount:
      !amount || Number(amount) <= 0
        ? "Enter an amount greater than zero"
        : ""
  };

  const isFormValid = Object.values(errors).every(
    error => !error
  );

  function showError(field) {
    return touched[field] && errors[field];
  }

  function handleBlur(field) {
    setTouched(previous => ({
      ...previous,
      [field]: true
    }));
  }

  // Submit payment
  async function handleSubmit(event) {
    event.preventDefault();

    setTouched({
      cardholder: true,
      cardNumber: true,
      expiry: true,
      cvv: true,
      amount: true
    });

    if (!isFormValid) {
      return;
    }

    if (
      paymentState.status === "processing" ||
      paymentState.status === "success" ||
      paymentState.attemptCount >= 3
    ) {
      return;
    }

    // Reuse the same ID when retrying
    const currentTransactionId =
      transactionId || crypto.randomUUID();

    if (!transactionId) {
      setTransactionId(currentTransactionId);
    }

    const currentAttempt = paymentState.attemptCount + 1;

    dispatch({
      type: PAYMENT_ACTIONS.START,
      payload: {
        transactionId: currentTransactionId,
        amount,
        currency,
        attemptCount: currentAttempt
      }
    });

    const controller = new AbortController();

    let timedOut = false;

    // Cancel request after 6 seconds
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 6000);

    try {
      const result = await processPayment(
        {
          amount,
          cardNumber: digits,
          transactionId: currentTransactionId
        },
        controller.signal
      );

      clearTimeout(timeoutId);

      if (result.success) {
        dispatch({
          type: PAYMENT_ACTIONS.SUCCESS,
          payload: {
            message: result.message,
            currency
          }
        });
      } else {
        dispatch({
          type: PAYMENT_ACTIONS.FAILURE,
          payload: {
            message:
              currentAttempt === 3
                ? "Payment failed. Maximum 3 attempts reached."
                : result.message,
            currency
          }
        });
      }
    } catch (error) {
      clearTimeout(timeoutId);

      if (timedOut || error.name === "AbortError") {
        dispatch({
          type: PAYMENT_ACTIONS.TIMEOUT,
          payload: {
            message:
              currentAttempt === 3
                ? "Payment timed out. Maximum 3 attempts reached."
                : "Payment timed out. Please try again.",
            currency
          }
        });
      } else {
        dispatch({
          type: PAYMENT_ACTIONS.FAILURE,
          payload: {
            message: "Network error. Please try again.",
            currency
          }
        });
      }
    }
  }

  const retryLimitReached = paymentState.attemptCount >= 3;

  const canRetry =
    paymentState.status === "failed" ||
    paymentState.status === "timeout";

  const currencySymbol = currency === "INR" ? "₹" : "$";

  const maskedNumber = digits
    ? "**** **** **** " + digits.slice(-4)
    : "**** **** **** ****";

  return (
    <div className="container">
      <h1>PayFlow</h1>
      <p className="subtitle">
        Simple and secure payment simulation
      </p>

      <div className="payment-box">
        <h2>Payment Details</h2>

        <form onSubmit={handleSubmit} noValidate>
          <label>Cardholder Name</label>
          <input
            type="text"
            value={cardholder}
            placeholder="Enter cardholder name"
            onChange={e => setCardholder(e.target.value)}
            onBlur={() => handleBlur("cardholder")}
            aria-describedby="cardholder-error"
          />
          <p id="cardholder-error" className="error">
            {showError("cardholder")}
          </p>

          <label>Card Number</label>
          <input
            type="text"
            value={cardNumber}
            placeholder="1234 5678 9012 3456"
            onChange={e =>
              setCardNumber(formatCardNumber(e.target.value))
            }
            onBlur={() => handleBlur("cardNumber")}
            aria-describedby="card-number-error"
          />
          <p id="card-number-error" className="error">
            {showError("cardNumber")}
          </p>

          {cardType && <p>Card Type: {cardType}</p>}

          <label>Expiry Date (MM/YY)</label>
          <input
            type="text"
            value={expiry}
            placeholder="MM/YY"
            maxLength="5"
            onChange={e => {
              let value = e.target.value
                .replace(/\D/g, "")
                .slice(0, 4);

              if (value.length > 2) {
                value =
                  value.slice(0, 2) +
                  "/" +
                  value.slice(2);
              }

              setExpiry(value);
            }}
            onBlur={() => handleBlur("expiry")}
            aria-describedby="expiry-error"
          />
          <p id="expiry-error" className="error">
            {showError("expiry")}
          </p>

          <label>CVV</label>
          <input
            type="password"
            value={cvv}
            placeholder="CVV"
            maxLength={isAmex ? 4 : 3}
            onChange={e =>
              setCvv(e.target.value.replace(/\D/g, ""))
            }
            onBlur={() => handleBlur("cvv")}
            aria-describedby="cvv-error"
          />
          <p id="cvv-error" className="error">
            {showError("cvv")}
          </p>

          <label>Amount</label>

          <div className="amount-row">
            <select
              value={currency}
              onChange={e => setCurrency(e.target.value)}
            >
              <option value="INR">INR ₹</option>
              <option value="USD">USD $</option>
            </select>

            <input
              type="number"
              min="0"
              step="0.01"
              value={amount}
              placeholder="Enter amount"
              onChange={e => setAmount(e.target.value)}
              onBlur={() => handleBlur("amount")}
              aria-describedby="amount-error"
            />
          </div>

          <p id="amount-error" className="error">
            {showError("amount")}
          </p>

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
        </form>

        {/* Live Card Preview */}
        <div className="card-preview">
          <div className="preview-top">
            <strong>{cardType || "BANK CARD"}</strong>
            <span>PayFlow</span>
          </div>

          <h3>
            {cardNumber || "**** **** **** ****"}
          </h3>

          <div className="preview-bottom">
            <span>{cardholder || "CARDHOLDER NAME"}</span>
            <span>{expiry || "MM/YY"}</span>
          </div>
        </div>

        {/* Payment Summary */}
        <div className="payment-summary">
          <h3>Payment Summary</h3>

          <p>Cardholder: {cardholder || "Not entered"}</p>
          <p>Card: {maskedNumber}</p>

          <p>
            Total: {currencySymbol}
            {Number(amount || 0).toFixed(2)}
          </p>
        </div>

        {/* Payment Result */}
        {paymentState.status !== "idle" && (
          <div className="payment-result">
            <h3>
              {paymentState.status === "processing"
                ? "Processing Payment..."
                : paymentState.status === "success"
                  ? "Payment Successful!"
                  : paymentState.status === "timeout"
                    ? "Payment Timeout"
                    : "Payment Failed"}
            </h3>

            <p>{paymentState.message}</p>

            <p>
              Attempt {paymentState.attemptCount} of 3
            </p>

            <p>
              Transaction ID: {paymentState.transactionId}
            </p>

            {retryLimitReached &&
              paymentState.status !== "success" && (
                <p>
                  You have used all 3 attempts.
                  Please contact support.
                </p>
              )}
          </div>
        )}
      </div>

      {/* Transaction History */}
      <TransactionHistory
        transactions={paymentState.history}
      />
    </div>
  );
}

export default App;
