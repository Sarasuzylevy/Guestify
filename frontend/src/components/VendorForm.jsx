import React, { useEffect, useState } from 'react';

// User Story #45, Task #111
// Vendor form: the vendor picks the services they offer from the official
// wedding task list only (multi-select, no free text, at least one required).

const SERVER_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8000';

export function VendorForm({ userId }) {
  const [services, setServices] = useState([]);
  const [businessName, setBusinessName] = useState('');
  const [area, setArea] = useState('');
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
          setBusinessName(vendor.business_name);
          setArea(vendor.area);
          setSelected(vendor.service_ids);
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
          business_name: businessName,
          area,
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

      <input
        style={styles.input}
        placeholder="Business name"
        value={businessName}
        onChange={(e) => setBusinessName(e.target.value)}
        required
      />
      <input
        style={styles.input}
        placeholder="Area (e.g. Jerusalem)"
        value={area}
        onChange={(e) => setArea(e.target.value)}
        required
      />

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
  input: { padding: '12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '16px' },
  fieldset: { border: '1px solid #ddd', borderRadius: '8px', padding: '10px 12px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' },
  legend: { padding: '0 6px', color: '#1a1a2e', fontWeight: 'bold' },
  option: { display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: '#333' },
  fieldError: { gridColumn: '1 / -1', color: 'crimson', margin: '4px 0 0', fontSize: '14px' },
  button: { padding: '12px', background: '#4f46e5', color: 'white', border: 'none', borderRadius: '8px', fontSize: '16px', cursor: 'pointer' },
  message: { textAlign: 'center', margin: 0, fontSize: '14px' },
};
