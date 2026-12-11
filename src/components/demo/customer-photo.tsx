import Image from "next/image";

export function CustomerPhoto() {
    return (
        <div className="relative h-[170px] overflow-hidden rounded-lg md:h-60">
            <Image
                src="/figma/combinado.png"
                alt=""
                width={898}
                height={895}
                unoptimized
                className="absolute -top-[100.87%] -left-[29.83%] h-[778.26%] w-[496.13%] max-w-none"
            />
        </div>
    );
}
