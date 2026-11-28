import Link from "next/link";

export default function Introuvable() {
  return (
    <section className="carte centre">
      <p className="gros">Ce quiz n&apos;existe pas (ou n&apos;est pas encore publié).</p>
      <Link href="/" className="bouton">Quiz du jour</Link>
    </section>
  );
}
