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
    private readonly ctx: CanvasRenderingContext2D,
    private readonly colorTheme: [number, number, number],
    private readonly mouseRef: MouseRef,
  ) {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.baseX = baseX;
    this.baseY = baseY;
    this.density = Math.random() * 40 + 5;
  }

  draw() {
    const [r, g, b] = this.colorTheme;
    this.ctx.fillStyle = `rgb(${r}, ${g}, ${b}`;
    this.ctx.beginPath();
    this.ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    this.ctx.closePath();
    this.ctx.fill();
  }

  update() {
    const { x: mx, y: my, radius } = this.mouseRef.current;
    let dx = mx - this.x;
    let dy = my - this.y;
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
              this.ctx,
              this.colorTheme,
              this.mouseRef,
            ),
          );
        }
      }
    }
  }

  private connect() {
    const [r, g, b] = this.colorTheme;
    for (let a = 0; a < this.particleArray.length; a++) {
      for (let ba = a; ba < this.particleArray.length; ba++) {
        const dx = this.particleArray[a].x - this.particleArray[ba].x;
        const dy = this.particleArray[a].y - this.particleArray[ba].y;
        const distance = dx * dx + dy * dy;

        if (distance < this.thresholdConnectionDistance) {
          const opacity = 1 - distance / this.thresholdConnectionDistance;
          this.ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${opacity})`;
          this.ctx.lineWidth = 1;
          this.ctx.beginPath();
          this.ctx.moveTo(this.particleArray[a].x, this.particleArray[a].y);
          this.ctx.lineTo(this.particleArray[ba].x, this.particleArray[ba].y);
          this.ctx.stroke();
        }
      }
    }
  }

  animate() {
    this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);
    for (const particle of this.particleArray) {
      particle.draw();
      particle.update();
    }
    this.connect();
    this.animationRef.current = requestAnimationFrame(this.animate.bind(this));
  }
}
