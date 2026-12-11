export const ProductEmpty = ({
    message = "Infelizmente não temos produtos nessa categoria.",
}: {
    message?: string;
}) => {
    return (
        <div className="section-card space-y-2 text-center">
            <p className="text-xl font-semibold">Nenhum produto disponível</p>
            <p className="text-muted-foreground">{message}</p>
        </div>
    );
};
