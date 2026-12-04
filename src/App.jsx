import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import WorkerLoginModal from './components/WorkerLoginModal';
import BookingFormCard from './components/BookingFormCard';
import ReservationsList from './components/ReservationsList';
import ManageStaff from './components/ManageStaff';

const STAFF_SESSION_KEY = 'saffron_staff_session';
const ACTIVE_VIEW_KEY = 'saffron_active_view';

function normalizeStaffSession(row) {
  const workerId = (row?.workerId || row?.worker_id || '').trim().toUpperCase();
  const normalizedRole =
    (row?.role || '').trim().toLowerCase() === 'manager' ? 'Manager' : 'Staff';

  return {
    workerId,
    name: (row?.name || row?.full_name || workerId).trim(),
    role: normalizedRole,
  };
}

function normalizeStaffRow(row) {
  const workerId = (row?.worker_id || row?.workerId || '').trim().toUpperCase();
  const normalizedRole =
    (row?.role || '').trim().toLowerCase() === 'manager' ? 'Manager' : 'Staff';

  return {
    ...row,
    worker_id: workerId,
    name: (row?.name || row?.full_name || workerId).trim(),
    role: normalizedRole,
  };
}

function readStoredSession() {
  try {
    const raw = localStorage.getItem(STAFF_SESSION_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.workerId) {
      return null;
    }

    return normalizeStaffSession(parsed);
  } catch {
    return null;
  }
}

function readInitialView(initialStaff) {
  if (!initialStaff) {
    return 'book';
  }

  try {
    const savedView = localStorage.getItem(ACTIVE_VIEW_KEY);
    if (savedView === 'staff') {
      return initialStaff.role === 'Manager' ? 'staff' : 'reservations';
    }
    if (savedView === 'book' || savedView === 'reservations') {
      return savedView;
    }
  } catch {
    // Ignore storage read errors and fall back to reservations
  }

  return 'reservations';
}

function generateBookingRef() {
  const randomDigits = Math.floor(10000 + Math.random() * 90000);
  return `#RES-${randomDigits}`;
}

