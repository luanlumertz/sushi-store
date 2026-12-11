import Link from "next/link";

export const Logo = ({ href = "/" }: { href?: string }) => {
    return (
        <Link
            href={href}
            className="inline-block text-xl leading-[1.45] font-semibold whitespace-nowrap"
        >
            Sushi Store
        </Link>
    );
};
