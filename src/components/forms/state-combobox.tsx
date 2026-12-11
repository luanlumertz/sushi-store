"use client";

import { useCallback, useState, type Ref } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { addressSchema, type Address } from "@/schemas/address";

const stateNames: Record<Address["state"], string> = {
    ac: "Acre",
    al: "Alagoas",
    ap: "Amapá",
    am: "Amazonas",
    ba: "Bahia",
    ce: "Ceará",
    df: "Distrito Federal",
    es: "Espírito Santo",
    go: "Goiás",
    ma: "Maranhão",
    mt: "Mato Grosso",
    ms: "Mato Grosso do Sul",
    mg: "Minas Gerais",
    pa: "Pará",
    pb: "Paraíba",
    pr: "Paraná",
    pe: "Pernambuco",
    pi: "Piauí",
    rj: "Rio de Janeiro",
    rn: "Rio Grande do Norte",
    rs: "Rio Grande do Sul",
    ro: "Rondônia",
    rr: "Roraima",
    sc: "Santa Catarina",
    sp: "São Paulo",
    se: "Sergipe",
    to: "Tocantins",
};

const states = addressSchema.shape.state.options.map((value) => ({
    value,
    label: `${value.toUpperCase()} · ${stateNames[value]}`,
}));

type StateOption = (typeof states)[number];

function normalizeSearch(text: string) {
    return text
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function matchesState(option: StateOption, search: string) {
    const query = normalizeSearch(search);
    if (query.length === 2 && states.some((state) => state.value === query)) {
        return option.value === query;
    }
    return normalizeSearch(option.label).includes(query);
}

type Props = {
    id: string;
    value: Address["state"] | undefined;
    onChange: (value: Address["state"] | "") => void;
    onBlur: () => void;
    triggerRef: Ref<HTMLButtonElement>;
    errorId?: string;
    disabled?: boolean;
};

export function StateCombobox({
    id,
    value,
    onChange,
    onBlur,
    triggerRef,
    errorId,
    disabled,
}: Props) {
    const [dialogContainer, setDialogContainer] = useState<HTMLElement | null>(null);
    const bindAnchor = useCallback((element: HTMLDivElement | null) => {
        // O checkout precisa manter a lista dentro do diálogo para permitir foco e rolagem.
        setDialogContainer(element?.closest<HTMLElement>('[data-slot="dialog-content"]') ?? null);
    }, []);
    const selected = states.find((state) => state.value === value) ?? null;

    return (
        <Combobox.Root
            items={states}
            value={selected}
            onValueChange={(option) => onChange(option?.value ?? "")}
            filter={matchesState}
            autoHighlight
            disabled={disabled}
        >
            <div ref={bindAnchor}>
                <Combobox.Trigger
                    id={id}
                    ref={triggerRef}
                    onBlur={onBlur}
                    aria-invalid={!!errorId}
                    aria-describedby={errorId}
                    render={
                        <Button
                            variant="outline"
                            className="w-full justify-between gap-2 px-3.5 font-normal data-placeholder:text-muted-foreground"
                        />
                    }
                >
                    <span className="truncate">{selected?.label ?? "Selecione um estado"}</span>
                    <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
                </Combobox.Trigger>
            </div>
            <Combobox.Portal container={dialogContainer ?? undefined}>
                <Combobox.Positioner
                    align="start"
                    sideOffset={4}
                    collisionPadding={12}
                    collisionBoundary={dialogContainer ?? undefined}
                    className="z-[60] w-(--anchor-width)"
                >
                    <Combobox.Popup
                        data-slot="state-combobox-popup"
                        className="overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-md"
                    >
                        <div className="border-b p-2">
                            <Combobox.Input
                                aria-label="Buscar estado"
                                placeholder="Buscar por UF ou nome"
                                render={<Input className="h-10" />}
                            />
                        </div>
                        <Combobox.Empty className="px-3 py-2 text-sm text-muted-foreground empty:hidden">
                            Nenhum estado encontrado.
                        </Combobox.Empty>
                        <Combobox.List className="max-h-[min(16rem,calc(var(--available-height)-3.75rem))] overflow-y-auto overscroll-contain p-1 empty:hidden">
                            {(state: StateOption) => (
                                <Combobox.Item
                                    key={state.value}
                                    value={state}
                                    className="flex min-h-10 cursor-default items-center justify-between gap-2 rounded-md px-3 py-2 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
                                >
                                    {state.label}
                                    <Combobox.ItemIndicator>
                                        <Check aria-hidden="true" className="size-4" />
                                    </Combobox.ItemIndicator>
                                </Combobox.Item>
                            )}
                        </Combobox.List>
                    </Combobox.Popup>
                </Combobox.Positioner>
            </Combobox.Portal>
        </Combobox.Root>
    );
}
