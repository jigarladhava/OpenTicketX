export async function hash(data: string, saltOrRounds: string | number): Promise<string> {
  return `mocked-hash:${data}`;
}

export async function compare(data: string, encrypted: string): Promise<boolean> {
  return false;
}
