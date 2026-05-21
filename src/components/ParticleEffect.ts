type MouseRef = { current: { x: number; y: number; radius: number } };
type AnimationRef = { current: number | null };

class Particle {
  x: number;
  y: number;
  readonly size = 3;
  readonly baseX: number;
  readonly baseY: number;
  readonly density: number;

  constructor(
    baseX: number,
    baseY: number,
    width: number,
    height: number,
    private readonly mouseRef: MouseRef,
  ) {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.baseX = baseX;
    this.baseY = baseY;
    this.density = Math.random() * 40 + 5;
  }

  update() {
    const { x: mx, y: my, radius } = this.mouseRef.current;
    const dx = mx - this.x;
    const dy = my - this.y;
    const distance = dx * dx + dy * dy;
    const force = (radius - distance) / radius;
    const directionX = ((dx * 30) / distance) * force * this.density;
    const directionY = ((dy * 30) / distance) * force * this.density;
    const returnSpeed = 25;

    if (distance < radius) {
      this.x -= directionX;
      this.y -= directionY;
    } else {
      if (this.x !== this.baseX) this.x -= (this.x - this.baseX) / returnSpeed;
      if (this.y !== this.baseY) this.y -= (this.y - this.baseY) / returnSpeed;
    }
  }
}

export class ParticleEffect {
  private readonly gap = 10;
  private particleArray: Particle[] = [];
  private readonly fontSize: string;
  private readonly thresholdConnectionDistance: number;
  private readonly textCoords: ImageData;
  private readonly colorString: string;
  private readonly boundAnimate: FrameRequestCallback;

  constructor(
    private readonly ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    private readonly canvasWidth: number,
    private readonly canvasHeight: number,
    text: string,
    private readonly colorTheme: [number, number, number],
    private readonly mouseRef: MouseRef,
    private readonly animationRef: AnimationRef,
  ) {
    if (width < 350) {
      this.fontSize = "1em";
      this.thresholdConnectionDistance = 400;
    } else if (width < 600) {
      this.fontSize = "4.5rem";
      this.thresholdConnectionDistance = 500;
    } else {
      this.fontSize = "7rem";
      this.thresholdConnectionDistance = 700;
    }

    const [r, g, b] = colorTheme;
    this.colorString = `rgb(${r},${g},${b})`;
    this.boundAnimate = this.animate.bind(this);

    ctx.font = `bold ${this.fontSize} Verdana`;
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, width / 2, height / 2);

    this.textCoords = ctx.getImageData(0, 0, width, height);
    this.init();
  }

  private init() {
    const { width, height, data } = this.textCoords;
    for (
      let y = Math.floor(height * 0.3), y2 = Math.floor(height * 0.7);
      y < y2;
      y += this.gap
    ) {
      for (let x = 0; x < width; x += this.gap) {
        if (data[y * 4 * width + x * 4 + 3] > 128) {
          this.particleArray.push(
            new Particle(
              x,
              y,
              this.canvasWidth,
              this.canvasHeight,
              this.mouseRef,
            ),
          );
        }
      }
    }
  }

  private connect() {
    const threshold = this.thresholdConnectionDistance;
    const cellSize = Math.ceil(Math.sqrt(threshold)) + 1;
    const gridCols = Math.ceil(this.canvasWidth / cellSize) + 1;
    const grid = new Map<number, number[]>();

    for (let i = 0; i < this.particleArray.length; i++) {
      const { x, y } = this.particleArray[i];
      const key =
        Math.floor(y / cellSize) * gridCols + Math.floor(x / cellSize);
      const cell = grid.get(key);
      if (cell) cell.push(i);
      else grid.set(key, [i]);
    }

    const [r, g, b] = this.colorTheme;
    for (let a = 0; a < this.particleArray.length; a++) {
      const pa = this.particleArray[a];
      const cx = Math.floor(pa.x / cellSize);
      const cy = Math.floor(pa.y / cellSize);

      for (let ny = cy - 1; ny <= cy + 1; ny++) {
        for (let nx = cx - 1; nx <= cx + 1; nx++) {
          const cell = grid.get(ny * gridCols + nx);
          if (!cell) continue;

          for (const bi of cell) {
            if (bi <= a) continue;
            const pb = this.particleArray[bi];
            const dx = pa.x - pb.x;
            const dy = pa.y - pb.y;
            const dist = dx * dx + dy * dy;

            if (dist < threshold) {
              const opacity = 1 - dist / threshold;
              this.ctx.strokeStyle = `rgba(${r},${g},${b},${opacity})`;
              this.ctx.lineWidth = 1;
              this.ctx.beginPath();
              this.ctx.moveTo(pa.x, pa.y);
              this.ctx.lineTo(pb.x, pb.y);
              this.ctx.stroke();
            }
          }
        }
      }
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

    this.ctx.fillStyle = this.colorString;
    this.ctx.beginPath();
    for (const p of this.particleArray) {
      p.update();
      this.ctx.moveTo(p.x + p.size, p.y);
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    }
    this.ctx.fill();

    this.connect();
    this.animationRef.current = requestAnimationFrame(this.boundAnimate);
  }
}
