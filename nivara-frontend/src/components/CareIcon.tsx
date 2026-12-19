import { CalendarCheck, ChartNoAxesColumnIncreasing, Droplet, Footprints, Pill, Utensils, Bell } from "lucide-react";
const icons: Record<string, typeof Bell> = {
  MEDICINE: Pill, HYDRATION: Droplet, MOVEMENT: Footprints,
  COGNITIVE_ACTIVITY: ChartNoAxesColumnIncreasing, APPOINTMENT: CalendarCheck, MEAL: Utensils,
};
export function CareIcon({ category }: { category: string }) {
  const Icon = icons[category] ?? Bell;
  return <Icon size={20} aria-hidden="true" />;
}
