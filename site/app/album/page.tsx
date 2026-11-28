import { reglages } from "../../../config/reglages";
import { Album } from "@/components/Album";

export const metadata = {
  title: "Album Scoop — Quiz Actu",
  description: "Retrouve toutes les Cartes Scoop gagnées dans tes boosters Quiz Actu.",
};

export default function PageAlbum() {
  return (
    <>
      <h1>Album Scoop</h1>
      <Album couleurs={reglages.couleurs} />
    </>
  );
}
