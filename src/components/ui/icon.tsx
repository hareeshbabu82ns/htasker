import {
  Activity, AlarmClock, Apple, Baby, BadgeDollarSign, Banknote, Beer, Bike, BookOpen, Brain, Briefcase, Bug, Calendar, CalendarHeart, Camera,
  Car, Cat, ChartLine, CircleCheck, Cigarette, Code, Coffee, CookingPot, Dog, Droplet, Dumbbell, Flame, Flower2, Folder, Footprints, Fuel,
  Gamepad2, Gauge, Gift, GlassWater, GraduationCap, Hammer, Heart, HeartPulse, Home, Hourglass, Laptop, Leaf, Lightbulb, Moon, Mountain,
  Music, Palette, PawPrint, Pill, Pizza, Plane, PlusCircle, Ruler, Scale, ShoppingCart, Smile, Sparkles, Star, Stethoscope, Sun, Syringe,
  Target, Tent, Thermometer, Timer, TreePine, Trophy, Tv, Utensils, Wallet, Waves, Weight, Wine, Wrench, Zap, type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  activity: Activity, "alarm-clock": AlarmClock, apple: Apple, baby: Baby, "badge-dollar-sign": BadgeDollarSign, banknote: Banknote, beer: Beer,
  bike: Bike, "book-open": BookOpen, brain: Brain, briefcase: Briefcase, bug: Bug, calendar: Calendar, "calendar-heart": CalendarHeart,
  camera: Camera, car: Car, cat: Cat, "chart-line": ChartLine, "circle-check": CircleCheck, cigarette: Cigarette, code: Code, coffee: Coffee,
  "cooking-pot": CookingPot, dog: Dog, droplet: Droplet, dumbbell: Dumbbell, flame: Flame, flower: Flower2, folder: Folder, footprints: Footprints,
  fuel: Fuel, gamepad: Gamepad2, gauge: Gauge, gift: Gift, "glass-water": GlassWater, "graduation-cap": GraduationCap, hammer: Hammer, heart: Heart,
  "heart-pulse": HeartPulse, home: Home, hourglass: Hourglass, laptop: Laptop, leaf: Leaf, lightbulb: Lightbulb, moon: Moon, mountain: Mountain,
  music: Music, palette: Palette, "paw-print": PawPrint, pill: Pill, pizza: Pizza, plane: Plane, "plus-circle": PlusCircle, ruler: Ruler, scale: Scale,
  "shopping-cart": ShoppingCart, smile: Smile, sparkles: Sparkles, star: Star, stethoscope: Stethoscope, sun: Sun, syringe: Syringe, target: Target,
  tent: Tent, thermometer: Thermometer, timer: Timer, tree: TreePine, trophy: Trophy, tv: Tv, utensils: Utensils, wallet: Wallet, waves: Waves,
  weight: Weight, wine: Wine, wrench: Wrench, zap: Zap,
};

export const ICON_NAMES = Object.keys(ICONS);

export function Icon({ name, className, strokeWidth = 2 }: { name: string; className?: string; strokeWidth?: number }) {
  const Cmp = ICONS[name] ?? Activity;
  return <Cmp className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}

export const COLORS = [
  "#7c5cff", "#5b8cff", "#06b6d4", "#22c3a6", "#10b981", "#84cc16", "#facc15", "#f5a524",
  "#f97316", "#ef4444", "#ec4899", "#d946ef", "#a855f7", "#64748b",
];

/** Rounded gradient chip used as a tracker/group avatar. */
export function IconChip({ icon, color, size = "md", className }: { icon: string; color: string; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const dims = { sm: "size-8 rounded-lg [&_svg]:size-4", md: "size-10 rounded-xl [&_svg]:size-5", lg: "size-12 rounded-2xl [&_svg]:size-6", xl: "size-16 rounded-[1.35rem] [&_svg]:size-8" }[size];
  return (
    <span
      className={`relative grid shrink-0 place-items-center text-white ${dims} ${className ?? ""}`}
      style={{
        background: `linear-gradient(140deg, ${color}, color-mix(in oklab, ${color} 62%, #000))`,
        boxShadow: `0 8px 20px -8px ${color}aa, inset 0 1px 0 rgb(255 255 255 / 0.28)`,
      }}
    >
      <Icon name={icon} />
    </span>
  );
}
