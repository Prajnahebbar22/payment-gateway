// Simulates payment processing

export const processPayment = async ({ amount, cardNumber }) => {

  // Simulate a network delay of 1.5 seconds
  await new Promise((resolve) => setTimeout(resolve, 1500));

  const numericAmount = Number(amount);

  // Check amount
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return {
      success: false,
      message: "Invalid payment amount"
    };
  }

  // Remove spaces from card number
  const cleanCardNumber = cardNumber.replace(/\s/g, "");

  // Simulate a declined card
  if (cleanCardNumber.endsWith("0000")) {
    return {
      success: false,
      message: "Payment declined. Please try another card."
    };
  }

  // Simulate successful payment
  return {
    success: true,
    message: "Payment successful!",
    transactionId: `TXN-${Date.now()}`,
    amount: numericAmount
  };
};