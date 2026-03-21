import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import '../styles/StudentPayment.css';

const PAYMENT_CONFIRMATION_POLL_MS = 2000;
const PAYMENT_CONFIRMATION_MAX_ATTEMPTS = 30;

const StudentPayment = () => {
  const navigate = useNavigate();
  const checkoutSessionId = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('session_id') || '';
  }, []);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [offerings, setOfferings] = useState([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState('');
  const [signUpStatus, setSignUpStatus] = useState(localStorage.getItem('studentStatus') || 'pending');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [confirmingPayment, setConfirmingPayment] = useState(false);

  const applyStatusUpdate = useCallback((nextStatus) => {
    setSignUpStatus(nextStatus);
    localStorage.setItem('studentStatus', nextStatus);
  }, []);

  const fetchPaymentStatus = useCallback(async () => {
    const refreshed = await api.get('/students/payment/status', {
      params: checkoutSessionId ? { session_id: checkoutSessionId } : {}
    });
    const refreshedStatus = refreshed.data?.sign_up_status || 'pending';
    const latestPayment = refreshed.data?.latest_payment || null;

    applyStatusUpdate(refreshedStatus);

    return {
      status: refreshedStatus,
      latestPayment
    };
  }, [applyStatusUpdate, checkoutSessionId]);

  const pollForPaymentConfirmation = useCallback(async () => {
    setConfirmingPayment(true);

    try {
      for (let attempt = 1; attempt <= PAYMENT_CONFIRMATION_MAX_ATTEMPTS; attempt += 1) {
        if (attempt > 1) {
          // Give Stripe webhook processing time before the next check.
          await new Promise((resolve) => setTimeout(resolve, PAYMENT_CONFIRMATION_POLL_MS));
        }

        const { status, latestPayment } = await fetchPaymentStatus();

        if (status === 'paid' || status === 'active' || latestPayment?.status === 'paid') {
          setSuccessMessage('Payment successful. Your dashboard access is unlocked.');
          setError('');
          return true;
        }
      }

      setError('Payment was received, but confirmation is taking longer than expected. Click "Check payment status" in a few seconds.');
      return false;
    } catch (refreshError) {
      console.error('Error polling payment status:', refreshError);
      setError('Unable to confirm payment right now. Please click "Check payment status" to retry.');
      return false;
    } finally {
      setConfirmingPayment(false);
    }
  }, [fetchPaymentStatus]);

  const handleCheckPaymentStatus = async () => {
    setError('');

    try {
      setConfirmingPayment(true);
      const { status, latestPayment } = await fetchPaymentStatus();

      if (status === 'paid' || status === 'active' || latestPayment?.status === 'paid') {
        setSuccessMessage('Payment successful. Your dashboard access is unlocked.');
      } else {
        setSuccessMessage('Payment is still being confirmed. We will unlock access as soon as verification completes.');
      }
    } catch (statusError) {
      console.error('Error checking payment status:', statusError);
      setError('Could not refresh payment status. Please try again.');
    } finally {
      setConfirmingPayment(false);
    }
  };

  useEffect(() => {
    const loadPaymentData = async () => {
      try {
        const [optionsResponse, statusResponse] = await Promise.all([
          api.get('/students/payment/options'),
          api.get('/students/payment/status')
        ]);

        const optionsData = optionsResponse.data || {};
        const statusData = statusResponse.data || {};

        setOfferings(Array.isArray(optionsData.offerings) ? optionsData.offerings : []);

        const currentStatus = statusData.sign_up_status || optionsData.sign_up_status || 'pending';
        applyStatusUpdate(currentStatus);

        const searchParams = new URLSearchParams(window.location.search);
        const checkoutResult = searchParams.get('checkout');

        if (checkoutResult === 'cancel') {
          setError('Payment was cancelled. You can try again anytime.');
        }

        if (statusData.latest_payment && statusData.latest_payment.status === 'paid') {
          setSuccessMessage('Payment already completed. Your dashboard access is unlocked.');
        } else if (checkoutResult === 'success') {
          setSuccessMessage('Payment received. We are confirming your enrollment now. Refreshing status...');
          pollForPaymentConfirmation();
        }
      } catch (err) {
        console.error('Error loading payment data:', err);
        setError(err.response?.data?.message || 'Failed to load payment information');
      } finally {
        setLoading(false);
      }
    };

    loadPaymentData();
  }, [applyStatusUpdate, pollForPaymentConfirmation]);

  const selectedOffering = useMemo(
    () => offerings.find((item) => String(item.id) === String(selectedOfferingId)),
    [offerings, selectedOfferingId]
  );

  const handlePayNow = async () => {
    if (!selectedOfferingId) {
      setError('Please select a course to continue.');
      return;
    }

    setError('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const paymentIntentResponse = await api.post('/students/payment/intent', {
        course_offering_id: Number(selectedOfferingId)
      });

      const checkoutUrl = paymentIntentResponse?.data?.checkout_url;

      if (!checkoutUrl) {
        throw new Error('Checkout session was not created');
      }

      window.location.href = checkoutUrl;
    } catch (err) {
      console.error('Payment failed:', err);
      setError(err.response?.data?.message || err.message || 'Payment failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="student-payment-page">
        <div className="student-payment-card">
          <h2>Loading payment options...</h2>
        </div>
      </div>
    );
  }

  if (signUpStatus === 'paid' || signUpStatus === 'active') {
    return (
      <div className="student-payment-page">
        <div className="student-payment-card success">
          <h2>Payment completed</h2>
          <p>You already have full access to your student dashboard.</p>
          <button className="payment-primary-btn" onClick={() => navigate('/student/dashboard')}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="student-payment-page">
      <div className="student-payment-card">
        <h1>Complete Enrollment Payment</h1>
        <p>
          Your second interview is approved. Choose your course and complete the fee payment
          to unlock full dashboard access.
        </p>

        {error ? <div className="payment-alert error">{error}</div> : null}
        {successMessage ? <div className="payment-alert success">{successMessage}</div> : null}

        <div className="payment-alert success">
          Review your saved registration and profile details before checkout if anything needs to change.
          <div className="payment-actions payment-actions-inline">
            <button
              className="payment-secondary-btn"
              onClick={() => navigate('/student/account')}
              disabled={submitting || confirmingPayment}
            >
              View saved details
            </button>
            <button
              className="payment-secondary-btn"
              onClick={() => navigate('/student/complete-profile')}
              disabled={submitting || confirmingPayment}
            >
              Edit profile
            </button>
          </div>
        </div>

        <div className="payment-field">
          <label htmlFor="courseOffering">Select Course</label>
          <select
            id="courseOffering"
            value={selectedOfferingId}
            onChange={(event) => setSelectedOfferingId(event.target.value)}
            disabled={submitting}
          >
            <option value="">Select a course offering</option>
            {offerings
              .filter((offering) => !offering.already_paid && !offering.already_enrolled)
              .map((offering) => (
                <option key={offering.id} value={offering.id}>
                  {offering.title} ({offering.code}) - {offering.currency || 'AUD'} {offering.enrollment_fee}
                </option>
              ))}
          </select>
        </div>

        {selectedOffering ? (
          <div className="payment-summary">
            <h3>Payment Summary</h3>
            <div className="summary-row">
              <span>Course</span>
              <strong>{selectedOffering.title} ({selectedOffering.code})</strong>
            </div>
            <div className="summary-row">
              <span>Term</span>
              <strong>{selectedOffering.term} {selectedOffering.academic_year}</strong>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <strong>{selectedOffering.currency || 'AUD'} {selectedOffering.enrollment_fee}</strong>
            </div>
          </div>
        ) : null}

        <div className="payment-actions">
          <button
            className="payment-primary-btn"
            onClick={handlePayNow}
            disabled={submitting || confirmingPayment || !selectedOfferingId}
          >
            {submitting ? 'Processing Payment...' : 'Pay & Enroll'}
          </button>
          <button
            className="payment-secondary-btn"
            onClick={handleCheckPaymentStatus}
            disabled={submitting || confirmingPayment}
          >
            {confirmingPayment ? 'Checking...' : 'Check payment status'}
          </button>
          <button
            className="payment-secondary-btn"
            onClick={() => navigate('/student/account')}
            disabled={submitting || confirmingPayment}
          >
            View account details
          </button>
        </div>

        <p className="payment-note">
          You will be redirected to secure Stripe Checkout to complete this payment.
        </p>
      </div>
    </div>
  );
};

export default StudentPayment;
