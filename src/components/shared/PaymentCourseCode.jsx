export default function PaymentCourseCode({ code, name }) {
  if (!code || code === name) return name || code || "—";
  if (!name) return <span className="idr-course-label">{code}</span>;

  return (
    <span className="idr-course-label" tabIndex={0} title={name} aria-label={`${code} · ${name}`}>
      {code}
      <span className="idr-course-tooltip" aria-hidden="true">{name}</span>
    </span>
  );
}