function App() {
  const [initialSession] = useState(() => readStoredSession());

  // ---------------------------------------------------------------------------
  // React State
  // ---------------------------------------------------------------------------
  const [bookings, setBookings] = useState([]);
  const [isFetchingBookings, setIsFetchingBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState('');

  const [staffList, setStaffList] = useState([]);
  const [isFetchingStaff, setIsFetchingStaff] = useState(false);
  const [staffError, setStaffError] = useState('');

  // Navigation & Auth State (persisted via localStorage)
  const [currentStaff, setCurrentStaff] = useState(initialSession);
  const [activeView, setActiveView] = useState(() =>
    readInitialView(initialSession)
  ); // 'book' | 'reservations' | 'staff'
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // ---------------------------------------------------------------------------
  // Supabase Data & RPC Functions
  // ---------------------------------------------------------------------------

  async function fetchBookings() {
    setIsFetchingBookings(true);
    setBookingsError('');

    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message);
      }

      setBookings(data || []);
    } catch (error) {
      setBookingsError(
        error?.message || 'Failed to load reservations from Supabase.'
      );
    } finally {
      setIsFetchingBookings(false);
    }
  }

  async function createBooking(newBookingData) {
    const payload = {
      booking_ref: generateBookingRef(),
      customer_name: newBookingData.customer_name,
      contact_info: newBookingData.contact_info,
      seating_area: newBookingData.seating_area,
      party_size: newBookingData.party_size,
      booking_datetime: newBookingData.booking_datetime,
      special_requests: newBookingData.special_requests || null,
    };

    const { data, error } = await supabase
      .from('bookings')
      .insert([payload])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    setBookings((prev) => [data, ...prev]);
    return data;
  }

  function requireManagerSession() {
    if (!currentStaff) {
      setActiveView('book');
      throw new Error('Authentication required.');
    }
    if (currentStaff.role !== 'Manager') {
      setActiveView('reservations');
      throw new Error('Unauthorized: Manager access required.');
    }
  }

  async function fetchStaffMembers() {
    if (!currentStaff || currentStaff.role !== 'Manager') {
      setStaffList([]);
      setActiveView(currentStaff ? 'reservations' : 'book');
      return;
    }

    setIsFetchingStaff(true);
    setStaffError('');

    try {
      const { data, error } = await supabase.rpc('get_all_staff', {
        p_caller_id: currentStaff.workerId,
      });

      if (error) {
        throw new Error(error.message);
      }

      setStaffList((data || []).map(normalizeStaffRow));
    } catch (error) {
      setStaffError(
        error?.message || 'Failed to load staff members from Supabase.'
      );
    } finally {
      setIsFetchingStaff(false);
    }
  }

  async function addStaffMember({ workerId, name, role }) {
    requireManagerSession();

    const normalizedId = workerId.trim().toUpperCase();
    const trimmedName = name.trim();

    if (!normalizedId || !trimmedName) {
      throw new Error('Worker ID and Name are required.');
    }

    const { data, error } = await supabase.rpc('add_staff_member', {
      p_caller_id: currentStaff.workerId,
      p_worker_id: normalizedId,
      p_name: trimmedName,
      p_role: role === 'Manager' ? 'Manager' : 'Staff',
    });

    if (error) {
      throw new Error(error.message);
    }

    const createdRow = Array.isArray(data) ? data[0] : data;
    const normalizedMember = normalizeStaffRow(
      createdRow || {
        worker_id: normalizedId,
        name: trimmedName,
        role: role === 'Manager' ? 'Manager' : 'Staff',
      }
    );

    setStaffList((prev) => {
      const filtered = prev.filter(
        (member) => member.worker_id !== normalizedMember.worker_id
      );
      return [...filtered, normalizedMember].sort((a, b) =>
        a.worker_id.localeCompare(b.worker_id)
      );
    });

    return normalizedMember;
  }

  async function removeStaffMember(targetWorkerId) {
    requireManagerSession();

    const normalizedTarget = targetWorkerId.trim().toUpperCase();
    if (normalizedTarget === 'OWNER-001') {
      throw new Error('Cannot remove primary owner account (OWNER-001).');
    }
    if (currentStaff.workerId === normalizedTarget) {
      throw new Error('You cannot remove your own active Worker ID.');
    }

    const { error } = await supabase.rpc('remove_staff_member', {
      p_caller_id: currentStaff.workerId,
      p_target_id: normalizedTarget,
    });

    if (error) {
      throw new Error(error.message);
    }

    setStaffList((prev) =>
      prev.filter((member) => member.worker_id !== normalizedTarget)
    );
  }

  // Sync activeView in localStorage and strictly guard Staff vs Manager views
  useEffect(() => {
    if (activeView === 'staff' && currentStaff?.role !== 'Manager') {
      setActiveView(currentStaff ? 'reservations' : 'book');
      return;
    }

    if (activeView === 'reservations' && !currentStaff) {
      setActiveView('book');
      return;
    }

    try {
      if (currentStaff) {
        localStorage.setItem(ACTIVE_VIEW_KEY, activeView);
      } else {
        localStorage.removeItem(ACTIVE_VIEW_KEY);
      }
    } catch {
      // Ignore storage write errors
    }
  }, [activeView, currentStaff]);

  // Load initial data on mount and re-verify restored localStorage session
  useEffect(() => {
    fetchBookings();

    if (!initialSession) {
      return;
    }

    let isMounted = true;

    async function revalidateStoredSession() {
      const { data, error } = await supabase.rpc('verify_worker_login', {
        p_worker_id: initialSession.workerId,
      });

      if (!isMounted || error) {
        return;
      }

      const verifiedRow = Array.isArray(data) ? data[0] : data;
      if (!verifiedRow) {
        localStorage.removeItem(STAFF_SESSION_KEY);
        localStorage.removeItem(ACTIVE_VIEW_KEY);
        setCurrentStaff(null);
        setStaffList([]);
        setActiveView('book');
        return;
      }

      const refreshedSession = normalizeStaffSession(verifiedRow);
      localStorage.setItem(STAFF_SESSION_KEY, JSON.stringify(refreshedSession));
      setCurrentStaff(refreshedSession);

      if (refreshedSession.role !== 'Manager') {
        setActiveView((prev) => (prev === 'staff' ? 'reservations' : prev));
      } else if (activeView === 'staff') {
        const staffRes = await supabase.rpc('get_all_staff', {
          p_caller_id: refreshedSession.workerId,
        });
        if (isMounted && !staffRes.error) {
          setStaffList((staffRes.data || []).map(normalizeStaffRow));
        }
      }
    }

    revalidateStoredSession();

    return () => {
      isMounted = false;
    };
    // Run once on initial mount to hydrate persisted session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------------------------------------------------------------------------
  // Role & Navigation Handlers
  // ---------------------------------------------------------------------------

  async function handleWorkerLogin(enteredId) {
    const normalizedId = enteredId.trim().toUpperCase();

    const { data, error } = await supabase.rpc('verify_worker_login', {
      p_worker_id: normalizedId,
    });

    if (error) {
      throw new Error(error.message);
    }

    const matchedStaff = Array.isArray(data) ? data[0] : data;
    if (!matchedStaff) {
      throw new Error(
        'Invalid or inactive Worker ID. Please check your ID and try again.'
      );
    }

    const verifiedSession = normalizeStaffSession(matchedStaff);
    localStorage.setItem(STAFF_SESSION_KEY, JSON.stringify(verifiedSession));
    localStorage.setItem(ACTIVE_VIEW_KEY, 'reservations');

    setCurrentStaff(verifiedSession);
    setIsLoginModalOpen(false);
    setActiveView('reservations');
    fetchBookings();
  }

  function handleLogout() {
    localStorage.removeItem(STAFF_SESSION_KEY);
    localStorage.removeItem(ACTIVE_VIEW_KEY);
    setCurrentStaff(null);
    setStaffList([]);
    setStaffError('');
    setActiveView('book');
  }

  function handleSelectView(nextView) {
    if (nextView === 'staff') {
      if (!currentStaff) {
        setActiveView('book');
        return;
      }
      if (currentStaff.role !== 'Manager') {
        setActiveView('reservations');
        return;
      }
    }

    if (nextView === 'reservations' && !currentStaff) {
      setActiveView('book');
      return;
    }

    setActiveView(nextView);

    if (nextView === 'reservations') {
      fetchBookings();
    } else if (nextView === 'staff') {
      fetchStaffMembers();
    }
  }

  const isManager = currentStaff?.role === 'Manager';

  return (
    <div className="d-flex flex-column min-vh-100">
      <Navbar
        currentStaff={currentStaff}
        activeView={activeView}
        totalBookings={bookings.length}
        onSelectView={handleSelectView}
        onOpenStaffLogin={() => setIsLoginModalOpen(true)}
        onLogout={handleLogout}
      />

      <HeroSection activeView={activeView} currentStaff={currentStaff} />

      <main className="container pb-5 px-3 flex-grow-1">
        {activeView === 'book' && (
          <BookingFormCard onCreateBooking={createBooking} />
        )}

        {activeView === 'reservations' && currentStaff && (
          <ReservationsList
            bookings={bookings}
            setBookings={setBookings}
            isFetching={isFetchingBookings}
            errorMessage={bookingsError}
            onRefresh={fetchBookings}
          />
        )}

        {activeView === 'staff' && isManager && (
          <ManageStaff
            staffList={staffList}
            currentStaff={currentStaff}
            isFetching={isFetchingStaff}
            fetchError={staffError}
            onRefresh={fetchStaffMembers}
            onAddStaff={addStaffMember}
            onRemoveStaff={removeStaffMember}
            onUnauthorizedRedirect={() => setActiveView('reservations')}
          />
        )}
      </main>

      <footer className="text-center text-secondary small py-3 border-top bg-white">
        Saffron &amp; Ember Dining &bull; Table Reservations
      </footer>

      <WorkerLoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLogin={handleWorkerLogin}
      />
    </div>
  );
}

export default App;
