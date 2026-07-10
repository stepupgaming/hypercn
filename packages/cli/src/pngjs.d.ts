declare module "pngjs" {
  export class PNG {
    static sync: {
      read(buffer: Buffer): PNG;
      write(png: PNG): Buffer;
    };
    width: number;
    height: number;
    data: Buffer;
    colorType: number;
    constructor(options?: { width?: number; height?: number });
    constructor(png: PNG);
  }
}
