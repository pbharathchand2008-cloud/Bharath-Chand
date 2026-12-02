import { useState } from 'react';
import { formatDateTime, getCurrentLocalDateTimeMin } from '../utils/formatDateTime';

const SEATING_OPTIONS = [
  'Indoor Dining',
  'Outdoor Patio',
  'Window Booth',
  'Private Dining',
];

const INITIAL_FORM_DATA = {
  customerName: '',
  contactInfo: '',
  seatingPreference: 'Indoor Dining',
  partySize: 2,
  dateTime: '',
  specialRequests: '',
};

/**
 * Validates that the contact field contains either a valid email address
 * or a phone number with 7 to 15 digits.
 */
function isValidEmailOrPhone(value) {
  const trimmed = value.trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (emailPattern.test(trimmed)) {
    return true;
  }

  const phonePattern = /^\+?[0-9\s\-().]{7,20}$/;
  const digitsOnly = trimmed.replace(/\D/g, '');
  return (
    phonePattern.test(trimmed) &&
    digitsOnly.length >= 7 &&
    digitsOnly.length <= 15
  );
}

function BookingFormCard({ onCreateBooking }) {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  }

  function validateForm() {
    const errors = {};

    if (!formData.customerName.trim()) {
      errors.customerName = 'Customer name is required.';
    }

    if (!formData.contactInfo.trim()) {
      errors.contactInfo = 'Email or phone number is required.';
    } else if (!isValidEmailOrPhone(formData.contactInfo)) {
      errors.contactInfo =
        'Please enter a valid email address or phone number (7–15 digits).';
    }

    const parsedPartySize = Number(formData.partySize);
    if (
      formData.partySize === '' ||
      !Number.isInteger(parsedPartySize) ||
      parsedPartySize < 1 ||
      parsedPartySize > 10
    ) {
      errors.partySize = 'Party size must be between 1 and 10 guests.';
    }

    if (!formData.dateTime) {
      errors.dateTime = 'Preferred date and time are required.';
    } else {
      const selectedDate = new Date(formData.dateTime);
      const now = new Date();
      if (Number.isNaN(selectedDate.getTime()) || selectedDate <= now) {
        errors.dateTime = 'Please select a future date and time.';
      }
    }

    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage('Please fix the highlighted fields before submitting.');
      return;
    }

    setFieldErrors({});
    setIsLoading(true);

    try {
      const createdBooking = await onCreateBooking({
        customer_name: formData.customerName.trim(),
        contact_info: formData.contactInfo.trim(),
        seating_area: formData.seatingPreference,
        party_size: Number(formData.partySize),
        booking_datetime: formData.dateTime,
        special_requests: formData.specialRequests.trim(),
      });

      setConfirmedBooking(createdBooking);
      setFormData(INITIAL_FORM_DATA);
    } catch (error) {
      setErrorMessage(
        error?.message || 'Unable to complete your reservation. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleBookAnother() {
    setConfirmedBooking(null);
    setErrorMessage('');
    setFieldErrors({});
    setFormData(INITIAL_FORM_DATA);
  }

  if (confirmedBooking) {
    return (
      <div className="card booking-card mx-auto p-4 p-md-5 animate-fade-slide-up">
        <div className="text-center mb-4">
          <div
            className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success-subtle text-success mb-3"
            style={{ width: '56px', height: '56px', fontSize: '1.5rem' }}
            aria-hidden="true"
          >
            &#10003;
          </div>
          <h2 className="h3 brand-heading fw-bold mb-2">Reservation Confirmed</h2>
          <p className="text-secondary mb-2">
            We look forward to hosting you at Saffron &amp; Ember Dining.
          </p>
          <span className="badge badge-ref fs-6 px-3 py-2 rounded-pill">
            {confirmedBooking.booking_ref}
          </span>
        </div>

        <div className="bg-light rounded-3 p-3 p-md-4 mb-4 border">
          <h3 className="h6 text-uppercase text-secondary fw-semibold mb-3">
            Booking Summary
          </h3>
          <dl className="row mb-0 small">
            <dt className="col-5 text-secondary">Guest Name</dt>
            <dd className="col-7 fw-medium">{confirmedBooking.customer_name}</dd>

            <dt className="col-5 text-secondary">Email or Phone No.</dt>
            <dd className="col-7">{confirmedBooking.contact_info}</dd>

            <dt className="col-5 text-secondary">Seating Preference</dt>
            <dd className="col-7">{confirmedBooking.seating_area}</dd>

            <dt className="col-5 text-secondary">Party Size</dt>
            <dd className="col-7">
              {confirmedBooking.party_size}{' '}
              {confirmedBooking.party_size === 1 ? 'Guest' : 'Guests'}
            </dd>

            <dt className="col-5 text-secondary">Date &amp; Time</dt>
            <dd className="col-7">
              {formatDateTime(confirmedBooking.booking_datetime)}
            </dd>

            <dt className="col-5 text-secondary mb-0">Special Requests</dt>
            <dd className="col-7 mb-0">
              {confirmedBooking.special_requests || 'None'}
            </dd>
          </dl>
        </div>

        <button
          type="button"
          className="btn btn-saffron w-100 py-2"
          onClick={handleBookAnother}
        >
          Book Another Table
        </button>
      </div>
    );
  }

  return (
    <div className="card booking-card mx-auto p-4 p-md-5 animate-fade-slide-up animate-delay-1">
      <div className="mb-4">
        <h2 className="h4 brand-heading fw-bold mb-1">Book a Table</h2>
        <p className="text-secondary small mb-0">
          Complete the form below to reserve your table.
        </p>
      </div>

      {errorMessage && (
        <div
          className="alert alert-danger alert-dismissible fade show"
          role="alert"
        >
          <strong>Unable to submit:</strong> {errorMessage}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setErrorMessage('')}
          />
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-3">
          <label htmlFor="customerName" className="form-label fw-medium">
            Customer Name <span className="text-danger">*</span>
          </label>
          <input
            id="customerName"
            name="customerName"
            type="text"
            className={`form-control ${fieldErrors.customerName ? 'is-invalid' : ''}`}
            placeholder="Enter your full name"
            value={formData.customerName}
            onChange={handleChange}
            required
          />
          {fieldErrors.customerName && (
            <div className="invalid-feedback">{fieldErrors.customerName}</div>
          )}
        </div>

        <div className="mb-3">
          <label htmlFor="contactInfo" className="form-label fw-medium">
            Email or Phone No. <span className="text-danger">*</span>
          </label>
          <input
            id="contactInfo"
            name="contactInfo"
            type="text"
            className={`form-control ${fieldErrors.contactInfo ? 'is-invalid' : ''}`}
            placeholder="Enter your email or phone number"
            value={formData.contactInfo}
            onChange={handleChange}
            required
          />
          {fieldErrors.contactInfo && (
            <div className="invalid-feedback">{fieldErrors.contactInfo}</div>
          )}
        </div>

        <div className="row g-3 mb-3">
          <div className="col-sm-7">
            <label htmlFor="seatingPreference" className="form-label fw-medium">
              Seating Preference
            </label>
            <select
              id="seatingPreference"
              name="seatingPreference"
              className="form-select"
              value={formData.seatingPreference}
              onChange={handleChange}
            >
              {SEATING_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="col-sm-5">
            <label htmlFor="partySize" className="form-label fw-medium">
              Party Size
            </label>
            <input
              id="partySize"
              name="partySize"
              type="number"
              min="1"
              max="10"
              className={`form-control ${fieldErrors.partySize ? 'is-invalid' : ''}`}
              value={formData.partySize}
              onChange={handleChange}
            />
            {fieldErrors.partySize && (
              <div className="invalid-feedback">{fieldErrors.partySize}</div>
            )}
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="dateTime" className="form-label fw-medium">
            Preferred Date &amp; Time <span className="text-danger">*</span>
          </label>
          <input
            id="dateTime"
            name="dateTime"
            type="datetime-local"
            min={getCurrentLocalDateTimeMin()}
            className={`form-control ${fieldErrors.dateTime ? 'is-invalid' : ''}`}
            value={formData.dateTime}
            onChange={handleChange}
            required
          />
          {fieldErrors.dateTime && (
            <div className="invalid-feedback">{fieldErrors.dateTime}</div>
          )}
        </div>

        <div className="mb-4">
          <label htmlFor="specialRequests" className="form-label fw-medium">
            Special Requests{' '}
            <span className="text-secondary fw-normal">(optional)</span>
          </label>
          <textarea
            id="specialRequests"
            name="specialRequests"
            rows="3"
            className="form-control"
            placeholder="Enter any special requests (optional)"
            value={formData.specialRequests}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          className="btn btn-saffron w-100 py-2 fs-6"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden="true"
              />
              Confirming Reservation...
            </>
          ) : (
            'Confirm Table Reservation'
          )}
        </button>
      </form>
    </div>
  );
}

export default BookingFormCard;
