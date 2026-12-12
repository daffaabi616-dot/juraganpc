import type { ComponentType } from 'react';
import {
  Box,
  CircuitBoard,
  Cpu,
  Fan,
  Gauge,
  HardDrive,
  Headphones,
  Keyboard,
  MemoryStick,
  Monitor,
  Mouse,
  MousePointer2,
  Power,
  type LucideProps,
} from 'lucide-react';

const map: Record<string, ComponentType<LucideProps>> = {
  cpu: Cpu,
  motherboard: CircuitBoard,
  ram: MemoryStick,
  gpu: Gauge,
  ssd1: HardDrive,
  ssd2: HardDrive,
  psu: Power,
  case: Box,
  watercooling: Fan,
  aircooling: Fan,
  fan1: Fan,
  fan2: Fan,
  fan3: Fan,
  mouse: Mouse,
  mousepad: MousePointer2,
  keyboard: Keyboard,
  headset: Headphones,
  monitor: Monitor,
};

export function CategoryIcon({ category, ...props }: { category: string } & LucideProps) {
  const Icon = map[category] ?? Box;
  return <Icon {...props} />;
}
