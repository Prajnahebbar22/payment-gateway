
function wait(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      const error = new Error("Request aborted");
      error.name = "AbortError";
      reject(error);
      return;
    }

    const timer = setTimeout(resolve, milliseconds);

    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);

        const error = new Error("Request aborted");
        error.name = "AbortError";
        reject(error);
      },
      { once: true }
    );
  });
}

export async function processPayment(
  { amount, cardNumber, transactionId },
  signal
) {
  // Randomly choose the gateway outcome
  const random = Math.random();

  if (random < 0.60) {
    // 60% chance of success
    await wait(2000, signal);

    return {
      success: true,
      message: "Payment successful!",
      transactionId,
      amount: Number(amount)
    };
  }

  if (random < 0.85) {
    // 25% chance of failure
    await wait(2000, signal);

    return {
      success: false,
      message: "Payment declined: Insufficient funds.",
      transactionId,
      amount: Number(amount)
    };
  }

  // 15% chance of a delayed response
  // Frontend will cancel this after 6 seconds.
  await wait(8000, signal);

  return {
    success: false,
    message: "Payment response delayed.",
    transactionId,
    amount: Number(amount)
  };
}
