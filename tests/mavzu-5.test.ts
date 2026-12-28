import { topics } from "@/lib/topics";
import { xatoSharti } from "./session.suite";
import { mavzuSharti } from "./topics.suite";

const qism = topics.filter((_, i) => i % 6 === 4);
mavzuSharti(qism);
xatoSharti(qism);
