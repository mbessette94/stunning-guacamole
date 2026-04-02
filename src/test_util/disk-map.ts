import fs from 'fs/promises';
import plimit from 'p-limit';

export class DiskMap<K extends string | number, V> extends Map<K, V> {
  private readonly semaphore = plimit(1);

  // Make constructor private to force use of the static factory
  private constructor(private readonly filePath: string) {
    super();
  }

  /**
   * Factory method to ensure data is loaded before use
   */
  static async create<K extends string | number, V>(filePath: string): Promise<DiskMap<K, V>> {
    const instance = new DiskMap<K, V>(filePath);
    await instance.loadFromDisk();
    return instance;
  }

  set(key: K, value: V): this {
    super.set(key, value);
    this.saveToDisk();
    return this;
  }

  delete(key: K): boolean {
    const deleted = super.delete(key);
    if (deleted) this.saveToDisk();
    return deleted;
  }

  private async saveToDisk() {
    // We use a semaphore to prevent concurrent writes from interleaving
    await this.semaphore(async () => {
      const tempPath = `${this.filePath}.tmp`;
      try {
        const data = JSON.stringify([...this.entries()], null, 2);
        // 1. Write to temp file
        await fs.writeFile(tempPath, data, 'utf-8');
        // 2. Atomic rename
        await fs.rename(tempPath, this.filePath);
      } catch (err) {
        console.error('Failed to save DiskMap:', err);
      }
    });
  }

  private async loadFromDisk() {
    try {
      const data = await fs.readFile(this.filePath, 'utf-8');
      const entries = JSON.parse(data);
      for (const [key, value] of entries) {
        super.set(key, value);
      }
    } catch (err) {
      if ((err as any).code !== 'ENOENT') {
        throw err;
      }
    }
  }
}
