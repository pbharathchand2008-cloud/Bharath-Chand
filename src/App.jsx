import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import WorkerLoginModal from './components/WorkerLoginModal';
import BookingFormCard from './components/BookingFormCard';
import ReservationsList from './components/ReservationsList';
import ManageStaff from './components/ManageStaff';

function normalizeStaffRecord(row) {
  const normalizedRole =
    (row.role || '').trim().toLowerCase() === 'manager' ? 'Manager' : 'Staff';

  return {
    ...row,
    worker_id: (row.worker_id || '').trim().toUpperCase(),
    name: row.name || row.full_name || row.worker_id,
    role: normalizedRole,
  };
}

function generateBookingRef() {
  const randomDigits = Math.floor(10000 + Math.random() * 90000);
  return `#RES-${randomDigits}`;
}

function App() {
  // ---------------------------------------------------------------------------
  // React State
  // ---------------------------------------------------------------------------
  const [bookings, setBookings] = useState([]);
  const [isFetchingBookings, setIsFetchingBookings] = useState(false);
  const [bookingsError, setBookingsError] = useState('');

  const [staffList, setStaffList] = useState([]);
  const [isFetchingStaff, setIsFetchingStaff] = useState(false);
  const [staffError, setStaffError] = useState('');

  // Navigation & Auth State
  const [activeView, setActiveView] = useState('book'); // 'book' | 'reservations' | 'staff'
  const [currentStaff, setCurrentStaff] = useState(null); // null | { worker_id, name, role, ... }
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // ---------------------------------------------------------------------------
  // Supabase Data Functions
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

  async function fetchStaffMembers() {
    setIsFetchingStaff(true);
    setStaffError('');

    try {
      const { data, error } = await supabase
        .from('staff_members')
        .select('*')
        .eq('is_active', true)
        .order('worker_id', { ascending: true });

      if (error) {
        throw new Error(error.message);
      }

      setStaffList((data || []).map(normalizeStaffRecord));
    } catch (error) {
      setStaffError(
        error?.message || 'Failed to load staff members from Supabase.'
      );
    } finally {
      setIsFetchingStaff(false);
    }
  }

  async function addStaffMember({ workerId, name, role }) {
    const normalizedId = workerId.trim().toUpperCase();
    const trimmedName = name.trim();

    if (!normalizedId || !trimmedName) {
      throw new Error('Worker ID and Name are required.');
    }

    const { data, error } = await supabase
      .from('staff_members')
      .insert([
        {
          worker_id: normalizedId,
          name: trimmedName,
          role: role === 'Manager' ? 'Manager' : 'Staff',
          is_active: true,
        },
      ])
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const normalizedMember = normalizeStaffRecord(data);
    setStaffList((prev) => [...prev, normalizedMember]);
    return normalizedMember;
  }

  async function removeStaffMember(workerId) {
    if (currentStaff && currentStaff.worker_id === workerId) {
      throw new Error('You cannot remove your own active Worker ID.');
    }

    const { error } = await supabase
      .from('staff_members')
      .delete()
      .eq('worker_id', workerId);

    if (error) {
      throw new Error(error.message);
    }

    setStaffList((prev) =>
      prev.filter((member) => member.worker_id !== workerId)
    );
  }

  // Load bookings on mount when needed / initial render
  useEffect(() => {
    fetchBookings();
  }, []);

  // ---------------------------------------------------------------------------
  // Role & Navigation Handlers
  // ---------------------------------------------------------------------------

  async function handleWorkerLogin(enteredId) {
    const normalizedId = enteredId.trim().toUpperCase();

    const { data, error } = await supabase
      .from('staff_members')
      .select('*')
      .eq('worker_id', normalizedId)
      .eq('is_active', true)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        throw new Error(
          'Invalid or inactive Worker ID. Please check your ID and try again.'
        );
      }
      throw new Error(error.message);
    }

    if (!data) {
      throw new Error(
        'Invalid or inactive Worker ID. Please check your ID and try again.'
      );
    }

    const verifiedStaff = normalizeStaffRecord(data);
    setCurrentStaff(verifiedStaff);
    setIsLoginModalOpen(false);
    setActiveView('reservations');
    fetchBookings();
  }

  function handleLogout() {
    setCurrentStaff(null);
    setActiveView('book');
  }

  function handleSelectView(nextView) {
    if (nextView === 'staff' && currentStaff?.role !== 'Manager') {
      return;
    }
    if (nextView === 'reservations' && !currentStaff) {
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
