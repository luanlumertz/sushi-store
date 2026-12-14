import Image from "next/image";

export function CustomerPhoto() {
    return (
        <div className="relative h-42.5 overflow-hidden rounded-lg md:h-60">
            <Image
                src="/images/demo/combinado-sushi.webp"
                alt=""
                fill
                sizes="(min-width: 1200px) 500px, (min-width: 768px) 50vw, 100vw"
                className="object-cover"
            />
        </div>
    );
}
