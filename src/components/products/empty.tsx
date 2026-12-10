export const ProductEmpty = ({
    message = "Infelizmente não temos produtos nessa categoria.",
}: {
    message?: string;
}) => {
    return (
        <div className="w-full text-center my-9">
            <p className="text-3xl font-bold">Ops!</p>
            <p className="mt-4">{message}</p>
        </div>
    );
};
