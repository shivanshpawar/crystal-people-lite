import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="panel section-pad stack items-start">
      <h1 className="title">Employee not found</h1>
      <p>This employee is unavailable. Check the link or choose someone from the directory.</p>
      <Link className="secondary" href="/manager/employees">
        Back to employees
      </Link>
    </section>
  );
}
