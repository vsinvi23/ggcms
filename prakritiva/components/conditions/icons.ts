import { Activity, Baby, Bone, Flower2, Heart, Leaf, Moon, Sparkles, User, Wind } from "lucide-react";
import type { Condition } from "@/types";

export const conditionIcons: Record<Condition["icon"], typeof Leaf> = {
  bone: Bone, leaf: Leaf, sparkles: Sparkles, moon: Moon, activity: Activity, flower: Flower2, wind: Wind, heart: Heart, baby: Baby, user: User,
};
