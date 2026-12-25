// Lays files out as a FAT32 disk. Sectors are stored sparsely, by address.
const SECTOR = 512;
const PARTITION_START = 2048;
const RESERVED = 32;
const FAT_SECTORS = 1024; // room for 131072 clusters, a 512 MB card
const CLUSTER_SECTORS = 8;
const DATA_START = PARTITION_START + RESERVED + 2 * FAT_SECTORS;
const END_OF_CHAIN = 0x0fffffff;

/** @returns {Map<number, Uint8Array>} sector number -> 512 bytes */
export function buildFat32(files) {
  const disk = new Map();
  const write = (sector, bytes) => {
    for (let i = 0; i < bytes.length; i += SECTOR) {
      const block = new Uint8Array(SECTOR);
      block.set(bytes.subarray(i, i + SECTOR));
      disk.set(sector + i / SECTOR, block);
    }
  };
  const clusterSector = (cluster) => DATA_START + (cluster - 2) * CLUSTER_SECTORS;

  const totalSectors = 2 * FAT_SECTORS + RESERVED + (FAT_SECTORS * 128 - 2) * CLUSTER_SECTORS;
  const mbr = new DataView(new ArrayBuffer(SECTOR));
  mbr.setUint8(446 + 4, 0x0c); // FAT32 LBA
  mbr.setUint32(446 + 8, PARTITION_START, true);
  mbr.setUint32(446 + 12, totalSectors, true);
  mbr.setUint16(510, 0xaa55, true);
  write(0, new Uint8Array(mbr.buffer));

  const boot = new DataView(new ArrayBuffer(SECTOR));
  boot.setUint16(0x0b, SECTOR, true);
  boot.setUint8(0x0d, CLUSTER_SECTORS);
  boot.setUint16(0x0e, RESERVED, true);
  boot.setUint8(0x10, 2); // number of FATs
  boot.setUint32(0x20, totalSectors, true);
  boot.setUint32(0x24, FAT_SECTORS, true);
  boot.setUint32(0x2c, 2, true); // root directory cluster
  boot.setUint16(510, 0xaa55, true);
  write(PARTITION_START, new Uint8Array(boot.buffer));

  const fat = [0x0ffffff8, END_OF_CHAIN];
  const allocate = (bytes) => {
    const first = fat.length;
    const count = Math.max(1, Math.ceil(bytes.length / (CLUSTER_SECTORS * SECTOR)));
    for (let i = 1; i <= count; i++) fat.push(i === count ? END_OF_CHAIN : first + i);
    write(clusterSector(first), bytes);
    return first;
  };

  // The root directory must be cluster 2, so size it before placing any files.
  const names = Object.keys(files);
  const entryCount = names.reduce((n, name) => n + Math.ceil(name.length / 13) + 1, 0) + 1;
  const root = new Uint8Array(entryCount * 32);
  allocate(root);
  let offset = 0;
  names.forEach((name, i) => {
    const entries = directoryEntries(name, i, allocate(files[name]), files[name].length);
    root.set(entries, offset);
    offset += entries.length;
  });
  if (root.length > CLUSTER_SECTORS * SECTOR) throw new Error('Too many files for the simulated card');
  write(clusterSector(2), root);

  const table = new Uint8Array(new Uint32Array(fat).buffer);
  write(PARTITION_START + RESERVED, table);
  write(PARTITION_START + RESERVED + FAT_SECTORS, table);
  return disk;
}

// Long-name entries, last part first, followed by the short 8.3 entry.
function directoryEntries(name, index, cluster, size) {
  const short = `FILE${String(index).padStart(4, '0')}WAV`;
  const checksum = [...short].reduce((sum, c) => (((sum & 1) << 7) + (sum >> 1) + c.charCodeAt(0)) & 0xff, 0);
  const parts = Math.ceil(name.length / 13);
  const bytes = new Uint8Array((parts + 1) * 32);
  const view = new DataView(bytes.buffer);
  const slots = [1, 3, 5, 7, 9, 14, 16, 18, 20, 22, 24, 28, 30];
  for (let part = parts; part >= 1; part--) {
    const at = (parts - part) * 32;
    view.setUint8(at, part | (part === parts ? 0x40 : 0));
    view.setUint8(at + 11, 0x0f);
    view.setUint8(at + 13, checksum);
    slots.forEach((slot, i) => {
      const position = (part - 1) * 13 + i;
      const code = position < name.length ? name.charCodeAt(position) : position === name.length ? 0 : 0xffff;
      view.setUint16(at + slot, code, true);
    });
  }
  const at = parts * 32;
  bytes.set(new TextEncoder().encode(short), at);
  view.setUint8(at + 11, 0x20);
  view.setUint16(at + 0x14, cluster >> 16, true);
  view.setUint16(at + 0x1a, cluster & 0xffff, true);
  view.setUint32(at + 0x1c, size, true);
  return bytes;
}
