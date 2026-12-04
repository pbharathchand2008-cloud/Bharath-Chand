import { useEffect, useRef, useState } from 'react';

function WorkerLoginModal({ isOpen, onClose, onLogin }) {
  const [workerId, setWorkerId] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setWorkerId('');
      setErrorMessage('');
      setIsVerifying(false);
      return;
    }

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);

    return () => {
      clearTimeout(focusTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isVerifying) {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isVerifying, onClose]);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    if (!workerId.trim()) {
      setErrorMessage('Please enter your Worker ID.');
      return;
    }

    setIsVerifying(true);
    try {
      await onLogin(workerId);
    } catch (error) {
      setErrorMessage(
        error?.message || 'Unable to verify Worker ID. Please try again.'
      );
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="workerLoginModalTitle"
        onClick={(event) => {
          if (event.target === event.currentTarget && !isVerifying) {
            onClose();
          }
        }}
      >
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content border-0 shadow-lg rounded-4">
            <div className="modal-header border-bottom-0 pb-0 pt-4 px-4">
              <div>
                <h2
                  id="workerLoginModalTitle"
                  className="modal-title h4 brand-heading fw-bold"
                >
                  Staff / Admin Sign In
                </h2>
                <p className="text-secondary small mb-0 mt-1">
                  Enter your Worker ID to access reservations and staff tools.
                </p>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                disabled={isVerifying}
                onClick={onClose}
              />
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="modal-body px-4 py-3">
                {errorMessage && (
                  <div className="alert alert-danger py-2 small" role="alert">
                    {errorMessage}
                  </div>
                )}

                <div className="mb-2">
                  <label htmlFor="workerIdInput" className="form-label fw-medium">
                    Worker ID <span className="text-danger">*</span>
                  </label>
                  <input
                    ref={inputRef}
                    id="workerIdInput"
                    type="text"
                    className={`form-control ${errorMessage ? 'is-invalid' : ''}`}
                    placeholder="Enter your Worker ID"
                    value={workerId}
                    onChange={(event) => {
                      setWorkerId(event.target.value);
                      if (errorMessage) setErrorMessage('');
                    }}
                    disabled={isVerifying}
                    autoComplete="off"
                    required
                  />
                </div>
              </div>

              <div className="modal-footer border-top-0 pt-0 pb-4 px-4 gap-2">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  disabled={isVerifying}
                  onClick={onClose}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-saffron px-4"
                  disabled={isVerifying}
                >
                  {isVerifying ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        role="status"
                        aria-hidden="true"
                      />
                      Verifying...
                    </>
                  ) : (
                    'Access Dashboard'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}

export default WorkerLoginModal;
