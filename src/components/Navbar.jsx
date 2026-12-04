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
    <nav className="navbar navbar-saffron sticky-top py-2 py-md-3">
      <div className="container d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2 gap-md-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <button
            type="button"
            className="navbar-brand btn btn-link text-decoration-none p-0 mb-0 h1 d-flex align-items-center brand-heading navbar-brand-btn text-dark text-start"
            onClick={() => onSelectView('book')}
          >
            <span className="brand-dot" aria-hidden="true" />
            <span>Saffron &amp; Ember Dining</span>
          </button>

          {currentStaff && (
            <span className="badge rounded-pill role-status-badge px-2 py-1 d-inline-flex d-md-none align-items-center">
              {currentStaff.workerId} &middot; {currentStaff.role}
            </span>
          )}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 ms-md-auto">
          <button
            type="button"
            className={`btn btn-sm px-3 py-2 rounded-pill nav-action-pill flex-fill flex-md-grow-0 ${
              activeView === 'book' ? 'btn-saffron' : 'btn-outline-saffron'
            }`}
            onClick={() => onSelectView('book')}
          >
            Book a Table
          </button>

          {!currentStaff ? (
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm px-3 py-2 rounded-pill nav-action-pill flex-fill flex-md-grow-0"
              onClick={onOpenStaffLogin}
            >
              Staff / Admin View
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`btn btn-sm px-3 py-2 rounded-pill nav-action-pill flex-fill flex-md-grow-0 gap-2 ${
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
                  className={`btn btn-sm px-3 py-2 rounded-pill nav-action-pill flex-fill flex-md-grow-0 ${
                    activeView === 'staff' ? 'btn-saffron' : 'btn-outline-saffron'
                  }`}
                  onClick={() => onSelectView('staff')}
                >
                  Manage Staff
                </button>
              )}

              <span className="badge rounded-pill role-status-badge px-3 py-2 d-none d-md-inline-flex align-items-center">
                {currentStaff.workerId} &middot; {currentStaff.role}
              </span>

              <button
                type="button"
                className="btn btn-outline-secondary btn-sm px-3 py-2 rounded-pill nav-action-pill flex-fill flex-md-grow-0"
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
