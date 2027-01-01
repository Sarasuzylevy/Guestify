import React, { useEffect, useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Gift,
  Compass,
  X,
  FileText,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';

const parseWeddingDate = (dateStr) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return new Date(`${dateStr}T12:00:00`);
  }
  return new Date(dateStr);
};

export const WeddingDetailModal = ({
  wedding,
  invitation,
  accessToken,
  apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000',
  onClose,
  onRsvpSuccess,
}) => {
  const [status, setStatus] = useState(invitation?.status || 'pending');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [confirmedBanner, setConfirmedBanner] = useState(false);

  useEffect(() => {
    setStatus(invitation?.status || 'pending');
    setError(null);
    setConfirmedBanner(invitation?.status === 'confirmed');
  }, [invitation?.id, invitation?.status]);

  if (!wedding) return null;

  const formattedDate = parseWeddingDate(wedding.weddingDate).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const handleRsvp = async (nextStatus) => {
    if (!invitation?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${apiBaseUrl}/api/invitations/${invitation.id}/rsvp`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        throw new Error(errData?.detail || `Failed to update RSVP (${res.status})`);
      }

      setStatus(nextStatus);
      setConfirmedBanner(nextStatus === 'confirmed');

      if (onRsvpSuccess) {
        onRsvpSuccess(invitation.id, nextStatus);
      }

      if (nextStatus === 'declined') {
        onClose();
      }
    } catch (err) {
      setError(err?.message || 'Unable to save your RSVP right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#4E3940]/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-[#FFFFFF] rounded-xl shadow-2xl border border-[#ECDCD9] overflow-hidden"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg transition-colors cursor-pointer z-20 text-[#665057] hover:text-[#4E3940] bg-white hover:bg-[#F4EAE8] border border-[#ECDCD9]"
          aria-label="Close invitation details"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="px-8 py-9 pr-16 bg-[#FBF6F4] border-b border-[#ECDCD9]">
          <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.08em] text-[#9E5D6D] mb-2 flex-wrap">
            <span>Wedding Celebration</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formattedDate}</span>
            <span aria-hidden="true">·</span>
            <span>{wedding.city}</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#4E3940] tracking-[-0.02em]">
            {wedding.coupleNames}
          </h2>
          <p className="text-xs text-[#665057] mt-1">
            {wedding.partner1} & {wedding.partner2}
          </p>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-7 max-h-[68vh] overflow-y-auto">
          {/* Couple's Narrative */}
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

          {/* Schedule */}
          <div>
            <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#9E5D6D] mb-3.5">
              Itinerary & Schedule
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#ECDCD9] rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-[#ECDCD9]">
              <div className="p-4 text-center bg-[#FFFFFF]">
                <span className="text-[10px] text-[#8C767D] block mb-1">Welcome</span>
                <span className="text-lg font-medium text-[#4E3940] font-serif tabular-nums block">
                  {wedding.time}
                </span>
                <span className="text-[10px] text-[#8C767D] block mt-0.5">Reception</span>
              </div>

              <div className="p-4 text-center bg-[#F9ECEF]">
                <span className="text-[10px] text-[#9E5D6D] font-medium block mb-1">Chuppah</span>
                <span className="text-lg font-medium text-[#9E5D6D] font-serif tabular-nums block">
                  {wedding.chuppahTime}
                </span>
                <span className="text-[10px] text-[#9E5D6D]/80 block mt-0.5">Ceremony</span>
              </div>

              <div className="p-4 text-center bg-[#FFFFFF]">
                <span className="text-[10px] text-[#8C767D] block mb-1">Dinner</span>
                <span className="text-lg font-medium text-[#4E3940] font-serif tabular-nums block">
                  {wedding.dinnerTime}
                </span>
                <span className="text-[10px] text-[#8C767D] block mt-0.5">Banquet</span>
              </div>

              <div className="p-4 text-center bg-[#FFFFFF]">
                <span className="text-[10px] text-[#8C767D] block mb-1">Party</span>
                <span className="text-lg font-medium text-[#4E3940] font-serif tabular-nums block">
                  {wedding.partyTime || '22:00'}
                </span>
                <span className="text-[10px] text-[#8C767D] block mt-0.5">Celebration</span>
              </div>
            </div>
          </div>

          {/* Location & Dress Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-5 rounded-lg bg-[#FBF6F4] border border-[#ECDCD9] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[#9E5D6D]">
                <MapPin className="w-3.5 h-3.5" />
                <span>Date & Venue</span>
              </div>
              <div className="font-medium text-[#4E3940] tabular-nums">{formattedDate}</div>
              <div className="font-semibold text-[#4E3940]">{wedding.venueName}</div>
              <div className="text-[#665057]">{wedding.address}</div>
            </div>

            <div className="p-5 rounded-lg bg-[#FBF6F4] border border-[#ECDCD9] space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.06em] text-[#9E5D6D]">
                <Compass className="w-3.5 h-3.5" />
                <span>Attire & Dress Code</span>
              </div>
              <div className="font-semibold text-[#4E3940]">{wedding.dressCode}</div>
              <div className="text-[#665057]">Evening elegance suitable for the celebration</div>
            </div>
          </div>

          {/* Official Stationery Link */}
          {wedding.invitationCardUrl && (
            <div className="p-5 rounded-lg bg-[#FBF6F4] border border-[#ECDCD9] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center text-[#9E5D6D] border border-[#ECDCD9] shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="text-xs font-semibold text-[#4E3940] truncate">
                  {wedding.invitationCardName || 'Official Wedding Stationery'}
                </div>
              </div>
              <a
                href={wedding.invitationCardUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-lg bg-[#9E5D6D] hover:bg-[#834857] text-xs font-medium text-white flex items-center gap-1.5 transition-colors shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Card</span>
              </a>
            </div>
          )}

          {/* Gift Registry */}
          {wedding.giftRegistryUrl && (
            <div className="p-5 rounded-lg bg-[#F9ECEF] border border-[#E6CAD1] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white border border-[#E6CAD1] flex items-center justify-center text-[#9E5D6D] shrink-0">
                  <Gift className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#4E3940]">
                    Couple's Gift Registry
                  </div>
                  <div className="text-[11px] text-[#665057]">
                    Contribute directly to {wedding.coupleNames}'s registry
                  </div>
                </div>
              </div>
              <a
                href={wedding.giftRegistryUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 rounded-lg bg-[#9E5D6D] hover:bg-[#834857] text-xs font-medium text-white cursor-pointer shrink-0 transition-colors"
              >
                Open Registry
              </a>
            </div>
          )}

          {/* Interactive RSVP Action Controls */}
          {invitation && (
            <div className="p-5 rounded-lg bg-[#FBF6F4] border border-[#ECDCD9] space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#4E3940]">
                    Your Attendance Response
                  </h4>
                  <div className="text-xs text-[#8C767D] mt-0.5">
                    Currently recorded as:{' '}
                    <span className="font-medium text-[#9E5D6D] capitalize">{status}</span>
                  </div>
                </div>
                {invitation.plusOneAllowed && (
                  <span className="text-[11px] text-[#2F6B54] font-medium uppercase tracking-wider">
                    +1 Permitted
                  </span>
                )}
              </div>

              {confirmedBanner && (
                <div
                  role="status"
                  className="text-xs p-3 rounded-lg border bg-[#EFF7F3] border-[#C9E0D5] text-[#2F6B54] flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Your attendance is confirmed! We look forward to celebrating with you.</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="text-xs p-3 rounded-lg border bg-[#FDF1F3] border-[#F0CAD2] text-[#A63448] flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isLoading || status === 'confirmed'}
                  onClick={() => handleRsvp('confirmed')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
                    status === 'confirmed'
                      ? 'bg-[#2F6B54] text-white'
                      : 'bg-[#9E5D6D] hover:bg-[#834857] text-white'
                  }`}
                >
                  {isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isLoading
                      ? 'Saving...'
                      : status === 'confirmed'
                      ? 'Confirmed'
                      : 'Coming'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleRsvp('maybe')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
                    status === 'maybe'
                      ? 'bg-[#9E5D6D] text-white'
                      : 'bg-white hover:bg-[#F4EAE8] text-[#4E3940] border border-[#DFC9C5]'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Maybe</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleRsvp('declined')}
                  className={`py-2.5 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed ${
                    status === 'declined'
                      ? 'bg-[#A63448] text-white'
                      : 'bg-white hover:bg-[#FDF1F3] text-[#A63448] border border-[#F0CAD2]'
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Decline & Remove</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};