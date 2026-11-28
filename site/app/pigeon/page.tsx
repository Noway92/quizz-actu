import { Vestiaire } from "@/components/Vestiaire";

export const metadata = {
  title: "Mon Pigeon — Quiz Actu",
  description: "Personnalise ton Pigeon reporter avec les accessoires débloqués en jouant au Quiz Actu.",
};

export default function PagePigeon() {
  return (
    <>
      <h1>Mon Pigeon</h1>
      <Vestiaire />
    </>
  );
}
