import { ombor } from "@/lib/reyting-ombor";
import { bajar } from "@/lib/reyting-server";

const yol = (req: Request) => bajar(ombor(), req);
export { yol as DELETE, yol as GET, yol as POST, yol as PUT };
