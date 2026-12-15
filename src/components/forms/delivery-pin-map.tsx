"use client";

import { useEffect, useRef, useState } from "react";
import { LocateFixed } from "lucide-react";
import { divIcon, map, marker, tileLayer, type LatLng, type Map, type Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import type { Coordinates } from "@/schemas/location";
import { cn } from "@/utils/cn";

type Props = {
    center: Coordinates;
    zoom: number;
    point: Coordinates | null;
    disabled: boolean;
    onSelect: (point: Coordinates) => void;
};

const mapKey = process.env.NEXT_PUBLIC_GEOAPIFY_MAP_API_KEY?.trim();

function toPoint(latLng: LatLng): Coordinates {
    const { lat, lng } = latLng.wrap();
    return { latitude: Number(lat.toFixed(6)), longitude: Number(lng.toFixed(6)) };
}

export default function DeliveryPinMap({ center, zoom, point, disabled, onSelect }: Props) {
    const element = useRef<HTMLDivElement>(null);
    const instance = useRef<Map | null>(null);
    const selectedMarker = useRef<Marker | null>(null);
    const [mapStatus, setMapStatus] = useState<"loading" | "ready" | "unavailable">("loading");

    useEffect(() => {
        if (!element.current || !mapKey) return;
        const view = map(element.current, { scrollWheelZoom: false }).setView(
            [center.latitude, center.longitude],
            zoom,
        );
        instance.current = view;
        const tiles = tileLayer(
            `https://maps.geoapify.com/v1/tile/osm-carto/{z}/{x}/{y}.png?apiKey=${encodeURIComponent(mapKey)}`,
            {
                maxZoom: 20,
                updateWhenIdle: true,
                referrerPolicy: "strict-origin-when-cross-origin",
                attribution:
                    'Powered by <a href="https://www.geoapify.com/">Geoapify</a> · © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
            },
        );

        let hasTile = false;
        tiles.on("tileload", () => {
            hasTile = true;
            setMapStatus("ready");
        });
        tiles.on("load", () => {
            if (!hasTile) setMapStatus("unavailable");
        });
        tiles.addTo(view);
        view.on("click", ({ latlng }) => {
            if (hasTile) onSelect(toPoint(latlng));
        });

        const resize = new ResizeObserver(() => view.invalidateSize({ pan: false }));
        resize.observe(element.current);
        return () => {
            resize.disconnect();
            tiles.off();
            view.remove();
            instance.current = null;
            selectedMarker.current = null;
        };
    }, [center.latitude, center.longitude, zoom, onSelect]);

    useEffect(() => {
        const view = instance.current;
        if (!view || !point) {
            selectedMarker.current?.remove();
            selectedMarker.current = null;
            return;
        }

        if (selectedMarker.current) {
            selectedMarker.current.setLatLng([point.latitude, point.longitude]);
            return;
        }

        const pin = marker([point.latitude, point.longitude], {
            title: "Ponto de entrega",
            alt: "Ponto de entrega",
            draggable: true,
            icon: divIcon({
                className: "bg-transparent",
                html: '<span class="block size-5 -rotate-45 rounded-[50%_50%_50%_0] border-2 border-white bg-red-600 shadow-md"></span>',
                iconSize: [20, 20],
                iconAnchor: [10, 19],
            }),
        }).addTo(view);
        pin.on("dragend", () => onSelect(toPoint(pin.getLatLng())));
        selectedMarker.current = pin;
    }, [point, onSelect]);

    if (!mapKey) {
        return (
            <p role="alert" className="text-sm text-destructive">
                O mapa está indisponível no momento.
            </p>
        );
    }

    return (
        <div className="min-w-0 space-y-2">
            <div
                className={cn(
                    "relative isolate overflow-hidden rounded-lg border",
                    disabled && "pointer-events-none",
                )}
            >
                <div
                    ref={element}
                    role="region"
                    aria-label="Mapa para marcar o endereço de entrega"
                    className="h-64 w-full bg-muted"
                />
                <LocateFixed
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-1/2 z-[450] size-5 -translate-1/2 text-zinc-800 drop-shadow-[0_0_2px_white]"
                />
            </div>
            {mapStatus === "unavailable" && (
                <p role="alert" className="text-sm text-destructive">
                    Não foi possível carregar o mapa. Feche e tente novamente.
                </p>
            )}
            <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={disabled || mapStatus !== "ready"}
                onClick={() => {
                    if (instance.current) onSelect(toPoint(instance.current.getCenter()));
                }}
            >
                Usar o centro do mapa
            </Button>
        </div>
    );
}
