import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export function GenrePicker({ genres, value, onChange }: { genres: string[]; value: string; onChange: (g: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="flex h-10 items-center justify-between rounded-md border border-input bg-background px-3 text-left text-sm">
        <span className="truncate">{value || "Gêneros"}</span>
        <ChevronDown className="h-4 w-4 shrink-0 opacity-60" />
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0">
        <Command>
          <CommandInput placeholder="Buscar gênero..." />
          <CommandList>
            <CommandEmpty>Nenhum gênero.</CommandEmpty>
            <CommandItem onSelect={() => { onChange(""); setOpen(false); }}>Todos os gêneros</CommandItem>
            {genres.map((g) => (
              <CommandItem key={g} value={g} onSelect={() => { onChange(g); setOpen(false); }}>
                <Check className={`mr-2 h-4 w-4 ${g === value ? "opacity-100" : "opacity-0"}`} />
                {g}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
