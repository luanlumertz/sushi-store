"use client";

import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function DemoPasswordInput(props: ComponentProps<typeof Input>) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="space-y-2">
            <Input {...props} type={visible ? "text" : "password"} />
            <Button
                type="button"
                variant="outline"
                className="w-full"
                aria-controls={props.id}
                onClick={() => setVisible((current) => !current)}
            >
                {visible ? "Ocultar senha" : "Mostrar senha"}
            </Button>
        </div>
    );
}
