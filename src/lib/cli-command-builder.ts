export type CliParameter = {
  name: string;
  label: string;
  required: boolean;
  flag: string;
  placeholder: string;
};

export type CliOperation = {
  id: string;
  category: string;
  label: string;
  explanation: string;
  example: string;
  parameters: CliParameter[];
};

export const cliOperations: CliOperation[] = [
  {
    id: "epoch",
    category: "Network queries",
    label: "Query current epoch",
    explanation: "Queries the current epoch from the configured Namada node.",
    example: "namadac query epoch",
    parameters: [],
  },
  {
    id: "balance",
    category: "Wallet queries",
    label: "Query transparent balance",
    explanation: "Queries a token balance for a public Namada address. The address and token are public query inputs; no key material is used.",
    example: "namadac query balance --owner [address] --token [token-address]",
    parameters: [
      { name: "owner", label: "Owner address", required: true, flag: "--owner", placeholder: "tnam1…" },
      { name: "token", label: "Token address", required: true, flag: "--token", placeholder: "Established token address" },
    ],
  },
];

export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

export function buildCliCommand(operation: CliOperation, values: Record<string, string>) {
  const missing = operation.parameters
    .filter((parameter) => parameter.required && !values[parameter.name]?.trim())
    .map((parameter) => parameter.label);
  const command = ["namadac", "query", operation.id];
  for (const parameter of operation.parameters) {
    const value = values[parameter.name]?.trim();
    if (value) command.push(parameter.flag, shellQuote(value));
  }
  return { command: missing.length ? "" : command.join(" "), missing };
}
