import { Skeleton } from "@/components/ui/skeleton";

export function PageLoading({ message = "Carregando página..." }: { message?: string }) {
    return (
        <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8" aria-busy="true">
            <p role="status" className="text-sm text-muted-foreground">
                {message}
            </p>
            <div aria-hidden="true" className="space-y-6">
                <Skeleton className="h-8 w-2/3 motion-reduce:animate-none" />
                <Skeleton className="h-5 w-1/2 motion-reduce:animate-none" />
                <Skeleton className="h-40 w-full motion-reduce:animate-none" />
            </div>
        </main>
    );
}
