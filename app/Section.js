'use client';

// A panel that opens and closes when you click its title
export default function Section({ icon: Icon, title, children, open = false }) {
  return (
    <details className="section" open={open}>
      <summary><Icon size={16} /> {title}</summary>
      <div className="section-body">{children}</div>
    </details>
  );
}