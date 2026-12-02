function Navbar({
  currentStaff,
  activeView,
  totalBookings,
  onSelectView,
  onOpenStaffLogin,
  onLogout,
}) {
  const isManager = currentStaff?.role === 'Manager';

  return (
    <nav className="navbar navbar-expand-md navbar-saffron sticky-top py-3">
      <div className="container">
        <button
          type="button"
          className="navbar-brand btn btn-link text-decoration-none p-0 mb-0 h1 d-flex align-items-center brand-heading fs-4 text-dark"
          onClick={() => onSelectView('book')}
        >
          <span className="brand-dot" aria-hidden="true" />
          Saffron &amp; Ember Dining
        </button>

        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
          <button
            type="button"
            className={`btn btn-sm px-3 py-2 rounded-pill ${
              activeView === 'book' ? 'btn-saffron' : 'btn-outline-saffron'
            }`}
            onClick={() => onSelectView('book')}
          >
            Book a Table
          </button>

          {!currentStaff ? (
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm px-3 py-2 rounded-pill"
              onClick={onOpenStaffLogin}
            >
              Staff / Admin View
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`btn btn-sm px-3 py-2 rounded-pill d-flex align-items-center gap-2 ${
                  activeView === 'reservations'
                    ? 'btn-saffron'
                    : 'btn-outline-saffron'
                }`}
                onClick={() => onSelectView('reservations')}
              >
                <span>Reservations List</span>
                <span
                  className={`badge rounded-pill ${
                    activeView === 'reservations'
                      ? 'bg-light text-dark'
                      : 'bg-secondary-subtle text-dark'
                  }`}
                >
                  {totalBookings}
                </span>
              </button>

              {isManager && (
                <button
                  type="button"
                  className={`btn btn-sm px-3 py-2 rounded-pill ${
                    activeView === 'staff' ? 'btn-saffron' : 'btn-outline-saffron'
                  }`}
                  onClick={() => onSelectView('staff')}
                >
                  Manage Staff
                </button>
              )}

              <span className="badge text-bg-light border text-secondary px-2 py-2 d-none d-lg-inline-flex align-items-center">
                {currentStaff.worker_id} &middot; {currentStaff.role}
              </span>

              <button
                type="button"
                className="btn btn-outline-secondary btn-sm px-3 py-2 rounded-pill"
                onClick={onLogout}
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
