/** FEMS - One-time display of credentials after admin creates an account */

export default function CredentialsBanner({ creds, onDismiss, title = 'Account created — save these credentials now' }) {
  if (!creds) return null;

  const copy = () => {
    const text = `Email: ${creds.email}\nPassword: ${creds.password}`;
    navigator.clipboard?.writeText(text);
  };

  return (
    <div className="alert alert-success" style={{ marginBottom: 16 }}>
      <strong>{title}</strong>
      <p className="muted" style={{ margin: '8px 0', fontSize: '0.9rem' }}>
        Passwords are encrypted in the database and cannot be shown again later.
      </p>
      <p style={{ fontFamily: 'monospace', margin: '8px 0' }}>
        {creds.firstName} {creds.lastName}
        <br />
        Email: {creds.email}
        <br />
        Password: {creds.password}
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={copy}>
          Copy email & password
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    </div>
  );
}
