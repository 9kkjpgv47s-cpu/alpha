"use client";

import { useModelStore, models } from "@/lib/store";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type ModelSelectorProps = {
  className?: string;
};

export function ModelSelector({ className }: ModelSelectorProps) {
  const { selectedModel, setModel } = useModelStore();

  return (
    <Select value={selectedModel} onValueChange={setModel}>
      <SelectTrigger
        className={cn(
          "w-full rounded-xl border-border bg-background/80 h-9 text-sm",
          className
        )}
      >
        <SelectValue placeholder="Select model" />
      </SelectTrigger>
      <SelectContent>
        {models.map((model) => (
          <SelectItem key={model.id} value={model.id}>
            {model.displayName}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
