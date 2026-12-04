import { useEffect, useState } from 'react';

const INITIAL_STAFF_FORM = {
  workerId: '',
  name: '',
  role: 'Staff',
};

function ManageStaff({
  staffList,
  currentStaff,
  isFetching,
  fetchError,
  onRefresh,
  onAddStaff,
  onRemoveStaff,
  onUnauthorizedRedirect,
}) {
  const [formData, setFormData] = useState(INITIAL_STAFF_FORM);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [removingWorkerId, setRemovingWorkerId] = useState('');

  const isManager = currentStaff?.role === 'Manager';

  useEffect(() => {
    if (!isManager && typeof onUnauthorizedRedirect === 'function') {
      onUnauthorizedRedirect();
    }
  }, [isManager, onUnauthorizedRedirect]);

  if (!isManager) {
    return null;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errorMessage) setErrorMessage('');
    if (successMessage) setSuccessMessage('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!formData.workerId.trim() || !formData.name.trim()) {
      setErrorMessage('Worker ID and Staff Name are required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const added = await onAddStaff(formData);
      setSuccessMessage(
        `Added ${added.name} (${added.worker_id}) as ${added.role}.`
      );
      setFormData(INITIAL_STAFF_FORM);
    } catch (error) {
      setErrorMessage(error?.message || 'Unable to add staff member.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemove(workerId) {
    setErrorMessage('');
    setSuccessMessage('');
    setRemovingWorkerId(workerId);

    try {
      await onRemoveStaff(workerId);
      setSuccessMessage(`Removed Worker ID ${workerId}.`);
    } catch (error) {
      setErrorMessage(error?.message || 'Unable to remove staff member.');
    } finally {
      setRemovingWorkerId('');
    }
  }

  return (
    <div className="row g-3 g-md-4 animate-fade-slide-up animate-delay-1">
      <div className="col-12 col-lg-5">
        <div className="card reservations-card bg-white p-3 p-md-4 h-100">
          <h2 className="h4 brand-heading fw-bold mb-1">Add Worker ID</h2>
          <p className="text-secondary small mb-4">
            Authorize a new staff member or manager to access the admin dashboard.
          </p>

          {errorMessage && (
            <div className="alert alert-danger py-2 small" role="alert">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="alert alert-success py-2 small" role="alert">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="staffWorkerId" className="form-label fw-medium">
                Worker ID <span className="text-danger">*</span>
              </label>
              <input
                id="staffWorkerId"
                name="workerId"
                type="text"
                className="form-control text-uppercase"
                placeholder="Enter Worker ID"
                value={formData.workerId}
                onChange={handleChange}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="mb-3">
              <label htmlFor="staffName" className="form-label fw-medium">
                Staff Name <span className="text-danger">*</span>
              </label>
              <input
                id="staffName"
                name="name"
                type="text"
                className="form-control"
                placeholder="Enter staff member name"
                value={formData.name}
                onChange={handleChange}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="staffRole" className="form-label fw-medium">
                Role
              </label>
              <select
                id="staffRole"
                name="role"
                className="form-select"
                value={formData.role}
                onChange={handleChange}
                disabled={isSubmitting}
              >
                <option value="Staff">Staff</option>
                <option value="Manager">Manager</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn btn-saffron w-100 py-2"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm me-2"
                    role="status"
                    aria-hidden="true"
                  />
                  Saving Staff Member...
                </>
              ) : (
                'Add Staff Member'
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-7">
        <div className="card reservations-card bg-white p-3 p-md-4 h-100">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h2 className="h4 brand-heading fw-bold mb-1">Authorized Staff</h2>
              <p className="text-secondary small mb-0">
                {staffList.length}{' '}
                {staffList.length === 1 ? 'member' : 'members'} with portal access.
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
                'Refresh'
              )}
            </button>
          </div>

          {fetchError && (
            <div className="alert alert-danger py-2 small" role="alert">
              <strong>Error loading staff:</strong> {fetchError}
            </div>
          )}

          {isFetching && staffList.length === 0 ? (
            <div className="text-center py-5">
              <div className="spinner-border text-secondary mb-2" role="status">
                <span className="visually-hidden">Loading staff...</span>
              </div>
              <p className="text-secondary small mb-0">Loading staff list...</p>
            </div>
          ) : staffList.length === 0 ? (
            <div className="text-center py-5 px-3 bg-light rounded-3 border">
              <p className="h6 brand-heading text-dark mb-1">
                No active staff members found
              </p>
              <p className="text-secondary small mb-0">
                Add a Worker ID using the form above.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile Stacked Staff Cards (< 768px) */}
              <div className="d-md-none d-flex flex-column gap-3">
                {staffList.map((member) => {
                  const isSelf = member.worker_id === currentStaff?.workerId;
                  const isOwner = member.worker_id === 'OWNER-001';
                  const isProtected = isSelf || isOwner;
                  const isRemoving = removingWorkerId === member.worker_id;

                  return (
                    <article
                      key={member.id || member.worker_id}
                      className="mobile-record-card p-3"
                    >
                      <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                        <span className="badge badge-ref rounded-pill px-2 py-1">
                          {member.worker_id}
                        </span>
                        <span
                          className={`badge rounded-pill ${
                            member.role === 'Manager'
                              ? 'text-bg-dark'
                              : 'text-bg-secondary'
                          }`}
                        >
                          {member.role}
                        </span>
                      </div>

                      <div className="d-flex justify-content-between align-items-center gap-2">
                        <span className="fw-medium text-dark text-break">
                          {member.name}
                        </span>

                        <button
                          type="button"
                          className="btn btn-outline-danger btn-sm text-nowrap"
                          disabled={isProtected || isRemoving}
                          title={
                            isSelf
                              ? 'You cannot remove your own active Worker ID.'
                              : isOwner
                                ? 'Primary owner account (OWNER-001) cannot be removed.'
                                : `Remove ${member.worker_id}`
                          }
                          onClick={() => handleRemove(member.worker_id)}
                        >
                          {isSelf ? (
                            'Current User'
                          ) : isOwner ? (
                            'Protected'
                          ) : isRemoving ? (
                            <>
                              <span
                                className="spinner-border spinner-border-sm me-1"
                                role="status"
                                aria-hidden="true"
                              />
                              Removing...
                            </>
                          ) : (
                            'Remove'
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Staff Table (>= 768px) */}
              <div className="table-responsive d-none d-md-block">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th scope="col">Worker ID</th>
                      <th scope="col">Name</th>
                      <th scope="col">Role</th>
                      <th scope="col" className="text-end">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {staffList.map((member) => {
                      const isSelf = member.worker_id === currentStaff?.workerId;
                      const isOwner = member.worker_id === 'OWNER-001';
                      const isProtected = isSelf || isOwner;
                      const isRemoving = removingWorkerId === member.worker_id;

                      return (
                        <tr key={member.id || member.worker_id}>
                          <td>
                            <span className="badge badge-ref rounded-pill px-2 py-1">
                              {member.worker_id}
                            </span>
                          </td>
                          <td className="fw-medium">{member.name}</td>
                          <td>
                            <span
                              className={`badge rounded-pill ${
                                member.role === 'Manager'
                                  ? 'text-bg-dark'
                                  : 'text-bg-secondary'
                              }`}
                            >
                              {member.role}
                            </span>
                          </td>
                          <td className="text-end">
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              disabled={isProtected || isRemoving}
                              title={
                                isSelf
                                  ? 'You cannot remove your own active Worker ID.'
                                  : isOwner
                                    ? 'Primary owner account (OWNER-001) cannot be removed.'
                                    : `Remove ${member.worker_id}`
                              }
                              onClick={() => handleRemove(member.worker_id)}
                            >
                              {isSelf ? (
                                'Current User'
                              ) : isOwner ? (
                                'Protected'
                              ) : isRemoving ? (
                                <>
                                  <span
                                    className="spinner-border spinner-border-sm me-1"
                                    role="status"
                                    aria-hidden="true"
                                  />
                                  Removing...
                                </>
                              ) : (
                                'Remove'
                              )}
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
      </div>
    </div>
  );
}

export default ManageStaff;
