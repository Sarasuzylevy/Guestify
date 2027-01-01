import React, { useEffect, useState } from 'react';

// User Story #45, Task #111
// Vendor form: the vendor picks the services they offer from the official
// wedding task list only (multi-select, no free text, at least one required).

const SERVER_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8000';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-()]{7,20}$/;
export function VendorForm({ userId }) {
  const [services, setServices] = useState([]);
  const [businessName, setBusinessName] = useState('');
  const [area, setArea] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [selected, setSelected] = useState([]);
  const [servicesError, setServicesError] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load the official list and, if it exists, the vendor's saved profile
  useEffect(() => {
    if (!userId) return;
    Promise.all([
      fetch(`${SERVER_URL}/api/services`).then((r) => r.json()),
      fetch(`${SERVER_URL}/api/vendors/me?user_id=${encodeURIComponent(userId)}`).then((r) => r.json()),
    ])
      .then(([servicesData, vendorData]) => {
        setServices(servicesData.services || []);
        const vendor = vendorData.vendor;
        if (vendor) {
          setBusinessName(vendor.business_name || '');
          setArea(vendor.area || '');
          setPhone(vendor.phone || '');
          setEmail(vendor.email || '');
          setInstagramUrl(vendor.instagram_url || '');
          setSelected(vendor.service_ids || []);
        }
      })
      .catch(() => {
        setMessage('Unable to load the vendor form.');
        setIsError(true);
      });
  }, [userId]);

  const toggleService = (id) => {
    setServicesError('');
    setSelected((current) =>
      current.includes(id) ? current.filter((s) => s !== id) : [...current, id]
    );
  };
const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateForm = () => {
    const errors = {};
    if (!businessName.trim()) errors.businessName = 'Please enter your business name.';
    if (!area.trim()) errors.area = 'Please enter your city or area.';
    if (!phone.trim()) {
      errors.phone = 'Please enter a phone number.';
    } else if (!PHONE_REGEX.test(phone.trim())) {
      errors.phone = 'Please enter a valid phone number.';
    }
    if (!email.trim()) {
      errors.email = 'Please enter an email address.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (instagramUrl.trim()) {
      try {
        const parsed = new URL(instagramUrl.trim());
        const isHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:';
        const isInstagram = parsed.hostname.toLowerCase().includes('instagram.com');
        if (!isHttp || !isInstagram) {
          errors.instagramUrl = 'Please enter a valid Instagram URL (e.g. https://instagram.com/yourbusiness).';
        }
      } catch {
        errors.instagramUrl = 'Please enter a valid Instagram URL (e.g. https://instagram.com/yourbusiness).';
      }
    }

    setFieldErrors(errors);

    let hasServicesError = false;
    if (!validateForm()) {
      return; // the form is not saved
    }

    return Object.keys(errors).length === 0 && !hasServicesError;
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (selected.length === 0) {
      setServicesError('Please select at least one service.');
      return; // the form is not saved
    }

    setIsSaving(true);
    try {
      const response = await fetch(`${SERVER_URL}/api/vendors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: String(userId),
          business_name: businessName.trim(),
          area: area.trim(),
          phone: phone.trim(),
          email: email.trim(),
          instagram_url: instagramUrl.trim(),
          service_ids: selected,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage(typeof data.detail === 'string' ? data.detail : 'The vendor profile could not be saved.');
        setIsError(true);
        return;
      }
      setMessage('Your vendor profile has been saved.');
      setIsError(false);
    } catch {
      setMessage('Unable to connect to the server.');
      setIsError(true);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form style={styles.form} onSubmit={handleSubmit} noValidate>
      <h2 style={styles.subtitle}>Offer your business</h2>

      <div style={styles.fieldGroup}>
        <input
          style={styles.input}
          placeholder="Business name"
          value={businessName}
          onChange={(e) => {
            setBusinessName(e.target.value);
            clearFieldError('businessName');
          }}
          required
          aria-invalid={Boolean(fieldErrors.businessName)}
        />
        {fieldErrors.businessName && (
          <p role="alert" style={styles.inputError}>{fieldErrors.businessName}</p>
        )}
      </div>

      <div style={styles.fieldGroup}>
        <input
          style={styles.input}
          placeholder="City / Area (e.g. Tel Aviv)"
          value={area}
          onChange={(e) => {
            setArea(e.target.value);
            clearFieldError('area');
          }}
          required
          aria-invalid={Boolean(fieldErrors.area)}
        />
        {fieldErrors.area && (
          <p role="alert" style={styles.inputError}>{fieldErrors.area}</p>
        )}
      </div>

      <div style={styles.fieldGroup}>
        <input
          style={styles.input}
          type="tel"
          placeholder="Phone (e.g. +972 54 812 3900)"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            clearFieldError('phone');
          }}
          required
          aria-invalid={Boolean(fieldErrors.phone)}
        />
        {fieldErrors.phone && (
          <p role="alert" style={styles.inputError}>{fieldErrors.phone}</p>
        )}
      </div>

      <div style={styles.fieldGroup}>
        <input
          style={styles.input}
          type="email"
          placeholder="Email (e.g. studio@example.com)"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearFieldError('email');
          }}
          required
          aria-invalid={Boolean(fieldErrors.email)}
        />
        {fieldErrors.email && (
          <p role="alert" style={styles.inputError}>{fieldErrors.email}</p>
        )}
      </div>

      <div style={styles.fieldGroup}>
        <input
          style={styles.input}
          type="url"
          placeholder="Instagram link (optional, e.g. https://instagram.com/yourbusiness)"
          value={instagramUrl}
          onChange={(e) => {
            setInstagramUrl(e.target.value);
            clearFieldError('instagramUrl');
          }}
          aria-invalid={Boolean(fieldErrors.instagramUrl)}
        />
        {fieldErrors.instagramUrl && (
          <p role="alert" style={styles.inputError}>{fieldErrors.instagramUrl}</p>
        )}
      </div>

      <fieldset style={styles.fieldset} aria-describedby="services-error">
        <legend style={styles.legend}>Services</legend>
        {services.map((service) => (
          <label key={service.id} style={styles.option}>
            <input
              type="checkbox"
              checked={selected.includes(service.id)}
              onChange={() => toggleService(service.id)}
            />
            {service.name}
          </label>
        ))}
        {servicesError && (
          <p id="services-error" role="alert" style={styles.fieldError}>{servicesError}</p>
        )}
      </fieldset>

      <button type="submit" style={styles.button} disabled={isSaving}>
        {isSaving ? 'Saving…' : 'Save my vendor profile'}
      </button>

      {message && (
        <p role="status" style={{ ...styles.message, color: isError ? 'crimson' : 'green' }}>{message}</p>
      )}
    </form>
  );
}

const styles = {
  form: { display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '8px' },
  subtitle: { fontSize: '18px', color: '#1a1a2e', margin: '8px 0 0' },
  fieldGroup: { display: 'flex', flexDirection: 'column', gap: '4px' },
  inputError: { color: 'crimson', margin: '0', fontSize: '13px' },
  input: { padding: '12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '16px' },
  fieldset: { border: '1px solid #ddd', borderRadius: '8px', padding: '10px 12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' },
  legend: { padding: '0 6px', color: '#1a1a2e', fontWeight: 'bold' },
  option: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: '#333' },
  fieldError: { gridColumn: '1 / -1', color: 'crimson', margin: '4px 0 0', fontSize: '14px' },
  button: { padding: '12px', background: '#4f46e5', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', cursor: 'pointer' },
  message: { textAlign: 'center', margin: 0, fontSize: '14px' },
};
