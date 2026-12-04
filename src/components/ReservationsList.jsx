import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { formatDateTime } from '../utils/formatDateTime';

function ReservationsList({
  bookings,
  setBookings,
  isFetching,
  errorMessage,
  onRefresh,
}) {
  const [actionError, setActionError] = useState('');
  const [removingKey, setRemovingKey] = useState(null);

  const totalGuests = bookings.reduce(
    (sum, booking) => sum + (Number(booking.party_size) || 0),
    0
  );

  async function handleDeleteBooking(booking) {
    const confirmed = window.confirm(
      `Remove reservation ${booking.booking_ref || ''}?`
    );
    if (!confirmed) {
      return;
    }

    const matchColumn = booking.id ? 'id' : 'booking_ref';
    const matchValue = booking.id ?? booking.booking_ref;

    setActionError('');
    setRemovingKey(matchValue);

    try {
      const { error } = await supabase
        .from('bookings')
        .delete()
        .eq(matchColumn, matchValue);

      if (error) {
        setActionError(error.message);
        return;
      }

      if (typeof setBookings === 'function') {
        setBookings((prev) =>
          prev.filter((item) => item[matchColumn] !== matchValue)
        );
      }
    } catch (error) {
      setActionError(
        error?.message || 'Failed to remove reservation. Please try again.'
      );
    } finally {
      setRemovingKey(null);
    }
  }

  return (
    <div className="card reservations-card bg-white p-3 p-md-4 animate-fade-slide-up animate-delay-1">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 brand-heading fw-bold mb-1">Reservations List</h2>
          <p className="text-secondary small mb-0">
            Showing {bookings.length}{' '}
            {bookings.length === 1 ? 'reservation' : 'reservations'}.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          onClick={onRefresh}
          disabled={isFetching}
        >
          {isFetching ? (
            <>
              <span
                className="spinner-border spinner-border-sm me-1"
                role="status"
                aria-hidden="true"
              />
              Refreshing...
            </>
          ) : (
            'Refresh List'
          )}
        </button>
      </div>

      {/* Compact Summary Bar */}
      <div className="row g-2 g-sm-3 mb-4">
        <div className="col-6">
          <div className="summary-stat-box px-3 py-2 d-flex flex-column flex-sm-row align-items-sm-center justify-content-sm-between gap-1">
            <span className="text-secondary small fw-medium">
              Total Reservations
            </span>
            <span className="fs-5 fw-bold brand-heading text-dark">
              {bookings.length}
            </span>
          </div>
        </div>
        <div className="col-6">
          <div className="summary-stat-box px-3 py-2 d-flex flex-column flex-sm-row align-items-sm-center justify-content-sm-between gap-1">
            <span className="text-secondary small fw-medium">
              Total Expected Guests
            </span>
            <span className="fs-5 fw-bold brand-heading text-dark">
              {totalGuests}
            </span>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="alert alert-danger" role="alert">
          <strong>Error loading reservations:</strong> {errorMessage}
        </div>
      )}

      {actionError && (
        <div
          className="alert alert-danger alert-dismissible fade show"
          role="alert"
        >
          <strong>Error removing reservation:</strong> {actionError}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setActionError('')}
          />
        </div>
      )}

      {isFetching && bookings.length === 0 ? (
        <div className="text-center py-5">
          <div className="spinner-border text-secondary mb-2" role="status">
            <span className="visually-hidden">Loading reservations...</span>
          </div>
          <p className="text-secondary small mb-0">Loading reservations...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-5 px-3 bg-light rounded-3 border">
          <p className="h5 brand-heading text-dark mb-2">No reservations yet</p>
          <p className="text-secondary small mb-0">
            Submitted table bookings will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile & Narrow Viewport Stacked Cards (< 768px) */}
          <div className="d-md-none d-flex flex-column gap-3">
            {bookings.map((booking) => {
              const rowKey = booking.id ?? booking.booking_ref;
              const isRemoving = removingKey === rowKey;

              return (
                <article key={rowKey} className="mobile-record-card p-3">
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <span className="badge badge-ref rounded-pill px-2 py-1">
                      {booking.booking_ref}
                    </span>
                    <span className="badge text-bg-light border text-dark rounded-pill px-2 py-1">
                      {booking.party_size}{' '}
                      {booking.party_size === 1 ? 'guest' : 'guests'}
                    </span>
                  </div>

                  <h3 className="h6 fw-semibold text-dark mb-2">
                    {booking.customer_name}
                  </h3>

                  <dl className="row g-2 small mb-3">
                    <dt className="col-5 text-secondary fw-normal mb-0">
                      Contact
                    </dt>
                    <dd className="col-7 text-dark text-break mb-0">
                      {booking.contact_info}
                    </dd>

                    <dt className="col-5 text-secondary fw-normal mb-0">
                      Seating
                    </dt>
                    <dd className="col-7 text-dark mb-0">
                      {booking.seating_area}
                    </dd>

                    <dt className="col-5 text-secondary fw-normal mb-0">
                      Date &amp; Time
                    </dt>
                    <dd className="col-7 text-dark mb-0">
                      {formatDateTime(booking.booking_datetime)}
                    </dd>

                    <dt className="col-5 text-secondary fw-normal mb-0">
                      Special Requests
                    </dt>
                    <dd className="col-7 text-secondary mb-0">
                      {booking.special_requests || '—'}
                    </dd>
                  </dl>

                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger w-100"
                    disabled={isRemoving}
                    onClick={() => handleDeleteBooking(booking)}
                  >
                    {isRemoving ? 'Removing...' : 'Remove'}
                  </button>
                </article>
              );
            })}
          </div>

          {/* Desktop Table (>= 768px) */}
          <div className="table-responsive d-none d-md-block">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th scope="col">Booking ID</th>
                  <th scope="col">Customer Name</th>
                  <th scope="col">Email or Phone No.</th>
                  <th scope="col">Seating Preference</th>
                  <th scope="col">Party Size</th>
                  <th scope="col">Preferred Date &amp; Time</th>
                  <th scope="col">Special Requests</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => {
                  const rowKey = booking.id ?? booking.booking_ref;
                  const isRemoving = removingKey === rowKey;

                  return (
                    <tr key={rowKey}>
                      <td>
                        <span className="badge badge-ref rounded-pill px-2 py-1">
                          {booking.booking_ref}
                        </span>
                      </td>
                      <td className="fw-medium">{booking.customer_name}</td>
                      <td>{booking.contact_info}</td>
                      <td>{booking.seating_area}</td>
                      <td>
                        {booking.party_size}{' '}
                        {booking.party_size === 1 ? 'guest' : 'guests'}
                      </td>
                      <td className="text-nowrap">
                        {formatDateTime(booking.booking_datetime)}
                      </td>
                      <td className="text-secondary">
                        {booking.special_requests || '—'}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger text-nowrap"
                          disabled={isRemoving}
                          onClick={() => handleDeleteBooking(booking)}
                        >
                          {isRemoving ? 'Removing...' : 'Remove'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default ReservationsList;
