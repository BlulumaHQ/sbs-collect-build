/**
 * The cast of the two fixed product slides: whole cut-outs of real products (never AI images),
 * placed on a 1.61:1 stage. Heights are % of the stage, so nobody's head can leave the frame:
 * keep h + y at 96 or less.
 */
export interface StageItem {
  img: string;
  alt: string;
  /** height, centre x and bottom, in % of the stage */
  h: number;
  x: number;
  y: number;
  z: number;
}

const cast = (name: string) => `/images/hero/cast/${name}.webp`;

export const GUNDAM_TRIO: StageItem[] = [
  { img: cast("full-armor-unicorn-gundam"), alt: "RG Full Armor Unicorn Gundam", h: 80, x: 21, y: 8, z: 1 },
  { img: cast("shining-gundam"), alt: "RG Shining Gundam", h: 78, x: 80, y: 8, z: 2 },
  { img: cast("astray-red-frame-kai"), alt: "PG Gundam Astray Red Frame Kai", h: 93, x: 51, y: 3, z: 3 },
]; // prettier-ignore

export const COLLAGE: StageItem[] = [
  { img: cast("kong"), alt: "S.H.MonsterArts Kong", h: 72, x: 15, y: 13, z: 1 },
  { img: cast("naruto-uzumaki"), alt: "Naruto Uzumaki G.E.M. figure", h: 80, x: 35, y: 13, z: 2 },
  { img: cast("broly"), alt: "Dragon Ball Z Broly Grandista figure", h: 83, x: 56, y: 13, z: 3 },
  { img: cast("mandalorian-grogu"), alt: "The Mandalorian and Grogu model kit", h: 74, x: 90, y: 11, z: 1 },
  { img: cast("hatsune-miku"), alt: "Hatsune Miku figure", h: 72, x: 75, y: 11, z: 2 },
  { img: cast("destiny-gundam-mgsd"), alt: "MGSD Destiny Gundam", h: 42, x: 20, y: 3, z: 5 },
  { img: cast("nendoroid-frieren"), alt: "Nendoroid Frieren", h: 42, x: 43, y: 1, z: 6 },
  { img: cast("pikachu"), alt: "Pikachu model kit", h: 34, x: 64, y: 1, z: 7 },
  { img: cast("nendoroid-gojo"), alt: "Nendoroid Satoru Gojo", h: 42, x: 85, y: 2, z: 6 },
]; // prettier-ignore
