function HeroSection({ activeView, currentStaff }) {
  let title = 'Welcome to Saffron & Ember Dining';
  let subtitle =
    'Reserve your table for an evening of slow-roasted flavors, warm hospitality, and curated seasonal plates.';

  if (activeView === 'reservations' && currentStaff) {
    title = 'Reservations List';
    subtitle = `Signed in as ${currentStaff.name} (${currentStaff.role}) — review incoming table reservations.`;
  } else if (activeView === 'staff' && currentStaff) {
    title = 'Manage Staff';
    subtitle =
      'Add or remove authorized Worker IDs for front-of-house staff and restaurant managers.';
  }

  return (
    <header className="text-center pt-5 pb-4 px-3 animate-fade-slide-up">
      <div className="container" style={{ maxWidth: '720px' }}>
        <span className="badge rounded-pill text-bg-light border px-3 py-2 mb-3 text-uppercase fw-semibold">
          Wood-Fired Kitchen &amp; Spice Lounge
        </span>
        <h1 className="display-5 fw-bold brand-heading mb-3">{title}</h1>
        <p className="lead text-secondary mb-0">{subtitle}</p>
      </div>
    </header>
  );
}

export default HeroSection;
