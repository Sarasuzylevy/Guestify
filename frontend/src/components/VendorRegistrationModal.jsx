import React, { useState, useEffect } from 'react';

const MASTER_CATEGORIES = [
  'Venue & Legal',
  'Catering & Bar',
  'Photography & Video',
  'Music & Entertainment',
  'Attire & Beauty',
  'Decor & Flowers',
  'Invitations & Stationery',
  'Logistics & Details',
  'Last Month & Day-Of',
];

const PRICE_TIERS = [
  { value: '$', label: '$ (Accessible)' },
  { value: '$$', label: '$$ (Mid-Range)' },
  { value: '$$$', label: '$$$ (Premium / Luxury)' },
];

export const VendorRegistrationModal = ({
  isOpen,
  onClose,
  currentUser,
  onRegisterVendor,
}) => {
  const [regBusinessName, setRegBusinessName] = useState('');
  const [regOwnerName, setRegOwnerName] = useState(currentUser?.name || '');
  const [regEmail, setRegEmail] = useState(currentUser?.email || '');
  const [regPhone, setRegPhone] = useState('');
  const [regStoreLocations, setRegStoreLocations] = useState('');
  const [regWorkZones, setRegWorkZones] = useState('');
  const [regPriceTier, setRegPriceTier] = useState('$$');
  const [regInstagram, setRegInstagram] = useState('');
  const [regLogoUrl, setRegLogoUrl] = useState('');
  const [regServices, setRegServices] = useState(['Decor & Flowers']);
  const [regDescription, setRegDescription] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRegEmail((prev) => prev || currentUser?.email || '');
      setRegOwnerName((prev) => prev || currentUser?.name || '');
      setErrorMessage('');
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    const parsedLocations = regStoreLocations
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (
      !regBusinessName.trim() ||
      !regOwnerName.trim() ||
      !regEmail.trim() ||
      !regPhone.trim() ||
      parsedLocations.length === 0 ||
      regServices.length === 0 ||
      !regDescription.trim()
    ) {
      setErrorMessage('Please fill in all required fields (*).');
      return;
    }

    const parsedZones = regWorkZones
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanInstagram = regInstagram.trim();

    const newVendor = {
      id: `vnd_${Date.now()}`,
      userId: currentUser?.id,
      businessName: regBusinessName.trim(),
      ownerName: regOwnerName.trim(),
      email: regEmail.trim(),
      phone: regPhone.trim(),
      location: parsedLocations.join(', ').slice(0, 120),
      storeLocations: parsedLocations,
      workZones: parsedZones,
      priceTier: regPriceTier,
      startingPrice: 0,
      rating: 0,
      reviewCount: 0,
      description: regDescription.trim(),
      services: regServices,
      coverPhoto: regLogoUrl.trim(),
      logoUrl: regLogoUrl.trim() || undefined,
      portfolio: [],
      verified: true,
      instagramHandle: cleanInstagram
        ? cleanInstagram.startsWith('@')
          ? cleanInstagram
          : `@${cleanInstagram}`
        : undefined,
      reviews: [],
    };

    if (onRegisterVendor) {
      onRegisterVendor(newVendor);
    }

    setRegBusinessName('');
    setRegPhone('');
    setRegStoreLocations('');
    setRegWorkZones('');
    setRegPriceTier('$$');
    setRegInstagram('');
    setRegLogoUrl('');
    setRegServices(['Decor & Flowers']);
    setRegDescription('');
    setErrorMessage('');
    onClose();
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div
        style={styles.modal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="vendor-modal-title"
      >
        <button
          type="button"
          onClick={onClose}
          style={styles.closeBtn}
          aria-label="Close registration form"
        >
          ×
        </button>

        <div style={styles.header}>
          <span style={styles.eyebrow}>Professional Space</span>
          <h2 id="vendor-modal-title" style={styles.title}>
            Create Your Vendor Space
          </h2>
          <p style={styles.subtitle}>
            Fill in your business details to create your professional showcase profile on Guestify.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.gridTwo}>
            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-business-name">
                Business Name *
              </label>
              <input
                id="reg-business-name"
                type="text"
                required
                value={regBusinessName}
                onChange={(e) => setRegBusinessName(e.target.value)}
                placeholder="e.g., Atelier Fleuriste Studio"
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-owner-name">
                Owner Name *
              </label>
              <input
                id="reg-owner-name"
                type="text"
                required
                value={regOwnerName}
                onChange={(e) => setRegOwnerName(e.target.value)}
                placeholder="e.g., Sara Levy"
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.gridTwo}>
            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-email">
                Business Email *
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="contact@yourbusiness.com"
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-phone">
                Contact Phone *
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="e.g., +972 54 812 3900"
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.gridTwo}>
            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-store-locations">
                Boutique / Studio Location(s) *
              </label>
              <input
                id="reg-store-locations"
                type="text"
                required
                value={regStoreLocations}
                onChange={(e) => setRegStoreLocations(e.target.value)}
                placeholder="e.g., Tel Aviv, Jerusalem"
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-price-tier">
                Price Tier
              </label>
              <select
                id="reg-price-tier"
                value={regPriceTier}
                onChange={(e) => setRegPriceTier(e.target.value)}
                style={styles.input}
              >
                {PRICE_TIERS.map((tier) => (
                  <option key={tier.value} value={tier.value}>
                    {tier.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="reg-work-zones">
              Work Area / Cities Where I Travel in Israel
            </label>
            <input
              id="reg-work-zones"
              type="text"
              value={regWorkZones}
              onChange={(e) => setRegWorkZones(e.target.value)}
              placeholder="e.g., Center, Sharon, North (or All Israel)"
              style={styles.input}
            />
          </div>

          <div style={styles.gridTwo}>
            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-instagram">
                Instagram Handle
              </label>
              <input
                id="reg-instagram"
                type="text"
                value={regInstagram}
                onChange={(e) => setRegInstagram(e.target.value)}
                placeholder="e.g., @my_wedding_studio"
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label} htmlFor="reg-logo">
                Profile Photo / Logo URL (optional)
              </label>
              <input
                id="reg-logo"
                type="url"
                value={regLogoUrl}
                onChange={(e) => setRegLogoUrl(e.target.value)}
                placeholder="https://..."
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <span style={styles.label}>
              Service Category (Select one specialty) *
            </span>
            <div style={styles.categoryWrap}>
              {MASTER_CATEGORIES.map((cat) => {
                const isSelected = regServices[0] === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setRegServices([cat])}
                    style={{
                      ...styles.categoryBtn,
                      ...(isSelected ? styles.categoryBtnActive : {}),
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={styles.fieldGroup}>
            <label style={styles.label} htmlFor="reg-description">
              Business Description / Profile Bio *
            </label>
            <textarea
              id="reg-description"
              required
              rows={3}
              value={regDescription}
              onChange={(e) => setRegDescription(e.target.value)}
              placeholder="Share your creative vision, style, and what makes your service unforgettable for couples..."
              style={{ ...styles.input, resize: 'vertical' }}
            />
          </div>

          {errorMessage && (
            <div role="alert" style={styles.errorBox}>
              {errorMessage}
            </div>
          )}

          <div style={styles.actions}>
            <button
              type="button"
              onClick={onClose}
              style={styles.cancelBtn}
            >
              Cancel
            </button>
            <button type="submit" style={styles.submitBtn}>
              Create & Open My Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 50,
    backgroundColor: 'rgba(78, 57, 64, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    overflowY: 'auto',
  },
  modal: {
    position: 'relative',
    width: '100%',
    maxWidth: '672px',
    maxHeight: '90vh',
    overflowY: 'auto',
    backgroundColor: '#FBF6F4',
    borderRadius: '12px',
    border: '1px solid #ECDCD9',
    boxShadow: '0 24px 48px rgba(78, 57, 64, 0.22)',
    padding: '28px 32px',
    boxSizing: 'border-box',
    color: '#4E3940',
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
  },
  closeBtn: {
    position: 'absolute',
    top: '18px',
    right: '18px',
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    border: 'none',
    background: 'transparent',
    color: '#8C767D',
    fontSize: '22px',
    lineHeight: 1,
    cursor: 'pointer',
  },
  header: {
    marginBottom: '20px',
    paddingRight: '32px',
  },
  eyebrow: {
    fontSize: '11px',
    fontWeight: 600,
    color: '#9E5D6D',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  title: {
    fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
    fontSize: '24px',
    fontWeight: 500,
    color: '#4E3940',
    margin: '4px 0',
  },
  subtitle: {
    fontSize: '12px',
    color: '#8C767D',
    margin: 0,
    lineHeight: 1.5,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    fontSize: '12px',
  },
  gridTwo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '14px',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  },
  label: {
    color: '#665057',
    fontWeight: 600,
    fontSize: '12px',
  },
  input: {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '8px',
    border: '1px solid #ECDCD9',
    backgroundColor: '#FFFFFF',
    color: '#4E3940',
    fontSize: '12.5px',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  categoryWrap: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    paddingTop: '2px',
  },
  categoryBtn: {
    padding: '6px 12px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 500,
    border: '1px solid #ECDCD9',
    backgroundColor: '#FFFFFF',
    color: '#665057',
    cursor: 'pointer',
  },
  categoryBtnActive: {
    backgroundColor: '#9E5D6D',
    borderColor: '#9E5D6D',
    color: '#FFFFFF',
  },
  errorBox: {
    padding: '10px 12px',
    borderRadius: '8px',
    backgroundColor: '#FDF1F3',
    border: '1px solid #F0CAD2',
    color: '#A63448',
    fontSize: '12px',
  },
  actions: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '10px',
    paddingTop: '12px',
    borderTop: '1px solid #ECDCD9',
  },
  cancelBtn: {
    padding: '10px 16px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: 'transparent',
    color: '#8C767D',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
  submitBtn: {
    padding: '10px 22px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#9E5D6D',
    color: '#FFFFFF',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
  },
};

export default VendorRegistrationModal;