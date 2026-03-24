export function createFileId(length = 8): string {
  const chars = "23456789abcdefghijkmnpqrstuvwxyz";
  let output = "";
  for (let i = 0; i < length; i += 1) {
    output += chars[Math.floor(Math.random() * chars.length)];
  }
  return output;
}
