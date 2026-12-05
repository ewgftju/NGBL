import Link from "next/link";
export default function Missing() {
  return (
    <section className="wrap inner">
      <h1>Страница не найдена</h1>
      <Link className="btn primary" href="/">
        На главную →
      </Link>
    </section>
  );
}
