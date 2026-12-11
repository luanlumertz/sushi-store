"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/cn";

export function DemoPasswordInput({ className, ...props }: ComponentProps<typeof Input>) {
    const [visible, setVisible] = useState(false);
    const label = visible ? "Ocultar senha" : "Mostrar senha";

    return (
        <div className="relative">
            <Input
                {...props}
                type={visible ? "text" : "password"}
                className={cn(className, "pr-12")}
                spellCheck={false}
                autoCapitalize="none"
            />
            <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute inset-y-0 right-1 my-auto size-10 text-muted-foreground"
                aria-controls={props.id}
                aria-label={label}
                title={label}
                onClick={() => setVisible((current) => !current)}
            >
                {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
        </div>
    );
}
