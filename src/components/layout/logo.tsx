import Link from "next/link";

export const Logo = ({
    href = "/",
    management = false,
}: {
    href?: string;
    management?: boolean;
}) => {
    return (
        <Link
            href={href}
            className="inline-block text-xl leading-[1.45] font-semibold whitespace-nowrap"
        >
            Sushi Store
            {management && <span className="hidden sm:inline"> / Gestão</span>}
        </Link>
    );
};
