const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
});

export function formatDateTime(value: Date): string {
    return dateTimeFormatter.format(value);
}
