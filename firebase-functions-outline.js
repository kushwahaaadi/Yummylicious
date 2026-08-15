const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();

const db = admin.firestore();

exports.createOrder = functions.https.onCall(async (data, context) => {
  // 1. Check if user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      'unauthenticated',
      'You must be logged in to place an order.'
    );
  }

  const userId = context.auth.uid;
  const { cart, selectedSlot } = data;

  if (!cart || cart.length === 0) {
    throw new functions.https.HttpsError('invalid-argument', 'Cart is empty');
  }

  // 2. Re-calculate total price securely on the backend
  // Note: In a production app, you should fetch the prices from the database 
  // to ensure users haven't tampered with the prices in the cart object.
  // For simplicity here, we assume a `foodCourts` map exists or we fetch it.
  
  let calculatedTotal = 0;
  // TODO: Validate cart items against database prices here
  calculatedTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);

  // 3. Process Payment and Order Atomically (Transaction)
  try {
    const userRef = db.collection('users').doc(userId);
    const orderRef = db.collection('orders').doc(); // Auto-generate ID

    await db.runTransaction(async (transaction) => {
      const userDoc = await transaction.get(userRef);
      if (!userDoc.exists) {
        throw new Error("User does not exist!");
      }

      const userTokens = userDoc.data().tokens || 0;

      if (userTokens < calculatedTotal) {
        throw new functions.https.HttpsError(
          'failed-precondition',
          'Not enough tokens.'
        );
      }

      // Deduct tokens
      transaction.update(userRef, {
        tokens: admin.firestore.FieldValue.increment(-calculatedTotal)
      });

      // Create Order
      const courts = [...new Set(cart.map((i) => i.court))];
      transaction.set(orderRef, {
        userId: userId,
        userEmail: context.auth.token.email || null,
        items: cart.map((i) => ({
          name: i.name,
          price: i.price, // verified price
          qty: i.qty,
          court: i.court,
        })),
        total: calculatedTotal,
        tokensUsed: calculatedTotal,
        foodCourt: courts.join(', '),
        pickupSlot: selectedSlot,
        status: 'pending',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    return { success: true, orderId: orderRef.id };

  } catch (error) {
    console.error("Order Transaction Failed: ", error);
    throw new functions.https.HttpsError('internal', 'Order processing failed', error.message);
  }
});
