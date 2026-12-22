export type MaspStage = {
  id: string;
  title: string;
  simplified: string;
  advanced: string;
  privateData: string;
  networkChecks: string;
  focus: "note" | "commitment" | "tree" | "proof" | "nullifier";
};

export const maspStages: MaspStage[] = [
  { id: "create", title: "1. Alice creates a shielded note", simplified: "A note represents value for a recipient inside the shielded pool.", advanced: "The wallet constructs note plaintext and derives a note commitment; this page does not create actual cryptographic material.", privateData: "Recipient details and note contents remain wallet-private.", networkChecks: "The protocol validates the transaction proof, not this illustrative note object.", focus: "note" },
  { id: "commit", title: "2. Commitment enters the tree", simplified: "A commitment is a one-way fingerprint of a note. Many commitments are organized in a Merkle tree.", advanced: "The commitment tree lets a spender prove membership against a root without revealing which leaf is theirs.", privateData: "The commitment does not reveal the note plaintext.", networkChecks: "The transaction references a tree root accepted by consensus.", focus: "tree" },
  { id: "prove", title: "3. Wallet prepares a proof", simplified: "Alice’s wallet proves that the spend follows the shielded-pool rules without publishing the note details.", advanced: "A zero-knowledge proof attests to circuit constraints, including ownership and value conservation; this demo runs no circuit or prover.", privateData: "The proof is designed to avoid disclosing the note and recipient values.", networkChecks: "Validators verify the proof against the transaction and public inputs.", focus: "proof" },
  { id: "verify", title: "4. Network verifies and records", simplified: "Validators check the proof and reject a nullifier that has already been used.", advanced: "The nullifier is a deterministic spend tag derived so the same note cannot be spent twice, while it does not identify the note publicly.", privateData: "The public ledger sees commitments, nullifiers, and proof data, not the shielded transfer mapping.", networkChecks: "Consensus checks proof validity, nullifier uniqueness, and transaction validity.", focus: "nullifier" },
  { id: "receive", title: "5. Bob’s wallet discovers the note", simplified: "Bob’s wallet scans shielded-pool updates and identifies notes addressed to him.", advanced: "Wallet synchronization uses viewing capability locally to detect owned notes; sync metadata and network access may still reveal information.", privateData: "The wallet discovers the note without publishing a public recipient address in this simplified flow.", networkChecks: "The network does not attest that Bob’s wallet has synchronized or displayed the note.", focus: "note" },
];

export function nextMaspStage(index: number, direction: -1 | 1): number {
  return Math.min(maspStages.length - 1, Math.max(0, index + direction));
}
