const Stripe = require('stripe');
const db = require('../config/db');
const {
  createInAppNotification,
  sendUserEmailNotification
} = require('../services/notificationService');

const getStripeClient = () => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !key.startsWith('sk_')) {
    return null;
  }

  return new Stripe(key, {
    apiVersion: '2024-06-20'
  });
};

const finalizePaymentBySessionId = async (sessionId, paymentIntentId, expectedStudentId = null) => {
  let paymentContext = null;

  await db.query('BEGIN');

  try {
    const paymentQuery = `
      SELECT sp.*, s.user_id
      FROM public.student_payments sp
      JOIN public.students s ON s.id = sp.student_id
      WHERE sp.checkout_session_id = $1
      ${expectedStudentId ? 'AND sp.student_id = $2' : ''}
      FOR UPDATE
    `;

    const paymentResult = expectedStudentId
      ? await db.query(paymentQuery, [sessionId, expectedStudentId])
      : await db.query(paymentQuery, [sessionId]);

    if (paymentResult.rows.length === 0) {
      await db.query('ROLLBACK');
      return;
    }

    const payment = paymentResult.rows[0];
    paymentContext = payment;

    if (payment.status === 'paid') {
      await db.query('ROLLBACK');
      return;
    }

    await db.query(
      `
        UPDATE public.student_payments
        SET status = 'paid',
            paid_at = NOW(),
            provider_payment_id = COALESCE($2, provider_payment_id),
            updated_at = NOW()
        WHERE id = $1
      `,
      [payment.id, paymentIntentId || null]
    );

    await db.query(
      `
        INSERT INTO public.enrollments (student_id, course_offering_id, status)
        VALUES ($1, $2, 'active')
        ON CONFLICT (student_id, course_offering_id)
        DO NOTHING
      `,
      [payment.student_id, payment.course_offering_id]
    );

    await db.query(
      `
        UPDATE public.students
        SET is_paid = true
        WHERE id = $1
      `,
      [payment.student_id]
    );

    await db.query(
      `
        UPDATE public.users
        SET sign_up_status = 'paid'
        WHERE id = $1
      `,
      [payment.user_id]
    );

    await db.query('COMMIT');

    if (paymentContext?.user_id) {
      try {
        const userResult = await db.query(
          'SELECT id, email, first_name FROM public.users WHERE id = $1 LIMIT 1',
          [paymentContext.user_id]
        );

        const user = userResult.rows[0];
        if (user) {
          const title = 'Payment successful';
          const message = 'Your enrollment payment was received successfully. Your account now has paid access.';

          await createInAppNotification({
            userId: user.id,
            title,
            message,
            type: 'success'
          });

          await sendUserEmailNotification({
            userId: user.id,
            to: user.email,
            systemSettingKey: 'payment_notifications',
            userPreferenceKey: 'email_notifications',
            subject: 'Educatta: Payment Confirmation',
            text: `Hi ${user.first_name || 'there'},\n\n${message}\n\nRegards,\nEducatta Team`,
            html: `<p>Hi ${user.first_name || 'there'},</p><p>${message}</p><p>Regards,<br/><strong>Educatta Team</strong></p>`
          });
        }
      } catch (notificationError) {
        console.warn('Payment notification issue:', notificationError.message);
      }
    }
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
};

const stripeWebhook = async (req, res) => {
  try {
    const stripe = getStripeClient();

    if (!stripe) {
      return res.status(500).json({ message: 'Stripe is not configured' });
    }

    const signature = req.headers['stripe-signature'];

    if (!signature || !process.env.STRIPE_WEBHOOK_SECRET) {
      return res.status(400).json({ message: 'Missing Stripe webhook signature configuration' });
    }

    let event;

    try {
      event = stripe.webhooks.constructEvent(req.body, signature, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (error) {
      console.error('Invalid Stripe signature:', error.message);
      return res.status(400).send(`Webhook Error: ${error.message}`);
    }

    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object;

      if (session && session.id && session.payment_status === 'paid') {
        await finalizePaymentBySessionId(session.id, session.payment_intent);
      }
    }

    return res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook handler error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  stripeWebhook,
  finalizePaymentBySessionId
};
