import { Skeleton } from "@/components/ui/skeleton";

export const TabsSkeleton = () => {
    return (
        <div aria-busy="true">
            <p role="status" className="sr-only">
                Carregando produtos...
            </p>
            <div aria-hidden="true">
                <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap">
                    {Array.from({ length: 4 }, (_, index) => (
                        <Skeleton key={index} className="h-[46px] w-full rounded-lg sm:w-20" />
                    ))}
                </div>
                <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }, (_item, index) => (
                        <div key={index} className="overflow-hidden rounded-xl border bg-card">
                            <Skeleton className="aspect-[4/3] w-full rounded-none" />
                            <div className="space-y-4 p-5">
                                <Skeleton className="h-[58px] w-full rounded-lg" />
                                <Skeleton className="h-7 w-24 rounded-lg" />
                                <Skeleton className="h-[46px] w-full rounded-lg" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
