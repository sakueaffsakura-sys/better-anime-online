import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Option = { value: string; label: string };

// Seletor no estilo do clássico: botão escuro com seta e lista com campo de busca no topo.
export function Picker({
  placeholder,
  options,
  value,
  onChange,
  searchable = true,
}: {
  placeholder: string;
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="flex h-[35px] w-full items-center justify-between rounded-[4px] bg-[#2b2c36] px-3 text-left text-[15px] text-white/85 outline-hidden">
        <span className="truncate">{current && value ? current.label : placeholder}</span>
        <ChevronDown className="h-4 w-4 shrink-0 fill-current" />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-40 border-0 bg-[#1b1c26] p-2">
        <Command className="bg-transparent">
          {searchable && <CommandInput placeholder="" className="h-9 rounded-[4px] bg-[#2b2c36]" />}
          <CommandList className="mt-1 max-h-60">
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            <CommandItem
              value="todos"
              onSelect={() => {
                onChange("");
                setOpen(false);
              }}
              className="text-[15px]"
            >
              Todos
            </CommandItem>
            {options.map((o) => (
              <CommandItem
                key={o.value}
                value={o.label}
                onSelect={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className={`text-[15px] ${o.value === value ? "text-primary" : ""}`}
              >
                {o.label}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
