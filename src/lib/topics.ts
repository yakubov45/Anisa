import { topicModules } from "@/topics.generated";
import type { Topic } from "./types";

export const topics: Topic[] = [...topicModules].sort((x, y) => x.grade - y.grade || x.order - y.order);
export const topicById = (id: string): Topic | undefined => topics.find((t) => t.id === id);
export const grades = [...new Set(topics.map((t) => t.grade))];
