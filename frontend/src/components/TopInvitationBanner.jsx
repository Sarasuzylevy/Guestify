cat << 'EOF' > frontend/src/components/TopInvitationBanner.jsx
import React, { useEffect, useState } from 'react';
import { Mail, ArrowRight, X, ChevronLeft, ChevronRight } from 'lucide-react';

export const TopInvitationBanner = ({
  accessToken,
  apiBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000',
  onNavigateToInvitation,
}) => {
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!accessToken) {
      setPendingInvitations([]);
      return;
    }

    const controller = new AbortController();

    async function fetchPendingInvitations() {
      try {
        const res = await fetch(`${apiBaseUrl}/api/invitations/pending`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Failed to fetch pending invitations (${res.status})`);
        }

        const data = await res.json();
        setPendingInvitations(data);
        setActiveIndex(0);
        setDismissed(false);
      } catch (err) {
        if (err?.name !== 'AbortError') {
          console.error('Error loading pending invitations:', err);
        }
      }
    }

    fetchPendingInvitations();
    return () => controller.abort();
  }, [accessToken, apiBaseUrl]);

  if (dismissed || pendingInvitations.length === 0) {
    return null;
  }

  const current = pendingInvitations[activeIndex] ?? pendingInvitations[0];
  const hasMultiple = pendingInvitations.length > 1;

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % pendingInvitations.length);
  };

  const handlePrev = () => {
    setActiveIndex((prev) =>
      (prev - 1 + pendingInvitations.length) % pendingInvitations.length
    );
  };

  return (
    <div
      role="status"
      className="relative bg-gradient-to-r from-[#FAF0ED] via-[#FDF8F6] to-[#FAF0ED] text-[#4E3940] border-b border-[#ECDCD9]"
    >
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#B88479]/55 to-transparent" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-6 h-6 rounded-full bg-[#F9ECEF] border border-[#E6CAD1] text-[#9E5D6D] flex items-center justify-center shrink-0">
            <Mail className="w-3.5 h-3.5" />
          </span>

          <p className="text-xs sm:text-[13px] text-[#5A444B] leading-snug truncate">
            <span className="font-serif italic text-[14px] text-[#B88479] mr-1.5">
              Pending Invitation{hasMultiple ? ` (${activeIndex + 1}/${pendingInvitations.length})` : ''} —
            </span>
            <span>
              You're invited to{' '}
              <strong className="font-semibold text-[#4E3940]">
                {current.wedding.coupleNames}
              </strong>
              {current.wedding.weddingDate ? ` · ${current.wedding.weddingDate}` : ''}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {hasMultiple && (
            <div className="hidden sm:flex items-center gap-0.5 mr-1">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous invitation"
                className="p-1 rounded-md text-[#8C767D] hover:text-[#4E3940] hover:bg-[#F2E4E1] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next invitation"
                className="p-1 rounded-md text-[#8C767D] hover:text-[#4E3940] hover:bg-[#F2E4E1] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigateToInvitation(current)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#9E5D6D] hover:bg-[#834857] text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <span>View Invitation</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            title="Close"
            aria-label="Close notification"
            className="p-1.5 rounded-lg text-[#8C767D] hover:text-[#4E3940] hover:bg-[#F2E4E1] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
EOF