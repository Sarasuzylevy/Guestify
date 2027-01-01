import React, { useState, useEffect } from 'react';

const API_BASE_URL = 'http://127.0.0.1:8000';

const parseWeddingDate = (dateStr) => {
  if (!dateStr) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T12:00:00`);
  }
  return new Date(dateStr);
};

export const WeddingDetailModal = ({
  wedding,
  invitation,
  onClose,
  onUpdateRSVP,
}) => {
  const initialStatus = invitation?.rsvp_status || invitation?.status || 'pending';
  const [currentStatus, setCurrentStatus] = useState(initialStatus);
  const [loadingStatus, setLoadingStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState('');

  useEffect(() => {
    setCurrentStatus(invitation?.rsvp_status || invitation?.status || 'pending');
    setErrorMessage('');
    setConfirmationMessage('');
  }, [invitation?.id, invitation?.rsvp_status, invitation?.status]);

  if (!wedding) return null;

  const parsedDate = parseWeddingDate(wedding.weddingDate);
  const formattedDate = parsedDate
    ? parsedDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  const handleRsvp = async (status) => {
    if (!invitation?.id || loadingStatus) return;

    setLoadingStatus(status);
    setErrorMessage('');
    setConfirmationMessage('');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/invitations/${invitation.id}/rsvp`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ rsvp_status: status }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || 'Failed to update RSVP status. Please try again.');
      }

      const savedStatus = data.invitation?.rsvp_status || status;
      setCurrentStatus(savedStatus);

      if (savedStatus === 'maybe') {
        setConfirmationMessage('Your response has been saved as "Maybe". You can update it anytime.');
      } else if (savedStatus === 'confirmed') {
        setConfirmationMessage('Thank you! Your attendance is confirmed.');
      } else if (savedStatus === 'declined') {
        setConfirmationMessage('Your response has been recorded as declined.');
      }

      if (onUpdateRSVP) {
        onUpdateRSVP(invitation.id, savedStatus);
      }

      if (savedStatus === 'declined' && onClose) {
        onClose();
      }
    } catch (err) {
      setErrorMessage(err.message || 'Unable to save your response right now.');
    } finally {
      setLoadingStatus(null);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#4E3940]/65 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl border border-[#ECDCD9] overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 px-2.5 py-1.5 rounded-lg text-[#665057] hover:text-[#4E3940] bg-white hover:bg-[#F4EAE8] border border-[#ECDCD9] text-xs font-medium cursor-pointer z-20"
          aria-label="Close invitation details"
        >
          ✕
        </button>

        {/* Header */}
        <div className="px-8 py-9 pr-16 bg-[#FBF6F4] border-b border-[#ECDCD9]">
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-[#9E5D6D] mb-2 flex-wrap">
            <span>Wedding Celebration</span>
            {formattedDate && (
              <>
                <span aria-hidden="true">·</span>
                <span>{formattedDate}</span>
              </>
            )}
            {wedding.city && (
              <>
                <span aria-hidden="true">·</span>
                <span>{wedding.city}</span>
              </>
            )}
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#4E3940]">
            {wedding.coupleNames}
          </h2>
          <p className="text-xs text-[#665057] mt-1">
            {wedding.partner1} & {wedding.partner2}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[68vh] overflow-y-auto">
          {wedding.storyMessage && (
            <div className="py-5 px-6 bg-[#FBF6F4] border-y border-[#ECDCD9] text-center space-y-2.5">
              <p className="font-serif italic text-base sm:text-lg text-[#4E3940] max-w-md mx-auto leading-relaxed">
                “{wedding.storyMessage}”
              </p>
              {invitation?.personalNote && (
                <div className="pt-3 text-xs text-[#665057] border-t border-[#ECDCD9] mt-2">
                  <span className="font-medium text-[#9E5D6D]">Personal note: </span>
                  {invitation.personalNote}
                </div>
              )}
            </div>
          )}

          {/* Location & Dress Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-5 rounded-lg bg-[#FBF6F4] border border-[#ECDCD9] space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#9E5D6D]">
                Date & Venue
              </div>
              {formattedDate && <div className="font-medium text-[#4E3940]">{formattedDate}</div>}
              <div className="font-semibold text-[#4E3940]">{wedding.venueName}</div>
              <div className="text-[#665057]">{wedding.address}</div>
            </div>

            <div className="p-5 rounded-lg bg-[#FBF6F4] border border-[#ECDCD9] space-y-1.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#9E5D6D]">
                Attire & Dress Code
              </div>
              <div className="font-semibold text-[#4E3940]">{wedding.dressCode}</div>
              <div className="text-[#665057]">Evening elegance suitable for the celebration</div>
            </div>
          </div>

          {/* Interactive RSVP Controls */}
          {invitation && (
            <div className="p-5 rounded-lg bg-[#FBF6F4] border border-[#ECDCD9] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-[11px] font-medium uppercase tracking-wider text-[#4E3940]">
                    Your Attendance Response
                  </h4>
                  <div className="text-xs text-[#8C767D] mt-0.5">
                    Currently recorded as:{' '}
                    <span className="font-medium text-[#9E5D6D] capitalize">
                      {currentStatus}
                    </span>
                  </div>
                </div>
                {invitation.plusOneAllowed && (
                  <span className="text-[11px] text-[#2F6B54] font-medium uppercase tracking-wider">
                    +1 Permitted
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={Boolean(loadingStatus)}
                  onClick={() => handleRsvp('confirmed')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    currentStatus === 'confirmed'
                      ? 'bg-[#9E5D6D] text-white'
                      : 'bg-white hover:bg-[#F9ECEF] text-[#4E3940] border border-[#DFC9C5]'
                  }`}
                >
                  <span>{loadingStatus === 'confirmed' ? 'Saving...' : 'Confirm Yes'}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(loadingStatus)}
                  onClick={() => handleRsvp('maybe')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    currentStatus === 'maybe'
                      ? 'bg-[#9E5D6D] text-white'
                      : 'bg-white hover:bg-[#F4EAE8] text-[#4E3940] border border-[#DFC9C5]'
                  }`}
                >
                  <span>{loadingStatus === 'maybe' ? 'Saving...' : 'Maybe'}</span>
                </button>

                <button
                  type="button"
                  disabled={Boolean(loadingStatus)}
                  onClick={() => handleRsvp('declined')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                    currentStatus === 'declined'
                      ? 'bg-[#A63448] text-white'
                      : 'bg-white hover:bg-[#FDF1F3] text-[#A63448] border border-[#F0CAD2]'
                  }`}
                >
                  <span>{loadingStatus === 'declined' ? 'Saving...' : 'Decline & Remove'}</span>
                </button>
              </div>

              {confirmationMessage && (
                <div
                  role="status"
                  className="p-3 rounded-lg bg-[#EDF7F2] border border-[#B7E1CD] text-[#2F6B54] text-xs font-medium"
                >
                  {confirmationMessage}
                </div>
              )}

              {errorMessage && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-[#FDF1F3] border border-[#F0CAD2] text-[#A63448] text-xs font-medium"
                >
                  {errorMessage}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};